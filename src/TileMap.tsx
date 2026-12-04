import { TILE, sortTiles, tileName } from "./tiles";
import { FIELD_LEFT, FIELD_TOP, IMAGE_H, IMAGE_W } from "./paths";

/** The field with 36 tappable tiles. A tapped tile turns yellow, tapped again it clears. */
export function TileMap({
  tiles,
  onChange,
}: {
  tiles: string[];
  onChange: (update: (current: string[]) => string[]) => void;
}) {
  // Works from the latest list, so two quick taps never lose one.
  const toggle = (name: string) =>
    onChange((current) =>
      current.includes(name)
        ? current.filter((t) => t !== name)
        : sortTiles([...current, name]),
    );

  return (
    <div className="tilemap">
      <small>
        Tap each tile the team shoots from. Tap again to clear. Columns A to F
        go left to right, rows 1 to 6 go top to bottom.
      </small>
      <div className="board shoot">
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
            const on = tiles.includes(name);
            return (
              <g
                key={name}
                role="button"
                aria-label={`Tile ${name}`}
                aria-pressed={on}
                onClick={() => toggle(name)}
                style={{ cursor: "pointer" }}
              >
                <rect
                  x={FIELD_LEFT + c * TILE}
                  y={FIELD_TOP + r * TILE}
                  width={TILE}
                  height={TILE}
                  fill={on ? "rgba(250, 204, 21, 0.6)" : "rgba(255,255,255,0.01)"}
                  stroke={on ? "#ca8a04" : "none"}
                  strokeWidth={on ? 6 : 0}
                />
                <text
                  x={FIELD_LEFT + c * TILE + 10}
                  y={FIELD_TOP + r * TILE + 40}
                  fontSize="34"
                  fontWeight="700"
                  fill={on ? "#713f12" : "rgba(0,0,0,0.35)"}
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
        </span>
        {tiles.length > 0 && (
          <button type="button" className="secondary" onClick={() => onChange(() => [])}>
            Clear tiles
          </button>
        )}
      </div>
    </div>
  );
}
