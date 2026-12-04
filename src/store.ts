import { useSyncExternalStore } from 'react';
import type { Values } from './config';

/**
 * Everything the app keeps on the phone: saved records, the team list and the
 * passcode. Nothing here is ever deleted automatically. Photos are bigger, so
 * they live in IndexedDB (see photos.ts).
 */

export interface Team {
  number: number;
  name: string;
}

export type PhotoState = 'pending' | 'sent' | 'failed';

export interface SavedRecord {
  recordId: string;
  teamNumber: number;
  values: Values;
  scoutedAt: string;
  /** waiting: the Sheet has not confirmed yet. confirmed: the Sheet has the record. rejected: the Sheet refused it. */
  status: 'waiting' | 'confirmed' | 'rejected';
  message: string;
  attempts: number;
  /** One entry per photo, in order (photo 1 first). */
  photos: PhotoState[];
  /** One entry per auto path drawing, in order. Records from before paths existed have none. */
  paths?: PhotoState[];
  /** What the scout wrote for each path. */
  pathLabels?: string[];
  /** The shooting tiles picture: one entry when the scout chose tiles, none otherwise. */
  tiles?: PhotoState[];
  /** The chosen tiles as text, for example "B3,C3". */
  tilesText?: string;
  /** The one preferred shooting tile, like "C4", or empty. */
  preferredTile?: string;
}

interface State {
  records: SavedRecord[];
  teams: Team[];
  /** Team numbers the Sheet says already have a current pit record, from any phone. */
  scouted: number[];
  needPasscode: boolean;
  passcodeMessage: string;
  sending: boolean;
}

const RECORDS_KEY = 'pit.records';
const TEAMS_KEY = 'pit.teams';
const SCOUTED_KEY = 'pit.scouted';
const PASSCODE_KEY = 'pit.passcode';
const DRAFT_KEY = 'pit.draft';

function read<T>(key: string, fallback: T): T {
  try {
    const text = localStorage.getItem(key);
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

let state: State = {
  records: read<SavedRecord[]>(RECORDS_KEY, []),
  teams: read<Team[]>(TEAMS_KEY, []),
  scouted: read<number[]>(SCOUTED_KEY, []),
  needPasscode: false,
  passcodeMessage: '',
  sending: false,
};

const listeners = new Set<() => void>();

export function getState(): State {
  return state;
}

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  if (patch.records) write(RECORDS_KEY, state.records);
  if (patch.teams) write(TEAMS_KEY, state.teams);
  if (patch.scouted) write(SCOUTED_KEY, state.scouted);
  listeners.forEach(l => l());
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    cb => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => select(state),
  );
}

export function updateRecord(recordId: string, patch: Partial<SavedRecord>) {
  setState({
    records: state.records.map(r =>
      r.recordId === recordId ? { ...r, ...patch } : r,
    ),
  });
}

/** Adds a record. Returns false if the phone could not store it. */
export function addRecord(record: SavedRecord): boolean {
  const records = [...state.records, record];
  const ok = write(RECORDS_KEY, records);
  if (!ok) return false;
  state = { ...state, records };
  listeners.forEach(l => l());
  return true;
}

export function getPasscode(): string {
  try {
    return localStorage.getItem(PASSCODE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function savePasscode(passcode: string) {
  try {
    localStorage.setItem(PASSCODE_KEY, passcode.trim());
  } catch {
    // The box will ask again.
  }
  setState({ needPasscode: false, passcodeMessage: '' });
}

export function clearPasscode() {
  try {
    localStorage.removeItem(PASSCODE_KEY);
  } catch {
    // Nothing to do.
  }
}

export function loadDraft(): Values | null {
  return read<Values | null>(DRAFT_KEY, null);
}

export function saveDraft(values: Values) {
  write(DRAFT_KEY, values);
}
