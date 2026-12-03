import { useRef, useState } from "react";
import {
  FIELD_LEFT,
  FIELD_SIZE,
  FIELD_TOP,
  IMAGE_H,
  IMAGE_W,
  MAX_PATHS,
  ROBOT,
  arrowAngle,
  arrowFrom,
  clampPoint,
  clampRobot,
  newPath,
} from "./paths";
import type { AutoPath, Point } from "./paths";

type Mode = "start" | "draw" | "shoot";

const HINTS: Record<Mode, string> = {
  start: "Drag the robot to where it starts. Drag the round handle to turn it.",
  draw: "Drag the robot along its auto path. A line follows it. Each drag is a new line.",
  shoot: "Tap the field where it shoots. Tap a marker again to remove it.",
};

const SHOT_RADIUS = 34;

type Drag =
  | { kind: "move"; pid: number; dx: number; dy: number; trail: boolean }
  | { kind: "turn"; pid: number };

/**
 * Draws up to five auto paths for one team. One robot, on the field picture. A path is the
 * start position, the lines the robot drives and the places it shoots from.
 */
export function PathEditor({
  paths,
  onChange,
}: {
  paths: AutoPath[];
  onChange: (paths: AutoPath[]) => void;
}) {
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<Mode>("draw");
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  // The newest list. A fast drag sends many moves before the screen redraws, and each
  // one must build on the one before it, not on an older copy.
  const latest = useRef(paths);
  latest.current = paths;

  const index = Math.min(active, paths.length - 1);
  const path = paths[index];

  const update = (fn: (p: AutoPath) => AutoPath) => {
    const next = latest.current.map((p, i) => (i === index ? fn(p) : p));
    latest.current = next;
    onChange(next);
  };

  function add() {
    if (latest.current.length >= MAX_PATHS) return;
    const next = [...latest.current, newPath()];
    latest.current = next;
    onChange(next);
    setActive(next.length - 1);
    setMode("start");
  }

  function remove() {
    const next = latest.current.filter((_, i) => i !== index);
    latest.current = next;
    onChange(next);
    setActive(Math.max(0, index - 1));
  }

  function toField(e: React.PointerEvent): Point {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return [p.x, p.y];
  }

  function onDown(e: React.PointerEvent<SVGSVGElement>) {
    const current = latest.current[index];
    if (!current || drag.current) return;
    const target = (e.target as Element).closest("[data-part]");
    const part = target?.getAttribute("data-part");
    const at = toField(e);
    if (part === "handle") {
      e.preventDefault();
      drag.current = { kind: "turn", pid: e.pointerId };
    } else if (part === "robot" && mode !== "shoot") {
      e.preventDefault();
      const trail = mode === "draw";
      drag.current = {
        kind: "move",
        pid: e.pointerId,
        dx: current.robot.x - at[0],
        dy: current.robot.y - at[1],
        trail,
      };
      if (trail) {
        update((p) => ({
          ...p,
          trail: [...p.trail, [[Math.round(p.robot.x), Math.round(p.robot.y)]]],
        }));
      }
    } else if (mode === "shoot") {
      e.preventDefault();
      update((p) => {
        const near = p.shots.findIndex(
          (s) => Math.hypot(s[0] - at[0], s[1] - at[1]) <= SHOT_RADIUS * 1.3,
        );
        return {
          ...p,
          shots:
            near >= 0
              ? p.shots.filter((_, i) => i !== near)
              : [...p.shots, clampPoint(at)],
        };
      });
      return;
    } else {
      return;
    }
    try {
      svgRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // Dragging still works without capture on most phones.
    }
  }

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pid || !latest.current[index]) return;
    const at = toField(e);
    if (d.kind === "move") {
      update((p) => {
        const robot = { ...p.robot, x: at[0] + d.dx, y: at[1] + d.dy };
        clampRobot(robot);
        if (!d.trail || p.trail.length === 0) return { ...p, robot };
        const trail = p.trail.map((s) => s.slice());
        const seg = trail[trail.length - 1];
        const last = seg[seg.length - 1];
        // A point about every 1.2 inches, so the line is smooth and small.
        if (Math.hypot(robot.x - last[0], robot.y - last[1]) >= 9) {
          seg.push([Math.round(robot.x), Math.round(robot.y)]);
        }
        return { ...p, robot, trail };
      });
    } else {
      update((p) => {
        const angle =
          (Math.atan2(at[0] - p.robot.x, -(at[1] - p.robot.y)) * 180) / Math.PI;
        const robot = {
          ...p.robot,
          h: (((Math.round(angle / 5) * 5) % 360) + 360) % 360,
        };
        clampRobot(robot);
        return { ...p, robot };
      });
    }
  }

  function onUp(e: React.PointerEvent<SVGSVGElement>) {
    const d = drag.current;
    if (!d || e.pointerId !== d.pid) return;
    drag.current = null;
    if (d.kind === "move" && d.trail) {
      // A tap with no movement is not a line.
      update((p) => ({
        ...p,
        trail: p.trail.filter(
          (s, i) => i !== p.trail.length - 1 || s.length > 1,
        ),
      }));
    }
    try {
      svgRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Nothing to release.
    }
  }

  function turn(by: number) {
    update((p) => {
      const robot = { ...p.robot, h: (((p.robot.h + by) % 360) + 360) % 360 };
      clampRobot(robot);
      return { ...p, robot };
    });
  }

  const half = ROBOT / 2;

  return (
    <div className="paths">
      <div className="path-tabs" role="tablist" aria-label="Auto paths">
        {paths.map((p, i) => (
          <button
            key={p.key}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={i === index ? "on" : ""}
            onClick={() => setActive(i)}
          >
            Path {i + 1}
          </button>
        ))}
        {paths.length < MAX_PATHS && (
          <button type="button" className="add" onClick={add}>
            + Add a path
          </button>
        )}
      </div>

      {!path && (
        <small>
          Draw how the robot moves in auto. Up to {MAX_PATHS} paths, one for
          each option the team has.
        </small>
      )}

      {path && (
        <>
          <label className="field">
            <span className="label">What this path does</span>
            <input
              type="text"
              maxLength={60}
              placeholder="for example Left side, 3 launches, parks"
              value={path.label}
              onChange={(e) => update((p) => ({ ...p, label: e.target.value }))}
            />
          </label>

          <div className="choices" role="group" aria-label="What to draw">
            {(
              [
                ["start", "Start spot"],
                ["draw", "Draw path"],
                ["shoot", "Shooting spot"],
              ] as const
            ).map(([m, name]) => (
              <button
                key={m}
                type="button"
                className={mode === m ? "on" : ""}
                aria-pressed={mode === m}
                onClick={() => setMode(m)}
              >
                {name}
              </button>
            ))}
          </div>
          <small>{HINTS[mode]}</small>

          <div className={`board ${mode}`}>
            <svg
              ref={svgRef}
              viewBox={`0 0 ${IMAGE_W} ${IMAGE_H}`}
              role="img"
              aria-label={`Field for auto path ${index + 1}`}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              <image
                href={`${import.meta.env.BASE_URL}field-map.png`}
                x="0"
                y="0"
                width={IMAGE_W}
                height={IMAGE_H}
              />
              <rect
                x={FIELD_LEFT}
                y={FIELD_TOP}
                width={FIELD_SIZE}
                height={FIELD_SIZE}
                fill="none"
                pointerEvents="none"
              />
              {path.trail.map((seg, i) => {
                const pts = seg.map((p) => `${p[0]},${p[1]}`).join(" ");
                const end = seg[seg.length - 1];
                return (
                  <g key={i} className="trail" pointerEvents="none">
                    {seg.length > 1 && (
                      <>
                        <polyline className="halo" points={pts} />
                        <polyline className="line" points={pts} />
                        <path
                          className="arrow"
                          d="M0 -30 L24 20 H-24 Z"
                          transform={`translate(${end[0]} ${end[1]}) rotate(${arrowAngle(arrowFrom(seg), end)})`}
                        />
                      </>
                    )}
                    <circle
                      className="start-dot"
                      cx={seg[0][0]}
                      cy={seg[0][1]}
                      r="16"
                    />
                  </g>
                );
              })}
              {path.shots.map((s, i) => (
                <g key={i} className="shot" pointerEvents="none">
                  <circle cx={s[0]} cy={s[1]} r={SHOT_RADIUS} />
                  <text x={s[0]} y={s[1] + 2}>
                    {i + 1}
                  </text>
                </g>
              ))}
              <g
                transform={`translate(${path.robot.x} ${path.robot.y}) rotate(${path.robot.h})`}
              >
                <g data-part="robot" className="robot">
                  <rect x={-half} y={-half} width={ROBOT} height={ROBOT} />
                  <path
                    className="front"
                    d={`M${-half + 8} ${-half + 8} H${half - 8}`}
                  />
                  <path className="chev" d="M0 -38 L26 -8 H-26 Z" />
                </g>
                <g data-part="handle" className="handle">
                  <line x1="0" y1={-half} x2="0" y2={-(half + 62)} />
                  <circle cx="0" cy={-(half + 62)} r="24" />
                  <circle className="hit" cx="0" cy={-(half + 62)} r="90" />
                </g>
              </g>
            </svg>
          </div>

          <div className="rot">
            <button type="button" onClick={() => turn(-90)}>
              -90°
            </button>
            <button type="button" onClick={() => turn(-15)}>
              -15°
            </button>
            <button type="button" onClick={() => turn(15)}>
              +15°
            </button>
            <button type="button" onClick={() => turn(90)}>
              +90°
            </button>
          </div>

          <div className="path-actions">
            <button
              type="button"
              disabled={path.trail.length === 0}
              onClick={() =>
                update((p) => ({ ...p, trail: p.trail.slice(0, -1) }))
              }
            >
              Undo last line
            </button>
            <button
              type="button"
              disabled={path.trail.length === 0 && path.shots.length === 0}
              onClick={() => update((p) => ({ ...p, trail: [], shots: [] }))}
            >
              Clear drawing
            </button>
            <button type="button" className="danger" onClick={remove}>
              Delete path {index + 1}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
