import { appearanceFor } from "../game/appearance.js";
import type { AgentConfig } from "@talesauce/shared";

// Keep the picture from the HTML shell visible while the 3D chunk is on its way.
// Reusing its resolved URL also avoids embedding it twice in the standalone file.
const cover = document.querySelector<HTMLImageElement>("#welcome .islands")?.src;

export function IslandPreview({ failed = false }: { failed?: boolean }) {
  return (
    <div role="status" className="loading">
      {cover && <img src={cover} alt="" />}
      {failed ? (
        <>
          <p>3D couldn’t start. You can still chat from the crew list.</p>
          <button className="button" onClick={() => location.reload()}>
            Reload
          </button>
        </>
      ) : (
        <p>Opening the islands…</p>
      )}
    </div>
  );
}

// Hand-lettered display type. First number = width, then one bitmask per row.
const glyphs: Record<string, number[]> = {
  A: [6, 30, 51, 51, 63, 51, 51, 51],
  I: [4, 15, 6, 6, 6, 6, 6, 15],
  a: [6, 0, 0, 30, 3, 31, 51, 31],
  d: [6, 3, 3, 31, 51, 51, 51, 31],
  e: [6, 0, 0, 30, 51, 63, 48, 30],
  f: [5, 7, 12, 31, 12, 12, 12, 12],
  g: [6, 0, 0, 31, 51, 51, 51, 31, 3, 30],
  i: [2, 3, 0, 3, 3, 3, 3, 3],
  l: [3, 6, 6, 6, 6, 6, 6, 3],
  n: [6, 0, 0, 62, 51, 51, 51, 51],
  o: [6, 0, 0, 30, 51, 51, 51, 30],
  r: [5, 0, 0, 27, 28, 24, 24, 24],
  s: [5, 0, 0, 15, 24, 14, 3, 30],
  t: [5, 12, 12, 31, 12, 12, 12, 7],
  w: [8, 0, 0, 195, 219, 219, 255, 102],
  y: [6, 0, 0, 51, 51, 51, 51, 31, 3, 30],
};
const title = "A tiny world for AI agents";
let path = "",
  width = 0;
for (const ch of title) {
  if (ch === " ") {
    width += 4;
    continue;
  }
  const [w, ...rows] = glyphs[ch];
  rows.forEach((row, y) => {
    for (const m of row.toString(2).padStart(w, "0").matchAll(/1+/g))
      path += "M" + (width + m.index!) + " " + y + "h" + m[0].length + "v1h-" + m[0].length + "z";
  });
  width += w + 1;
}

export function Headline() {
  return (
    <h1>
      <span className="sr-only">{title}</span>
      <svg className="heading" aria-hidden="true" viewBox={"0 0 " + (width - 1) + " 10"}>
        <path
          d={path}
          fill="var(--letter-shadow)"
          transform="translate(0 .67)"
          stroke="var(--letter-shadow)"
          strokeWidth=".1"
        />
        <path d={path} stroke="currentColor" fill="currentColor" strokeWidth=".09" />
      </svg>
    </h1>
  );
}

export function Portrait({ agent }: { agent: AgentConfig }) {
  const { shirt, skin, hair, hat, bg, style } = appearanceFor(agent.name, agent.id);
  return (
    <svg
      className="portrait"
      aria-hidden="true"
      viewBox="0 0 24 24"
      style={{ background: bg }}
      shapeRendering="crispEdges"
    >
      <path fill={shirt} d="M5 24v-3h2v-2h10v2h2v3z" />
      <path fill={hair} d="M4 19V8h2V5h2V4h8v1h2v2h2v12z" />
      <path fill={skin} d="M6 10h12v4h2v3h-2v2h-2v1H8v-1H6v-2H4v-3h2z" />
      <path fill={hair} d="M5 9h14v4h-2v-2h-4v-1h-2v2H8v-1H7v3H5z" />
      <path fill="#2d2031" d="M8 13h2v3H8zm6 0h2v3h-2zm-3 4h2v1h-2z" />
      <path fill="#ec785d" d="M6 16h2v1H6zm10 0h2v1h-2z" />
      {style === "straw" && (
        <>
          <path fill={hat} d="M1 8h4V5h2V3h10v2h2v3h4v2H1z" />
          <path fill="#eb5225" d="M5 6h14v2H5z" />
          <path fill="#3265b3" d="M8 20h2v2h4v-2h2v4H8z" />
        </>
      )}
      {style === "cap" && (
        <>
          <path fill={hat} d="M4 10V6h2V4h2V3h8v1h2v2h2v2h2v2z" />
          <path fill="#fff7cc" d="M12 5h3v2h-3z" />
        </>
      )}
      {style === "bun" && (
        <>
          <path fill={hair} d="M11 7V3h2V1h5v1h2v5z" />
          <path fill={hat} d="M11 5h9v1h-9z" />
          <path fill="none" stroke="#251e35" d="M6.5 12.5h5v4h-5zm6 0h5v4h-5zm-1 1h1" />
        </>
      )}
      {style === "tousled" && <path fill={hair} d="M4 8V4h2v1h2V2h5v2h5v2h2v5z" />}
    </svg>
  );
}

const clouds = [
  [1, 6, 20],
  [76, 7, 16],
  [91, 32, 19],
  [14, 27, 8],
  [-7, 48, 19],
  [63, 37, 8],
  [4, 75, 14],
  [79, 71, 12],
  [23, 87, 17],
  [90, 87, 25],
];
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      {clouds.map(([x, y, size], i) => (
        <svg
          className="cloud"
          key={i}
          viewBox="0 0 70 21"
          style={{ left: x + "%", top: y + "%", width: size + "%", animationDelay: -i * 5 + "s" }}
        >
          <path fill="currentColor" d="M0 17h6v-3h7v-4h5V7h10V3h4V0h14v3h5v4h2v4h8v3h5v3h4v2H0z" />
          <path fill="var(--cloud-base)" d="M3 17h13v-2h7v-3h7v3h18v-2h6v2h9v2h7v2H3z" />
        </svg>
      ))}
      <svg className="birds" viewBox="0 0 100 50">
        <path
          fill="currentColor"
          d="M1 13h9v3h5v3h3v-3h5v-3h8v3h-6v3h-4v4h-9v-4H8v-3H1zM48 2h7v3h5V2h7v3h-5v4h-9V5h-5zM69 31h6v3h6v-3h6v3h-4v4h-9v-4h-5z"
        />
      </svg>
      {Array.from({ length: 58 }, (_, i) => (
        <i
          className="star"
          key={i}
          style={{
            left: ((i * 17.31 + 3) % 100) + "%",
            top: ((i * i * 7.94 + 2) % 98) + "%",
            animationDelay: -i * 0.34 + "s",
          }}
        />
      ))}
    </div>
  );
}
