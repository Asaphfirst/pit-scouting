/**
 * Auto paths. A scout draws where the robot starts, where it drives in auto and where it
 * shoots, on the field picture. The drawing is kept as simple numbers on the phone while
 * it is being drawn, then turned into a small JPEG picture when the record is saved. The
 * picture goes to the Sheet the same way a photo does.
 *
 * All numbers are pixels of the field picture (public/field-map.png, 1366 by 1380). The
 * field itself is the square from (148, 160) that is 1061 pixels wide, for 144 inches.
 */

export const MAX_PATHS = 5;
export const IMAGE_W = 1366;
export const IMAGE_H = 1380;
export const FIELD_LEFT = 148;
export const FIELD_TOP = 160;
export const FIELD_SIZE = 1061;
/** An FTC robot is at most 18 inches square. */
export const ROBOT = Math.round((FIELD_SIZE / 144) * 18);

export type Point = [number, number];

export interface AutoPath {
  /** Stays the same for the life of the path, so React keeps the right one. */
  key: string;
  label: string;
  robot: { x: number; y: number; h: number };
  /** Each drag along the field is one line. */
  trail: Point[][];
  shots: Point[];
}

export function newPath(): AutoPath {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label: "",
    robot: {
      x: FIELD_LEFT + FIELD_SIZE / 2,
      y: FIELD_TOP + FIELD_SIZE - ROBOT,
      h: 0,
    },
    trail: [],
    shots: [],
  };
}

/** Keeps the robot square inside the field, whatever way it is turned. */
export function clampRobot(r: { x: number; y: number; h: number }) {
  const a = (r.h * Math.PI) / 180;
  const e = (ROBOT / 2) * (Math.abs(Math.cos(a)) + Math.abs(Math.sin(a)));
  r.x = Math.min(FIELD_LEFT + FIELD_SIZE - e, Math.max(FIELD_LEFT + e, r.x));
  r.y = Math.min(FIELD_TOP + FIELD_SIZE - e, Math.max(FIELD_TOP + e, r.y));
}

export function clampPoint(p: Point): Point {
  return [
    Math.round(Math.min(FIELD_LEFT + FIELD_SIZE, Math.max(FIELD_LEFT, p[0]))),
    Math.round(Math.min(FIELD_TOP + FIELD_SIZE, Math.max(FIELD_TOP, p[1]))),
  ];
}

/** Angle of an arrow from one point to another, in degrees clockwise from straight up. */
export function arrowAngle(from: Point, to: Point): number {
  return (Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180) / Math.PI;
}

/** The point the arrow at the end of a line points away from (a little way back). */
export function arrowFrom(seg: Point[]): Point {
  const end = seg[seg.length - 1];
  for (let i = seg.length - 2; i >= 0; i--) {
    if (Math.hypot(end[0] - seg[i][0], end[1] - seg[i][1]) >= 18) return seg[i];
  }
  return seg[0];
}

const PATHS_KEY = "pit.paths";

/** Drawings in progress, kept on the phone so closing the page does not lose them. */
export function loadPaths(): AutoPath[] {
  try {
    const text = localStorage.getItem(PATHS_KEY);
    const list = text ? (JSON.parse(text) as AutoPath[]) : [];
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (p) =>
          p &&
          typeof p.key === "string" &&
          p.robot &&
          [p.robot.x, p.robot.y, p.robot.h].every(Number.isFinite) &&
          Array.isArray(p.trail) &&
          Array.isArray(p.shots),
      )
      .slice(0, MAX_PATHS)
      .map((p) => ({ ...p, label: String(p.label ?? "").slice(0, 60) }));
  } catch {
    return [];
  }
}

export function savePaths(paths: AutoPath[]) {
  try {
    localStorage.setItem(PATHS_KEY, JSON.stringify(paths));
  } catch {
    // The drawing still works. It just would not survive closing the page.
  }
}

const TRAIL = "#0e7c74";
const ROBOT_COLOUR = "#002f67";
const SHOT = "#f59e0b";

function loadFieldImage(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("the field picture did not load"));
    img.src = `${import.meta.env.BASE_URL}field-map.png`;
  });
}

/** Draws the field with the path on it and returns a JPEG (about 900 pixels wide). */
export async function renderPathImage(path: AutoPath): Promise<Blob> {
  const img = await loadFieldImage();
  const scale = 0.66;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(IMAGE_W * scale);
  canvas.height = Math.round(IMAGE_H * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("drawing: no canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  ctx.scale(scale, scale);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const seg of path.trail) {
    if (seg.length === 0) continue;
    if (seg.length > 1) {
      for (const pass of [0, 1]) {
        ctx.beginPath();
        seg.forEach((p, i) =>
          i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]),
        );
        if (pass === 0) {
          ctx.setLineDash([]);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 18;
        } else {
          ctx.setLineDash([30, 20]);
          ctx.strokeStyle = TRAIL;
          ctx.lineWidth = 9;
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      const end = seg[seg.length - 1];
      ctx.save();
      ctx.translate(end[0], end[1]);
      ctx.rotate((arrowAngle(arrowFrom(seg), end) * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(24, 20);
      ctx.lineTo(-24, 20);
      ctx.closePath();
      ctx.fillStyle = TRAIL;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(seg[0][0], seg[0][1], 16, 0, Math.PI * 2);
    ctx.fillStyle = TRAIL;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  path.shots.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p[0], p[1], 34, 0, Math.PI * 2);
    ctx.fillStyle = SHOT;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.fillStyle = "#1a1a1a";
    ctx.font = "bold 40px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), p[0], p[1] + 2);
  });

  // The robot is drawn where the scout left it (the end of its path). The dot marks the start.
  const half = ROBOT / 2;
  ctx.save();
  ctx.translate(path.robot.x, path.robot.y);
  ctx.rotate((path.robot.h * Math.PI) / 180);
  ctx.fillStyle = "rgba(0, 47, 103, 0.3)";
  ctx.fillRect(-half, -half, ROBOT, ROBOT);
  ctx.strokeStyle = ROBOT_COLOUR;
  ctx.lineWidth = 8;
  ctx.strokeRect(-half, -half, ROBOT, ROBOT);
  ctx.beginPath();
  ctx.moveTo(-half + 8, -half + 8);
  ctx.lineTo(half - 8, -half + 8);
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(26, -8);
  ctx.lineTo(-26, -8);
  ctx.closePath();
  ctx.fillStyle = ROBOT_COLOUR;
  ctx.fill();
  ctx.restore();

  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && (blob.size <= 600_000 || quality === 0.5)) return blob;
  }
  throw new Error("Could not make the path picture");
}
