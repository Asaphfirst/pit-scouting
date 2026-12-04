import { useState } from "react";
import { TILE, sortTiles, tileName } from "./tiles";
import { FIELD_LEFT, FIELD_TOP, IMAGE_H, IMAGE_W } from "./paths";

type Mode = "shoot" | "preferred";

/**
 * The field with 36 tappable tiles. In Shooting tiles mode a tapped tile turns yellow and a
 * second tap clears it. In Preferred tile mode one tile turns orange: tapping another tile
 * moves the orange, tapping the orange tile clears it. The preferred tile is always one of the
 * shooting tiles, so choosing it adds it to them. Both lists are changed from the latest list,
 * so two quick taps never lose one.
 */
export function TileMap({
  tiles,
  preferred,
  onTiles,
  onPreferred,
}: {
  tiles: string[];
  preferred: string;
  onTiles: (update: (current: string[]) => string[]) => void;
  onPreferred: (update: (current: string) => string) => void;
}) {
  const [mode, setMode] = useState<Mode>("shoot");

  const tap = (name: string) => {
    if (mode === "shoot") {
      onTiles((current) =>
        current.includes(name)
          ? current.filter((t) => t !== name)
          : sortTiles([...current, name]),
      );
      // Clearing the preferred tile from the shooting tiles clears the preference too.
      if (name === preferred && tiles.includes(name)) onPreferred(() => "");
    } else {
      onTiles((current) =>
        current.includes(name) ? current : sortTiles([...current, name]),
      );
      onPreferred((current) => (current === name ? "" : name));
    }
  };

  return (
    <div className="tilemap">
      <div className="tile-modes" role="group" aria-label="What a tap does">
        <button
          type="button"
          className={mode === "shoot" ? "on shoot" : ""}
          aria-pressed={mode === "shoot"}
          onClick={() => setMode("shoot")}
        >
          Shooting tiles (yellow)
        </button>
        <button
          type="button"
          className={mode === "preferred" ? "on preferred" : ""}
          aria-pressed={mode === "preferred"}
          onClick={() => setMode("preferred")}
        >
          Preferred tile (orange)
        </button>
      </div>
      <small>
        {mode === "shoot"
          ? "Tap each tile the team shoots from. Tap again to clear."
          : "Tap the ONE tile the team prefers to shoot from. Tap another to move it, tap it again to clear."}{" "}
        Columns A to F go left to right, rows 1 to 6 go top to bottom.
      </small>
      <div className={mode === "shoot" ? "board shoot" : "board preferred"}>
        <svg
          viewBox={`0 0 ${IMAGE_W} ${IMAGE_H}`}
          role="group"
          aria-label="Field tiles the team shoots from"
        >
          <image
            href={`${import.meta.env.BASE_URL}field-map.png`}
            x="0"
            y="0"
            width={IMAGE_W}
            height={IMAGE_H}
          />
          {Array.from({ length: 36 }, (_, i) => {
            const c = i % 6;
            const r = Math.floor(i / 6);
            const name = tileName(c, r);
            const pref = name === preferred;
            const on = tiles.includes(name);
            return (
              <g
                key={name}
                role="button"
                aria-label={`Tile ${name}${pref ? " preferred" : ""}`}
                aria-pressed={on}
                onClick={() => tap(name)}
                style={{ cursor: "pointer" }}
              >
                <rect
                  x={FIELD_LEFT + c * TILE}
                  y={FIELD_TOP + r * TILE}
                  width={TILE}
                  height={TILE}
                  fill={
                    pref
                      ? "rgba(249, 115, 22, 0.75)"
                      : on
                        ? "rgba(250, 204, 21, 0.6)"
                        : "rgba(255,255,255,0.01)"
                  }
                  stroke={pref ? "#c2410c" : on ? "#ca8a04" : "none"}
                  strokeWidth={pref ? 10 : on ? 6 : 0}
                />
                <text
                  x={FIELD_LEFT + c * TILE + 10}
                  y={FIELD_TOP + r * TILE + 40}
                  fontSize="34"
                  fontWeight="700"
                  fill={pref ? "#431407" : on ? "#713f12" : "rgba(0,0,0,0.35)"}
                  pointerEvents="none"
                >
                  {name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="tile-row">
        <span>
          {tiles.length === 0
            ? "No tiles chosen yet."
            : `${tiles.length} chosen: ${tiles.join(", ")}`}
          {preferred ? `. Preferred: ${preferred}` : ""}
        </span>
        {tiles.length > 0 && (
          <button
            type="button"
            className="secondary"
            onClick={() => {
              onTiles(() => []);
              onPreferred(() => "");
            }}
          >
            Clear tiles
          </button>
        )}
      </div>
    </div>
  );
}
