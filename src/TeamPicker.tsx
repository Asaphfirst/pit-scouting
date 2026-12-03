import { useMemo, useState } from "react";
import type { Team } from "./store";

/**
 * The team chooser. A normal phone dropdown cannot colour its rows, so this opens
 * its own list. Teams that already have a pit record are green with a tick.
 */
export function TeamPicker({
  teams,
  scouted,
  value,
  onChange,
}: {
  teams: Team[];
  scouted: Set<number>;
  value: string;
  onChange: (teamNumber: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const chosen = teams.find((t) => String(t.number) === value);
  const done = teams.filter((t) => scouted.has(t.number)).length;

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) => String(t.number).includes(q) || t.name.toLowerCase().includes(q),
    );
  }, [teams, search]);

  function pick(t: Team) {
    onChange(String(t.number));
    setOpen(false);
    setSearch("");
  }

  return (
    <>
      <button
        type="button"
        className={`team-button${chosen && scouted.has(chosen.number) ? " done" : ""}`}
        onClick={() => setOpen(true)}
      >
        {chosen
          ? `${chosen.number} ${chosen.name}${scouted.has(chosen.number) ? "  (scouted)" : ""}`
          : "Choose a team"}
      </button>
      <small>
        Green teams are already scouted: {done} of {teams.length}.
      </small>
      {open && (
        <div className="picker" role="dialog" aria-label="Choose a team">
          <div className="picker-top">
            <input
              type="search"
              autoFocus
              placeholder="Search by number or name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button type="button" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <ul>
            {shown.map((t) => {
              const isDone = scouted.has(t.number);
              return (
                <li key={t.number}>
                  <button
                    type="button"
                    className={isDone ? "done" : ""}
                    onClick={() => pick(t)}
                  >
                    <span>
                      {t.number} {t.name}
                    </span>
                    {isDone && <b>Scouted</b>}
                  </button>
                </li>
              );
            })}
            {shown.length === 0 && <li className="none">No team matches.</li>}
          </ul>
        </div>
      )}
    </>
  );
}
