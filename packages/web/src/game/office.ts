import { Blocks, terrain, random, flower, type Tick } from "./blocks.js";

const wood = "#bb6937",
  maple = "#f2ae65",
  trim = "#ffe0a2",
  ink = "#22293b",
  jade = "#369577";

function plant(b: Blocks, x: number, z: number, s: number, y = 0) {
  b.box(x, y + 0.29 * s, z, 0.61 * s, 0.58 * s, 0.61 * s, "#fc9757");
  b.box(x, y + 0.54 * s, z, 0.71 * s, 0.16 * s, 0.71 * s, "#ffb767");
  b.box(x, y + 0.62 * s, z, 0.53 * s, 0.03, 0.53 * s, "#704433");
  for (const [u, v, w, r] of [
    [-0.28, 1, 0.09, 0.73],
    [0.23, 1.13, -0.15, -0.55],
    [0, 1.32, 0, 0.18],
    [0.17, 0.89, 0.23, -0.9],
  ]) {
    b.box(x + u * s, y + v * s, z + w * s, 0.26 * s, 0.88 * s, 0.28 * s, v > 1 ? "#32ad59" : "#5bd453", r);
  }
}

function walls(b: Blocks) {
  // Walls are open toward the camera. Beams, baseboards and divided picture windows.
  for (let i = 0; i < 22; i++) {
    b.box(0, 0.089, -4.01 + 0.38 * i, 9.42, 0.17, 0.378, ["#f6bb77", "#ffc784", "#f8bb75", "#ffcc8b"][i % 4]);
  }
  for (const s of [-1, 1]) {
    b.box(s * 4.72, 0.086, 0, 0.11, 0.19, 8.4, wood);
    b.box(0, 0.083, s * 4.19, 9.56, 0.19, 0.12, wood);
  }
  b.box(-4.55, 2.26, 0, 0.28, 4.24, 8.45, "#fbe3af");
  b.box(-0.03, 2.26, -4.03, 9.33, 4.24, 0.28, "#ffeac1");
  for (const y of [0.32, 4.38]) {
    b.box(-4.54, y, 0, 0.42, 0.26, 8.56, wood);
    b.box(-0.025, y, -4.03, 9.5, 0.26, 0.42, wood);
  }
  for (const [x, z] of [
    [-4.56, 4.08],
    [-4.55, -4.04],
    [4.49, -4.04],
  ]) {
    b.box(x, 2.31, z, 0.37, 4.41, 0.37, wood);
    b.box(x, 4.57, z, 0.412, 0.13, 0.42, maple);
  }
  // Skylines in both windows
  const rnd = random(62);
  for (let n = 0; n < 2; n++) {
    const pane = new Blocks();
    pane.box(0, 2.66, 0, 4.68, 2.75, 0.17, wood);
    pane.box(0, 2.66, 0.096, 4.43, 2.52, 0.09, "#87d6fe");
    pane.box(-1, 3.24, 0.15, 1.55, 0.23, 0.034, "#fff5d8");
    pane.box(-0.8, 3.42, 0.15, 0.66, 0.17, 0.034, "#fff5d8");
    for (let i = 0; i < 12; i++) {
      const h = 0.34 + rnd() * 0.79;
      pane.box(-2.02 + i * 0.368, 1.4 + h / 2, 0.156, 0.365, h, 0.05, i % 2 ? "#56a5ca" : "#6cb9df");
      for (let j = 0; j < 3; j++)
        if (h > 0.5 + j * 0.16) pane.box(-2.02 + i * 0.368, 1.7 + j * 0.16, 0.193, 0.184, 0.065, 0.018, trim);
    }
    for (const x of [-1.09, 0, 1.09]) pane.box(x, 2.69, 0.22, 0.093, 2.59, 0.121, "#fff2d6");
    pane.box(0, 3.09, 0.21, 4.48, 0.092, 0.14, "#ffedcf");
    pane.box(0, 1.32, 0.14, 4.91, 0.159, 0.58, maple);
    const g = pane.finish(b.root, n ? -4.37 : -1.59, 0, n ? -0.99 : -3.824);
    if (n) g.rotation.y = Math.PI / 2;
  }

  for (const x of [-3.54, -0.24, 3.18]) {
    b.box(x, 4.2, -3.45, 0.14, 0.11, 0.98, ink);
    b.box(x, 3.96, -3.06, 0.059, 0.57, 0.059, ink);
    b.box(x, 3.71, -3.06, 0.38, 0.185, 0.38, "#ffaf21");
    b.box(x, 3.57, -3.06, 0.71, 0.16, 0.71, "#ffb51f");
    b.box(x, 3.445, -3.06, 0.53, 0.11, 0.53, "#ffeb98", 0, true);
  }
  // Shelves with books, binders and a pot
  for (const x of [2.16, 4.1]) b.box(x, 1.59, -3.54, 0.138, 2.83, 0.72, wood);
  for (let r = 0; r <= 3; r++) b.box(3.15, 0.31 + r * 0.87, -3.54, 2.08, 0.14, 0.74, maple);
  const books = ["#ed4932", "#2a818b", "#ffcd40", "#ef773b", "#5363ad", "#ffe2bc"];
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < (r === 2 ? 5 : 8); i++) {
      const h = 0.47 + rnd() * 0.25;
      const x = 2.37 + i * 0.212;
      b.box(x, 0.39 + r * 0.87 + h / 2, -3.51, 0.186, h, 0.57, books[Math.floor(rnd() * 6)]);
      b.box(x, 0.49 + r * 0.87, -3.225, 0.16, 0.05, 0.022, "#fff1dd");
    }
  plant(b, 3.6, -3.51, 0.71, 3);
  // Clock face
  b.box(1.49, 3.44, -3.78, 0.91, 0.91, 0.17, "#9a4a2e");
  b.box(1.49, 3.44, -3.68, 0.75, 0.75, 0.081, "#fff6da");
  b.box(1.49, 3.56, -3.62, 0.045, 0.271, 0.05, ink);
  b.box(1.6, 3.4, -3.62, 0.258, 0.047, 0.05, ink, -0.36);
  // A pixel tomato print
  b.box(-4.35, 2.79, 2.55, 0.126, 1.92, 1.79, "#9e5933");
  b.box(-4.27, 2.79, 2.55, 0.073, 1.67, 1.55, "#fffadc");
  const logo = ["...g.g..", "..gggg..", ".rrrgrr.", "rrwrrrrr", "rrrrrrrr", "rrrrrrrr", ".rrrrrr.", "..rrrr.."];
  logo.forEach((line, j) =>
    [...line].forEach((p, i) => {
      if (p !== ".")
        b.box(
          -4.217,
          3.36 - j * 0.154,
          3.09 - i * 0.154,
          0.056,
          0.155,
          0.155,
          p === "g" ? jade : p === "r" ? "#ff4436" : "#ffb787",
        );
    }),
  );
}

