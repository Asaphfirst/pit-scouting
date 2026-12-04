import { useEffect, useMemo, useRef, useState } from "react";
import {
  COUNTER_MAX,
  DRIVETRAINS,
  LAUNCHERS,
  EMPTY,
  MAX_PHOTOS,
  problems,
} from "./config";
import { PathEditor } from "./PathEditor";
import { TileMap } from "./TileMap";
import {
  loadPreferred,
  loadTiles,
  renderTilesImage,
  savePreferred,
  saveTiles,
} from "./tiles";
import { loadPaths, renderPathImage, savePaths } from "./paths";
import type { AutoPath } from "./paths";
import { TeamPicker } from "./TeamPicker";
import type { NumberKey, TickKey, Values } from "./config";
import {
  deletePhoto,
  draftKey,
  getPhoto,
  pathKey,
  tilesKey,
  putPhoto,
  recordKey,
  shrink,
} from "./photos";
import { fetchTeams, runQueue, startSender } from "./send";
import {
  addRecord,
  loadDraft,
  savePasscode,
  saveDraft,
  useStore,
} from "./store";
import type { SavedRecord } from "./store";

interface DraftPhoto {
  slot: number;
  blob: Blob;
  url: string;
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="card-body">{children}</div>
    </section>
  );
}

function Counter({
  label,
  value,
  max,
  onChange,
  typeable = false,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (n: number) => void;
  /** Show the number as a box the scout can type in, as well as the buttons. */
  typeable?: boolean;
}) {
  return (
    <div className="row">
      <span className="label">{label}</span>
      <div className="counter">
        <button
          type="button"
          aria-label={`Less ${label}`}
          disabled={value <= 0}
          onClick={() => onChange(Math.max(0, value - 1))}
        >
          -
        </button>
        {typeable ? (
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={max}
            className="count-box"
            aria-label={label}
            value={value}
            onFocus={(e) => e.target.select()}
            onChange={(e) => {
              const n = Math.floor(Number(e.target.value));
              onChange(
                e.target.value === "" || Number.isNaN(n)
                  ? 0
                  : Math.min(max, Math.max(0, n)),
              );
            }}
          />
        ) : (
          <output aria-label={label}>{value}</output>
        )}
        <button
          type="button"
          aria-label={`More ${label}`}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          +
        </button>
      </div>
    </div>
  );
}

function Tick({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (b: boolean) => void;
}) {
  return (
    <div className="row">
      <span className="label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <button
        type="button"
        className={`tick ${on ? "on" : ""}`}
        aria-pressed={on}
        aria-label={label}
        onClick={() => onChange(!on)}
      >
        {on ? "Yes" : "No"}
      </button>
    </div>
  );
}

function PasscodeBox() {
  const message = useStore((s) => s.passcodeMessage);
  const [text, setText] = useState("");
  return (
    <form
      className="passcode"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim() === "") return;
        savePasscode(text);
        setText("");
        void fetchTeams();
        void runQueue();
      }}
    >
      <p>
        {message || "Enter the pit passcode to load teams and send records."}
      </p>
      <input
        type="password"
        autoComplete="off"
        aria-label="Pit passcode"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" disabled={text.trim() === ""}>
        Save passcode
      </button>
    </form>
  );
}

function recordStatus(r: SavedRecord): { text: string; tone: string } {
  // Photos and auto path drawings are both pictures sent after the record.
  const pictures = [...r.photos, ...(r.paths ?? []), ...(r.tiles ?? [])];
  const sent = pictures.filter((p) => p === "sent").length;
  const failed = pictures.filter((p) => p === "failed").length;
  if (r.status === "rejected") {
    return { text: `Not accepted by the Sheet: ${r.message}`, tone: "bad" };
  }
  if (r.status === "waiting") {
    return {
      text: `Waiting to send${r.message ? `: ${r.message}` : ""}`,
      tone: "wait",
    };
  }
  if (pictures.length === 0) return { text: "Sent to the Sheet", tone: "good" };
  if (sent + failed === pictures.length) {
    return failed > 0
      ? {
          text: `Sent. ${failed} picture${failed === 1 ? "" : "s"} could not be sent${r.message ? ` (${r.message})` : ""}`,
          tone: "bad",
        }
      : {
          text: `Sent, with ${sent} picture${sent === 1 ? "" : "s"}`,
          tone: "good",
        };
  }
  return {
    text: `Sent. Pictures waiting: ${sent} of ${pictures.length} sent${r.message ? ` (${r.message})` : ""}`,
    tone: "wait",
  };
}

