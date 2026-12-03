import { APP_VERSION, CONFIG_VERSION, EVENT, SCRIPT_URL } from './config';
import { getPhoto, recordKey, toBase64 } from './photos';
import {
  clearPasscode,
  getPasscode,
  getState,
  setState,
  updateRecord,
} from './store';
import type { SavedRecord, Team } from './store';

/**
 * Sends saved records, then their photos, to the Sheet.
 *
 * - A record is saved on the phone first. Sending is a separate job.
 * - It goes oldest first and stops at the first sign of no internet. Records stay
 *   waiting and are tried again (when internet returns, when the app comes to the
 *   front, and every 30 seconds).
 * - A record is only marked confirmed when the Sheet says ok. If the reply is lost
 *   after the Sheet saved it, the retry is harmless: the Sheet knows the record ID.
 * - Photos are sent one at a time after their record is confirmed. A photo is kept
 *   on the phone until the Sheet confirms it.
 */

const RECORD_TIMEOUT_MS = 20_000;
const PHOTO_TIMEOUT_MS = 60_000;
const RETRY_EVERY_MS = 30_000;

type Reply = { status?: string; reason?: string };
type Outcome =
  | { kind: 'ok' }
  | { kind: 'wrongPasscode' }
  | { kind: 'rejected'; message: string }
  | { kind: 'retry'; message: string };

async function post(body: object, timeoutMs: number): Promise<Outcome> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // text/plain keeps this a simple request, so the browser needs no permission first.
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ passcode: getPasscode(), ...body }),
      signal: controller.signal,
      redirect: 'follow',
    });
    if (!response.ok) {
      return { kind: 'retry', message: `Sheet answered ${response.status}` };
    }
    let reply: Reply;
    try {
      reply = (await response.json()) as Reply;
    } catch {
      return { kind: 'retry', message: 'Sheet gave an unreadable answer' };
    }
    if (reply.status === 'ok') return { kind: 'ok' };
    if (reply.status === 'retry') {
      return { kind: 'retry', message: 'Sheet was busy' };
    }
    const reason = reply.reason ?? 'unknown reason';
    if (reason === 'wrong passcode') return { kind: 'wrongPasscode' };
    if (
      reason.startsWith('no pit passcode') ||
      reason.startsWith('script error') ||
      reason.startsWith('the Pit Scouting tab') ||
      reason.startsWith('the record is not in the sheet')
    ) {
      return { kind: 'retry', message: `Sheet problem: ${reason}` };
    }
    return { kind: 'rejected', message: reason };
  } catch {
    return { kind: 'retry', message: 'No internet or no answer yet' };
  } finally {
    clearTimeout(timer);
  }
}

function toPayload(r: SavedRecord) {
  const v = r.values;
  return {
    ...v,
    teamNumber: r.teamNumber,
    scouter: v.scouter.trim(),
    driveRatio: v.driveRatio.trim(),
    drivetrainOther: v.drivetrain === 'Other' ? v.drivetrainOther.trim() : '',
    launcher: v.launcher,
    launcherOther: v.launcher === 'Other' ? v.launcherOther.trim() : '',
    comment: v.comment.trim().replace(/[\r\n\t]+/g, ' '),
    event: EVENT,
    scoutedAt: r.scoutedAt,
    appVersion: APP_VERSION,
    configVersion: CONFIG_VERSION,
    recordId: r.recordId,
  };
}

let running = false;

function wrongPasscode() {
  clearPasscode();
  setState({
    needPasscode: true,
    passcodeMessage: 'That passcode was not accepted. Please try again.',
  });
}