export const desks = [
  [-2.53, -1.38],
  [0.59, -1.38],
  [3.27, -1.38],
  [0.42, 1.36],
  [3.21, 1.36],
  [-2.48, 1.36],
];
function desk(b: Blocks, x: number, z: number) {
  for (const i of [-1, 1])
    for (const k of [-1, 1]) b.box(x + i * 0.92, 0.65, z + k * 0.44, 0.12, 0.92, 0.12, "#7c4732");
  b.box(x, 1.08, z, 2.24, 0.14, 1.22, wood);
  b.box(x, 1.164, z, 2.26, 0.126, 1.24, "#ffcf8d");
  b.box(x, 1.32, z - 0.27, 0.15, 0.21, 0.17, ink);
  b.box(x, 1.89, z - 0.27, 1.31, 0.96, 0.12, "#28273c");
  b.box(x, 1.89, z - 0.2, 1.168, 0.826, 0.042, "#17273d");
  for (let i = 0; i < 6; i++) {
    const w = [0.34, 0.73, 0.55, 0.37, 0.59, 0.6][i];
    b.box(
      x - 0.47 + w / 2 + (i % 3) * 0.105,
      2.17 - i * 0.103,
      z - 0.17,
      w,
      0.045,
      0.025,
      ["#4dddf2", "#ff937d", "#baf87f"][i % 3],
      0,
      true,
    );
  }
  b.box(x, 1.245, z + 0.34, 0.88, 0.075, 0.291, "#464458");
  for (let i = 0; i < 3; i++) b.box(x, 1.286, z + 0.24 + i * 0.09, 0.78, 0.013, 0.031, "#bec4df");
  b.box(x + 0.71, 1.255, z + 0.325, 0.145, 0.087, 0.214, "#fff2db");
  b.box(x - 0.858, 1.37, z + 0.12, 0.23, 0.288, 0.22, "#ffebbd");
  b.box(x - 0.85, 1.516, z + 0.12, 0.178, 0.014, 0.173, "#794935");
  b.box(x - 0.992, 1.36, z + 0.12, 0.115, 0.143, 0.088, "#ffebbd");
}