export default function App() {
  const records = useStore((s) => s.records);
  const teams = useStore((s) => s.teams);
  const scoutedFromSheet = useStore((s) => s.scouted);
  const needPasscode = useStore((s) => s.needPasscode);
  const sending = useStore((s) => s.sending);

  const [values, setValues] = useState<Values>(() => {
    const draft = { ...EMPTY, ...(loadDraft() ?? {}) };
    // A draft from the older form may hold free text. Only the listed types are valid now.
    if (!(LAUNCHERS as readonly string[]).includes(draft.launcher)) {
      draft.launcher = "";
    }
    return draft;
  });
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const [paths, setPaths] = useState<AutoPath[]>(() => loadPaths());
  const [tiles, setTiles] = useState<string[]>(() => loadTiles());
  const [preferred, setPreferred] = useState<string>(() => loadPreferred());
  const [online, setOnline] = useState(() => navigator.onLine);
  const [lastCommit, setLastCommit] = useState<{
    recordId: string;
    snapshot: string;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    startSender();
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    // Bring back any photos that were added before the page was closed.
    void (async () => {
      const back: DraftPhoto[] = [];
      for (let slot = 1; slot <= MAX_PHOTOS; slot++) {
        try {
          const blob = await getPhoto(draftKey(slot));
          if (blob) back.push({ slot, blob, url: URL.createObjectURL(blob) });
        } catch {
          // No photo in this slot.
        }
      }
      if (back.length > 0) setPhotos(back);
    })();
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    saveDraft(values);
  }, [values]);

  useEffect(() => {
    savePaths(paths);
  }, [paths]);

  useEffect(() => {
    saveTiles(tiles);
  }, [tiles]);

  useEffect(() => {
    savePreferred(preferred);
  }, [preferred]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
  };
  const num = (key: NumberKey) => ({
    value: values[key],
    max: COUNTER_MAX[key],
    onChange: (n: number) => set(key, n),
  });
  const tick = (key: TickKey) => ({
    on: values[key],
    onChange: (b: boolean) => set(key, b),
  });

  const snapshot = useMemo(
    () => JSON.stringify([values, photos.map((p) => p.slot), paths, tiles, preferred]),
    [values, photos, paths, tiles, preferred],
  );
  const committed = lastCommit
    ? records.find((r) => r.recordId === lastCommit.recordId)
    : undefined;

  function clearForm(message: string) {
    for (const p of photos) {
      URL.revokeObjectURL(p.url);
      void deletePhoto(draftKey(p.slot));
    }
    setPhotos([]);
    setPaths([]);
    setTiles([]);
    setPreferred("");
    // Only the scouter name stays.
    setValues({ ...EMPTY, scouter: values.scouter });
    setLastCommit(null);
    setError("");
    setNotice(message);
    window.scrollTo({ top: 0 });
  }

  // The form clears by itself once the Sheet confirms the record, but only if it
  // has not been touched since Save (so the next team is never wiped).
  useEffect(() => {
    if (
      lastCommit &&
      committed?.status === "confirmed" &&
      snapshot === lastCommit.snapshot
    ) {
      const waiting = [
        ...committed.photos,
        ...(committed.paths ?? []),
        ...(committed.tiles ?? []),
      ].filter(
        (p) => p === "pending",
      ).length;
      clearForm(
        waiting > 0
          ? `Sent to the Sheet. Form cleared for the next team. ${waiting} picture${waiting === 1 ? " is" : "s are"} still sending.`
          : "Sent to the Sheet. Form cleared for the next team.",
      );
    } else if (lastCommit && committed?.status === "rejected") {
      // The Sheet said no. Keep the form and the message so the scout decides.
      setLastCommit(null);
      setError(`The Sheet did not accept this record: ${committed.message}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [committed?.status, snapshot, lastCommit]);

  const missing = problems(values);

  // Green in the team list: scouted on any phone (from the Sheet) or saved on this one.
  const scoutedSet = useMemo(() => {
    const set = new Set<number>(scoutedFromSheet);
    for (const r of records) if (r.status !== "rejected") set.add(r.teamNumber);
    return set;
  }, [scoutedFromSheet, records]);

  // Once what was missing is filled in, the "cannot save yet" message goes away.
  useEffect(() => {
    if (missing.length === 0 && error.startsWith("Cannot save yet"))
      setError("");
  }, [missing.length, error]);
  const teamName = teams.find(
    (t) => String(t.number) === values.teamNumber,
  )?.name;
  const alreadyOnPhone = records.some(
    (r) =>
      String(r.teamNumber) === values.teamNumber.trim() &&
      r.status !== "rejected" &&
      r.recordId !== lastCommit?.recordId,
  );

  async function addPhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    const slot = [1, 2, 3].find((s) => !photos.some((p) => p.slot === s));
    if (!slot) return;
    let small: Blob;
    try {
      small = await shrink(file);
    } catch (e) {
      setError(
        `Could not use that picture. Try taking it again. (${(e as Error).message})`,
      );
      return;
    }
    try {
      // Keeps the picture if the page is closed before saving. Not essential.
      await putPhoto(draftKey(slot), small);
    } catch {
      // The picture still works. It just would not survive closing the page.
    }
    setPhotos((p) => [
      ...p,
      { slot, blob: small, url: URL.createObjectURL(small) },
    ]);
  }

  function removePhoto(p: DraftPhoto) {
    URL.revokeObjectURL(p.url);
    void deletePhoto(draftKey(p.slot));
    setPhotos((list) => list.filter((x) => x.slot !== p.slot));
  }

  async function save() {
    if (busy) return;
    if (missing.length > 0) {
      // Tell the scout what is missing, near the button, instead of doing nothing.
      setNotice("");
      setError(`Cannot save yet. Still needed: ${missing.join(", ")}.`);
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const recordId = newId();
      // Pictures first, so a record never points at a picture that is not stored.
      for (const p of photos) {
        await putPhoto(recordKey(recordId, p.slot), p.blob);
      }
      // Each auto path drawing becomes a small picture, kept on the phone like a photo.
      for (let i = 0; i < paths.length; i++) {
        await putPhoto(
          pathKey(recordId, i + 1),
          await renderPathImage(paths[i]),
        );
      }
      // The chosen shooting tiles become one picture, kept on the phone like a photo.
      if (tiles.length > 0) {
        await putPhoto(tilesKey(recordId), await renderTilesImage(tiles, preferred));
      }
      const record: SavedRecord = {
        recordId,
        teamNumber: Number(values.teamNumber.trim()),
        values,
        scoutedAt: new Date().toISOString(),
        status: "waiting",
        message: "",
        attempts: 0,
        // Photos are numbered in the order they are shown.
        photos: photos.map(() => "pending" as const),
        paths: paths.map(() => "pending" as const),
        pathLabels: paths.map((p) => p.label.trim().slice(0, 60)),
        tiles: tiles.length > 0 ? ["pending" as const] : [],
        tilesText: tiles.join(","),
        preferredTile: preferred,
      };
      // Rename the stored pictures to 1, 2, 3 in the order shown.
      for (let i = 0; i < photos.length; i++) {
        if (photos[i].slot !== i + 1) {
          await putPhoto(recordKey(recordId, i + 1), photos[i].blob);
        }
      }
      if (!addRecord(record)) {
        setError(
          "NOT SAVED on this phone. Do not close this page. Write the details down or try again.",
        );
        return;
      }
      setLastCommit({ recordId, snapshot });
      void runQueue();
    } catch (e) {
      setError(`NOT SAVED on this phone. Try again. (${(e as Error).message})`);
    } finally {
      setBusy(false);
    }
  }

  const pending = records.filter(
    (r) =>
      r.status === "waiting" ||
      r.photos.includes("pending") ||
      (r.paths ?? []).includes("pending") ||
      (r.tiles ?? []).includes("pending"),
  ).length;

  return (
    <main>
      <header>
        <h1>Pit scouting</h1>
        <p className={online ? "net on" : "net off"}>
          {online ? "Online" : "No internet"}
          {pending > 0 ? `. Not fully sent: ${pending}` : ""}
        </p>
      </header>

      {needPasscode && <PasscodeBox />}
      {notice && (
        <p className="banner good" role="status">
          {notice}
        </p>
      )}

      <Card title="Team">
        <div className="field">
          <span className="label">Team</span>
          {teams.length > 0 ? (
            <TeamPicker
              teams={teams}
              scouted={scoutedSet}
              value={values.teamNumber}
              onChange={(n) => set("teamNumber", n)}
            />
          ) : (
            <input
              type="number"
              inputMode="numeric"
              placeholder="Type the team number"
              value={values.teamNumber}
              onChange={(e) => set("teamNumber", e.target.value)}
            />
          )}
        </div>
        {teams.length === 0 && (
          <small>The team list has not loaded yet, so type the number.</small>
        )}
        {teamName && <p className="team-name">{teamName}</p>}
        {alreadyOnPhone && (
          <p className="banner wait">
            This team already has a pit record on this phone. Saving again adds
            a new row in the Sheet. The older row stays, marked Replaced.
          </p>
        )}
        <label className="field">
          <span className="label">Your name</span>
          <input
            type="text"
            maxLength={30}
            autoComplete="off"
            value={values.scouter}
            onChange={(e) => set("scouter", e.target.value)}
          />
        </label>
      </Card>

      <Card title="Drivetrain">
        <label className="field">
          <span className="label">Type of drivetrain</span>
          <select
            value={values.drivetrain}
            onChange={(e) => set("drivetrain", e.target.value)}
          >
            <option value="">Choose a drivetrain</option>
            {DRIVETRAINS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        {values.drivetrain === "Other" && (
          <label className="field">
            <span className="label">Describe the drivetrain</span>
            <input
              type="text"
              maxLength={100}
              value={values.drivetrainOther}
              onChange={(e) => set("drivetrainOther", e.target.value)}
            />
          </label>
        )}
        <Counter label="Motors driving it" {...num("driveMotors")} />
        <label className="field">
          <span className="label">Drivetrain ratio</span>
          <input
            type="text"
            maxLength={20}
            placeholder="for example 12:1"
            value={values.driveRatio}
            onChange={(e) => set("driveRatio", e.target.value)}
          />
        </label>
      </Card>

      <Card title="Launcher">
        <label className="field">
          <span className="label">Type of launcher</span>
          <select
            value={values.launcher}
            onChange={(e) => set("launcher", e.target.value)}
          >
            <option value="">Choose a launcher type</option>
            {LAUNCHERS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </label>
        {values.launcher === "Other" && (
          <label className="field">
            <span className="label">Describe the launcher</span>
            <input
              type="text"
              maxLength={100}
              value={values.launcherOther}
              onChange={(e) => set("launcherOther", e.target.value)}
            />
          </label>
        )}
        <Counter label="Motors on the shooter" {...num("shooterMotors")} />
        <Tick label="Hooded shooter" {...tick("hooded")} />
        <Tick label="Adjustable hood" {...tick("adjustableHood")} />
        <Tick label="Shoots while moving" {...tick("shootWhileMoving")} />
        <Tick label="Automatic aiming or vision" {...tick("autoAim")} />
      </Card>

      <Card title="Shooting positions">
        <TileMap
          tiles={tiles}
          preferred={preferred}
          onTiles={setTiles}
          onPreferred={setPreferred}
        />
      </Card>

      <Card title="Intake">
        <Tick label="Can intake from the FLOWER" {...tick("intakeFlower")} />
      </Card>

      <Card title="Possession">
        <Counter label="Elements it can hold" {...num("holds")} />
        <Tick
          label="Can over-possess"
          hint="Can it hold more elements than the limit?"
          {...tick("overPossess")}
        />
      </Card>

      <Card title="Auto">
        <Tick label="Can leave the wall" {...tick("autoLeave")} />
        <Tick label="Can park" {...tick("autoPark")} />
        <Counter
          label="Successful launches in a match"
          typeable
          {...num("autoLaunches")}
        />
      </Card>

      <Card title="Auto paths">
        <PathEditor paths={paths} onChange={setPaths} />
      </Card>

      <Card title="Teleop">
        <Counter
          label="Successful launches in a match"
          typeable
          {...num("teleLaunches")}
        />
        <Tick label="Can play defence" {...tick("playsDefence")} />
      </Card>

      <Card title="Comment">
        <textarea
          maxLength={200}
          rows={3}
          aria-label="Comment"
          placeholder="What stood out? 200 characters at most."
          value={values.comment}
          onChange={(e) => set("comment", e.target.value)}
        />
        <small>{values.comment.length} of 200</small>
      </Card>

      <Card title={`Photos (up to ${MAX_PHOTOS})`}>
        <div className="photos">
          {photos.map((p) => (
            <figure key={p.slot}>
              <img src={p.url} alt={`Robot photo ${p.slot}`} />
              <button type="button" onClick={() => removePhoto(p)}>
                Remove
              </button>
            </figure>
          ))}
        </div>
        {photos.length < MAX_PHOTOS && (
          <>
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(e) => {
                void addPhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              className="secondary"
              onClick={() => fileInput.current?.click()}
            >
              Take or choose a photo
            </button>
          </>
        )}
      </Card>

      <section className="save">
        {missing.length > 0 && (
          <p className="banner wait">Still needed: {missing.join(", ")}</p>
        )}
        {error && (
          <p className="banner bad" role="alert">
            {error}
          </p>
        )}
        {lastCommit && committed && committed.status === "waiting" && (
          <div className="banner wait">
            <strong>NOT SENT YET.</strong> Saved on this phone.{" "}
            {committed.message ? `${committed.message}. ` : "Sending now. "}
            The form stays filled until the Sheet confirms.
            <button
              type="button"
              className="secondary"
              onClick={() =>
                clearForm(
                  "Form cleared. The record is saved on this phone and will send when internet is back.",
                )
              }
            >
              Clear anyway, it is saved on this phone and will send when
              internet is back
            </button>
          </div>
        )}
        <button
          type="button"
          className="primary"
          disabled={busy || !!lastCommit}
          onClick={() => void save()}
        >
          {busy
            ? "Saving..."
            : lastCommit
              ? "Waiting for the Sheet..."
              : "Save and send"}
        </button>
      </section>

      <Card title="Saved on this phone">
        {records.length === 0 && <small>Nothing saved yet.</small>}
        <ul className="records">
          {[...records].reverse().map((r) => {
            const s = recordStatus(r);
            const name = teams.find((t) => t.number === r.teamNumber)?.name;
            return (
              <li key={r.recordId} className={s.tone}>
                <strong>
                  {r.teamNumber} {name ?? ""}
                </strong>
                <span>{s.text}</span>
              </li>
            );
          })}
        </ul>
        {pending > 0 && (
          <button
            type="button"
            className="secondary"
            disabled={sending}
            onClick={() => void runQueue()}
          >
            {sending ? "Sending..." : "Send now"}
          </button>
        )}
      </Card>
    </main>
  );
}