/** Sends everything that is waiting. Safe to call at any time. */
export async function runQueue(): Promise<void> {
  if (running) return;
  const work = () =>
    getState().records.some(
      r => r.status === 'waiting' || r.photos.includes('pending'),
    );
  if (!work()) return;
  running = true;
  setState({ sending: true });
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      for (const r of getState().records) {
        if (r.status === 'waiting' && r.message !== 'No internet yet') {
          updateRecord(r.recordId, { message: 'No internet yet' });
        }
      }
      return;
    }
    if (!getPasscode()) {
      setState({ needPasscode: true });
      return;
    }
    for (const first of getState().records) {
      // Read the record fresh each time. It may have changed while sending.
      let record = getState().records.find(r => r.recordId === first.recordId);
      if (!record) continue;

      if (record.status === 'waiting') {
        const outcome = await post(
          { pit: toPayload(record) },
          RECORD_TIMEOUT_MS,
        );
        const attempts = record.attempts + 1;
        if (outcome.kind === 'ok') {
          updateRecord(record.recordId, {
            status: 'confirmed',
            message: '',
            attempts,
          });
        } else if (outcome.kind === 'rejected') {
          updateRecord(record.recordId, {
            status: 'rejected',
            message: outcome.message,
            attempts,
          });
          continue;
        } else if (outcome.kind === 'wrongPasscode') {
          updateRecord(record.recordId, {
            message: 'Waiting for the right passcode',
            attempts,
          });
          wrongPasscode();
          return;
        } else {
          updateRecord(record.recordId, { message: outcome.message, attempts });
          return;
        }
        record = getState().records.find(r => r.recordId === first.recordId);
        if (!record) continue;
      }

      if (record.status === 'confirmed') {
        for (let i = 0; i < record.photos.length; i++) {
          const current = getState().records.find(
            r => r.recordId === first.recordId,
          );
          if (!current || current.photos[i] !== 'pending') continue;
          const blob = await getPhoto(recordKey(current.recordId, i + 1));
          const setPhoto = (state: 'sent' | 'failed', message = '') => {
            const latest = getState().records.find(
              r => r.recordId === first.recordId,
            );
            if (!latest) return;
            const photos = [...latest.photos];
            photos[i] = state;
            updateRecord(latest.recordId, {
              photos,
              ...(message ? { message } : {}),
            });
          };
          if (!blob) {
            setPhoto('failed', `Photo ${i + 1} is missing on this phone`);
            continue;
          }
          const outcome = await post(
            {
              pitPhoto: {
                recordId: current.recordId,
                index: i + 1,
                teamNumber: current.teamNumber,
                data: await toBase64(blob),
              },
            },
            PHOTO_TIMEOUT_MS,
          );
          if (outcome.kind === 'ok') {
            setPhoto('sent');
          } else if (outcome.kind === 'rejected') {
            setPhoto('failed', `Photo ${i + 1}: ${outcome.message}`);
          } else if (outcome.kind === 'wrongPasscode') {
            wrongPasscode();
            return;
          } else {
            // This photo cannot go yet. Do not hold up the other records behind it.
            updateRecord(current.recordId, { message: outcome.message });
            break;
          }
        }
      }
    }
  } finally {
    running = false;
    setState({ sending: false });
  }
}

/** Asks the Sheet for the team list and keeps the last good copy on the phone. */
export async function fetchTeams(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  if (!getPasscode()) {
    setState({ needPasscode: true });
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RECORD_TIMEOUT_MS);
  try {
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ passcode: getPasscode(), action: 'pitTeams' }),
      signal: controller.signal,
      redirect: 'follow',
    });
    if (!response.ok) return;
    const reply = (await response.json()) as Reply & {
      teams?: Team[];
      scouted?: number[];
    };
    if (reply.status === 'error' && reply.reason === 'wrong passcode') {
      wrongPasscode();
      return;
    }
    if (reply.status === 'ok' && Array.isArray(reply.teams)) {
      const teams = reply.teams
        .filter(t => Number.isInteger(t.number) && typeof t.name === 'string')
        .map(t => ({ number: t.number, name: t.name }));
      if (teams.length > 0) setState({ teams });
      if (Array.isArray(reply.scouted)) {
        setState({
          scouted: reply.scouted.filter(n => Number.isInteger(n)),
        });
      }
    }
  } catch {
    // No internet: keep the last list.
  } finally {
    clearTimeout(timer);
  }
}

let started = false;

/** Starts automatic sending and loads the team list. Call once. */
export function startSender() {
  if (started) return;
  started = true;
  void runQueue();
  void fetchTeams();
  window.addEventListener('online', () => {
    void runQueue();
    void fetchTeams();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void runQueue();
      void fetchTeams();
    }
  });
  window.setInterval(() => void runQueue(), RETRY_EVERY_MS);
  // Keeps the green scouted teams fresh when other scouts save records.
  window.setInterval(() => void fetchTeams(), 60_000);
}