function lounge(b: Blocks) {
  // Woven rug, soft couch, coffee table and tiny cactus
  b.box(-2.1, 0.197, 2.316, 3.88, 0.042, 3.128, "#327c8a");
  b.box(-2.1, 0.222, 2.316, 3.52, 0.036, 2.818, "#65c1bc");
  for (let i = 0; i < 8; i++) b.box(-0.532, 0.241, 1.23 + i * 0.31, 0.21, 0.015, 0.112, "#ffda8f");
  for (const z of [1.37, 3.47]) b.box(-3.39, 0.72, z, 1.2, 0.94, 0.3, "#b55128");
  b.box(-3.37, 0.62, 2.42, 1.14, 0.78, 1.98, "#e66f2d");
  b.box(-3.91, 1.13, 2.42, 0.42, 1.37, 2.29, "#ee8434");
  for (const z of [1.94, 2.91]) {
    b.box(-3.28, 1.02, z, 0.96, 0.245, 0.934, "#ffb441");
    b.box(-3.608, 1.49, z, 0.218, 0.564, 0.62, z < 2 ? "#fff0c5" : "#eb5826", -0.23);
  }
  b.box(-1.71, 0.55, 2.45, 0.67, 0.59, 1.49, wood);
  b.box(-1.71, 0.895, 2.45, 0.99, 0.133, 1.77, trim);
  plant(b, -1.8, 1.99, 0.44, 0.96);
  b.box(-1.66, 1.012, 2.72, 0.499, 0.093, 0.648, "#ed5640");
  b.box(-1.695, 1.103, 2.677, 0.463, 0.098, 0.62, "#5264af", 0.05);
}

export function office(ticks: Tick[], count: number) {
  const b = new Blocks();
  terrain(b, true);
  walls(b);
  if (count < 6) lounge(b);
  for (const [x, z] of desks.slice(0, Math.max(3, count))) desk(b, x, z);
  plant(b, -3.99, -2.86, 1.29, 0.18);
  plant(b, -4, 3.615, 0.668, 0.18);
  plant(b, 4.12, 3.68, 0.73, 0.18);
  if (count < 4) {
    plant(b, 4.02, 0.36, 0.837, 0.18);
    b.box(1.665, 0.212, 2.6, 3.16, 0.053, 1.944, "#53848f");
    for (const z of [1.87, 3.32]) b.box(1.67, 0.246, z, 3.14, 0.03, 0.085, "#9acea1");
    for (let i = 0; i < 4; i++) b.box(0.68 + i * 0.667, 0.247, 2.59, 0.31, 0.025, 0.32, "#8dccc0");
  }
  for (const x of [-4.83, 4.86])
    for (let i = 0; i < 8; i++) flower(b, x, i * 0.792 - 2.64, i % 2 ? "#ffdd38" : "#ff7849");
  // A tiny screen cursor on the center display.
  const cursor = new Blocks();
  cursor.box(0, 0, 0, 0.039, 0.087, 0.032, "#fbf49d", 0, true);
  const caret = cursor.finish(b.root, 0.927, 1.653, -1.54);
  ticks.push((t) => (caret.visible = Math.sin(t * 5) > -0.1));
  return b.finish();
}
