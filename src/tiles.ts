import { FIELD_LEFT, FIELD_SIZE, FIELD_TOP, IMAGE_H, IMAGE_W } from "./paths";

/**
 * Shooting tiles. The FTC field is 6 by 6 foam tiles. The pit scout taps the tiles the team
 * shoots from. Columns are A to F from the left, rows are 1 to 6 from the top, as the field
 * picture is drawn (public/field-map.png). A tile is named by column then row, like "C4".
 */

export const COLS = ["A", "B", "C", "D", "E", "F"];
export const TILE = FIELD_SIZE / 6;
const KEY = "pit.tiles";

export const tileName = (col: number, row: number) => `${COLS[col]}${row + 1}`;

const VALID = /^[A-F][1-6]$/;

/** Sorts by row then column so the list reads the same way every time. */
export function sortTiles(tiles: string[]): string[] {
  const rank = (t: string) => Number(t[1]) * 10 + COLS.indexOf(t[0]);
  return [...new Set(tiles)].filter((t) => VALID.test(t)).sort((a, b) => rank(a) - rank(b));
}

export function loadTiles(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? sortTiles(list.map(String)) : [];
  } catch {
    return [];
  }
}

export function saveTiles(tiles: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(tiles));
  } catch {
    // The selection still works. It just would not survive closing the page.
  }
}

function loadFieldImage(): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("the field picture did not load"));
    img.src = `${import.meta.env.BASE_URL}field-map.png`;
  });
}

/** The field with the chosen tiles in yellow, as a small JPEG (about 900 pixels wide). */
export async function renderTilesImage(tiles: string[]): Promise<Blob> {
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

  for (const t of tiles) {
    const c = COLS.indexOf(t[0]);
    const r = Number(t[1]) - 1;
    ctx.fillStyle = "rgba(250, 204, 21, 0.6)";
    ctx.fillRect(FIELD_LEFT + c * TILE, FIELD_TOP + r * TILE, TILE, TILE);
  }
  // Tile names, so the picture can be read without the list.
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      const name = tileName(c, r);
      ctx.fillStyle = tiles.includes(name) ? "#713f12" : "rgba(0, 0, 0, 0.35)";
      ctx.fillText(name, FIELD_LEFT + c * TILE + 10, FIELD_TOP + r * TILE + 8);
    }
  }
  ctx.strokeStyle = "#1a1a1a";
  ctx.lineWidth = 3;
  ctx.strokeRect(FIELD_LEFT, FIELD_TOP, FIELD_SIZE, FIELD_SIZE);

  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && (blob.size <= 600_000 || quality === 0.5)) return blob;
  }
  throw new Error("Could not make the tiles picture");
}
