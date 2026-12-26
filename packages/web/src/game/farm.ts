import { Blocks, random, terrain, leaves, flower, type Tick } from "./blocks.js";

const cream = "#fff4cf",
  dark = "#512b30",
  red = "#e84435";

function tree(b: Blocks, x: number, z: number, size: number, apples = false) {
  const leaf = apples ? ["#41973c", "#70bb28", "#96d637"] : ["#268e51", "#43ac54", "#83cd40"];
  b.box(x, 0.75 * size, z, 0.39 * size, 1.5 * size, 0.4 * size, "#894827");
  b.box(x - 0.18 * size, 0.88 * size, z, 0.33 * size, 0.96 * size, 0.27 * size, "#a26231", 0.67);
  leaves(b, x, size * 1.72, z, 1.61 * size, leaf[0]);
  leaves(b, x - 0.41 * size, 2 * size, z - 0.12 * size, 1.23 * size, leaf[1]);
  leaves(b, x + 0.46 * size, 2.13 * size, z + 0.07 * size, 1.16 * size, leaf[1]);
  leaves(b, x, 2.66 * size, z, 0.9 * size, leaf[2]);
  if (apples)
    for (const [u, v, w] of [
      [-0.3, 1.69, 0.84],
      [0.48, 2.27, 0.67],
      [1, 1.95, 0.35],
      [0.34, 2.8, 0.47],
      [-0.68, 2.26, 0.48],
    ]) {
      b.box(x + u * size, v * size, z + w * size, 0.27, 0.26, 0.27, "#ff3721");
      b.box(x + u * size, v * size + 0.16, z + w * size, 0.09, 0.09, 0.09, "#52311f");
    }
}

function barn(b: Blocks) {
  // Front gable, red siding, sliding doors and a hayloft.
  const x = -1.82,
    z = -2.31;
  b.box(x, 1.25, z, 3.8, 2.5, 3, red);
  b.box(x, 0.14, z, 3.91, 0.28, 3.08, "#a49275");
  for (let i = -6; i <= 6; i++)
    b.box(x + i * 0.288, 1.36, z + 1.515, 0.242, 2.26, 0.065, i % 2 ? "#fd5034" : "#e54130");
  for (let i = -5; i <= 5; i++)
    b.box(x + 1.911, 1.36, z + i * 0.267, 0.059, 2.25, 0.23, i % 2 ? "#d3332c" : "#ed4132");
  for (const s of [-1, 1]) {
    b.box(x + s * 1.87, 1.38, z + 1.52, 0.18, 2.61, 0.16, cream);
    b.box(x + s * 1.87, 1.38, z - 1.49, 0.18, 2.61, 0.16, cream);
    b.box(x + s * 0.47, 0.97, z + 1.566, 0.91, 1.94, 0.1, "#b3252c");
    b.box(x + s * 0.48, 1, z + 1.645, 0.114, 2.04, 0.08, cream, s * 0.438);
    b.box(x + s * 0.48, 1, z + 1.648, 0.114, 2.04, 0.08, cream, -s * 0.438);
    b.box(x + s * 0.994, 1, z + 1.62, 0.13, 2.07, 0.13, cream);
    b.box(x + s * 0.12, 0.92, z + 1.706, 0.08, 0.21, 0.076, dark);
  }
  b.box(x, 1, z + 1.627, 0.072, 2, 0.09, cream);
  b.box(x, 2.05, z + 1.62, 2.16, 0.17, 0.15, cream);
  b.box(x, 2.48, z + 1.572, 3.88, 0.14, 0.1, cream);
  for (const dz of [-0.71, 0.65]) {
    b.box(x + 1.97, 1.46, z + dz, 0.1, 1, 0.88, cream);
    b.box(x + 2.025, 1.46, z + dz, 0.05, 0.8, 0.71, "#4a6672");
    b.box(x + 2.06, 1.46, z + dz, 0.055, 0.8, 0.06, cream);
    b.box(x + 2.06, 1.46, z + dz, 0.055, 0.06, 0.74, cream);
    b.box(x + 2.06, 0.97, z + dz, 0.19, 0.09, 1, "#f6e5a7");
  }
  for (let i = 0; i < 8; i++) {
    const width = 4.45 - i * 0.52,
      y = 2.61 + i * 0.222;
    if (i < 7) b.box(x, y, z, width - 0.44, 0.23, 3.02, red);
    for (const side of [-1, 1]) {
      const u = x + side * (width / 2 - 0.18);
      b.box(u, y + 0.13, z, 0.38, 0.24, 3.65, i % 2 ? "#394154" : "#434960");
      b.box(u, y + 0.082, z + 1.839, 0.38, 0.23, 0.074, cream);
    }
  }
  b.box(x, 4.35, z, 0.32, 0.2, 3.77, "#35374a");
  b.box(x, 3.04, z + 1.53, 0.9, 0.84, 0.09, cream);
  b.box(x, 3.04, z + 1.589, 0.72, 0.67, 0.069, dark);
  b.box(x, 3.04, z + 1.633, 0.08, 0.68, 0.046, cream);
  b.box(x, 3.04, z + 1.633, 0.72, 0.08, 0.046, cream);
  // Cupola
  b.box(x, 4.5, z - 0.55, 0.76, 0.76, 0.76, cream);
  for (let i = 0; i < 3; i++) b.box(x, 4.41 + i * 0.124, z - 0.55, 0.785, 0.061, 0.785, "#803a31");
  b.box(x, 4.97, z - 0.55, 1, 0.18, 0.96, "#393a51");
  b.box(x, 5.12, z - 0.55, 0.61, 0.15, 0.59, "#313145");
  b.box(x, 5.5, z - 0.55, 0.07, 0.75, 0.07, dark);
  b.box(x + 0.32, 5.73, z - 0.55, 0.63, 0.32, 0.054, "#ff4731");
}

function windmill(b: Blocks, ticks: Tick[]) {
  const x = 2.05,
    z = -3.22;
  for (let i = 0; i < 5; i++) {
    b.box(x, i * 0.67 + 0.335, z, 1.56 - i * 0.15, 0.68, 1.5 - i * 0.15, i % 2 ? "#f4cda1" : "#ffebbc");
  }
  b.box(x, 3.5, z, 1.52, 0.37, 1.45, "#ca4821");
  b.box(x, 3.84, z, 1.1, 0.34, 1.1, "#f45929");
  b.box(x, 4.09, z, 0.56, 0.22, 0.58, "#f47a2e");
  b.box(x, 0.59, z + 0.77, 0.52, 1.18, 0.13, "#794129");
  const wheel = new Blocks();
  for (const s of [-1, 1]) {
    wheel.box(0.12 * s, 1.09 * s, 0, 0.38, 1.25, 0.075, cream);
    wheel.box(-1.09 * s, 0.12 * s, 0, 1.25, 0.38, 0.075, cream);
    wheel.box(-0.08 * s, 0.84 * s, 0.06, 0.086, 1.78, 0.076, "#844027");
    wheel.box(-0.84 * s, -0.08 * s, 0.06, 1.78, 0.086, 0.076, "#844027");
    for (let j = 0; j < 4; j++) {
      wheel.box(0.12 * s, (0.51 + 0.389 * j) * s, 0.061, 0.38, 0.046, 0.056, "#dd9952");
      wheel.box(-(0.51 + 0.389 * j) * s, 0.12 * s, 0.061, 0.046, 0.38, 0.056, "#dd9952");
    }
  }
  wheel.box(0, 0, 0.09, 0.38, 0.38, 0.21, "#803428");
  wheel.box(0, 0, 0.216, 0.215, 0.215, 0.09, "#fda337");
  const rotor = wheel.finish(b.root, x, 3.35, z + 0.81);
  ticks.push((t) => (rotor.rotation.z = 0.56 - t * 0.46));
}

function garden(b: Blocks) {
  for (let row = 0; row < 3; row++) {
    const x = -3.93 + row * 0.82;
    b.box(x, 0.07, 2.46, 0.76, 0.14, 3.21, "#884931");
    b.box(x, 0.15, 2.46, 0.58, 0.11, 3.14, "#af643c");
    for (let k = 0; k < 4; k++) {
      const z = 1.25 + k * 0.78;
      if (row === 0) {
        b.box(x, 0.54, z, 0.083, 0.79, 0.076, "#5a9e1f");
        for (const s of [-1, 1]) b.box(x + s * 0.12, 0.59, z, 0.22, 0.35, 0.27, "#76bc22", s * 0.42);
        b.box(x, 0.85, z, 0.36, 0.32, 0.36, "#4e9320");
        b.box(x + 0.14, 0.76, z + 0.14, 0.23, 0.24, 0.23, red);
        b.box(x - 0.13, 0.99, z, 0.2, 0.19, 0.2, "#ff401d");
      } else if (row === 1) {
        b.box(x, 0.32, z, 0.54, 0.39, 0.58, "#f9730b");
        b.box(x, 0.32, z, 0.36, 0.47, 0.62, "#ff9122");
        b.box(x, 0.6, z, 0.081, 0.15, 0.088, "#5f842b");
      } else {
        leaves(b, x, 0.34, z, 0.51, "#6aad25");
        b.box(x, 0.56, z, 0.37, 0.2, 0.34, "#b5dc3a");
      }
    }
  }
  // Pond with a stony shore, reeds and lily pads.
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++) {
      const x = 1.67 + i * 0.523,
        z = 1.7 + j * 0.51;
      if ((!j || j === 4) && (!i || i === 5)) {
        b.box(x, 0.1, z, 0.46, 0.23, 0.43, "#aaa896");
      } else {
        b.box(x, 0.028, z, 0.528, 0.055, 0.512, (i + j) % 2 ? "#4cdbe6" : "#38cfe8");
        if ((i + 2 * j) % 4 === 0) b.box(x, 0.065, z, 0.28, 0.018, 0.064, "#bbfff7");
      }
    }
  for (const [x, z] of [
    [1.16, 2.38],
    [1.34, 3.36],
    [2.06, 1.34],
    [3.84, 4.12],
    [4.62, 2.42],
    [2.61, 4.03],
  ]) {
    b.box(x, 0.09, z, 0.41, 0.18, 0.32, "#cbc0a4");
    b.box(x + 0.24, 0.081, z + 0.13, 0.26, 0.15, 0.23, "#8e9b8b");
  }
  for (const [x, z] of [
    [2, 2],
    [3.78, 3.14],
    [3.35, 3.62],
  ]) {
    b.box(x, 0.09, z, 0.41, 0.053, 0.41, "#58b72e");
    b.box(x, 0.174, z, 0.203, 0.126, 0.18, "#ff99b2");
  }
}

function chicken(b: Blocks, ticks: Tick[], x: number, z: number) {
  const bird = new Blocks();
  bird.box(0, 0.31, 0, 0.43, 0.39, 0.55, cream);
  bird.box(0, 0.54, 0.2, 0.325, 0.39, 0.31, "#fff8de");
  bird.box(0, 0.55, 0.419, 0.175, 0.106, 0.15, "#ff9f13");
  bird.box(0, 0.78, 0.21, 0.12, 0.14, 0.23, red);
  bird.box(0, 0.4, 0.39, 0.14, 0.135, 0.07, red);
  bird.box(0, 0.599, 0.246, 0.34, 0.081, 0.078, "#221d29");
  bird.box(0, 0.48, -0.29, 0.32, 0.3, 0.181, "#fff5d8");
  for (const s of [-1, 1]) bird.box(0.12 * s, 0.088, 0, 0.076, 0.17, 0.13, "#ed8524");
  const g = bird.finish(b.root, x, 0, z);
  ticks.push((t) => {
    g.rotation.y = Math.sin(t * 0.53 + x) * 1.26;
    g.rotation.x = Math.max(0, Math.sin(t * 3 + z) - 0.63) * 1.23;
    g.position.x = x + 0.25 * Math.sin(t * 0.52 + x);
  });
}

export function farm(ticks: Tick[]) {
  const b = new Blocks(),
    rnd = random(401);
  terrain(b);
  for (let i = 0; i < 11; i++) {
    const x = i < 4 ? -1.79 + i * 0.25 : -0.85 + (i - 4) * 0.76,
      z = i < 4 ? -0.41 + i * 0.42 : 0.88 - (i - 4) * 0.26;
    b.box(x, 0.012, z, 1.22, 0.027, 1.17, i % 2 ? "#ffd887" : "#f8cb77");
    b.box(x + (rnd() - 0.5) * 1.1, 0.036, z + (rnd() - 0.5), 0.25, 0.032, 0.145, "#dba358");
  }
  for (let i = 0; i < 4; i++) b.box(-0.78 + i * 0.3, 0.021, 1.63 + i * 0.74, 1.13, 0.05, 0.8, "#f7cd78");
  barn(b);
  windmill(b, ticks);
  garden(b);
  tree(b, -4.1, -0.6, 1.16, true);
  tree(b, 4.08, -3.59, 1.09);
  tree(b, 0.1, -3.72, 0.85);
  for (const [start, z, n] of [
    [-4.57, 0.41, 4],
    [2.77, -1.59, 3],
    [-4.6, -4.17, 10],
  ]) {
    for (let i = 0; i < n; i++) b.box(start + i * 0.93, 0.475, z, 0.145, 0.95, 0.15, "#fff1c6");
    for (const y of [0.33, 0.71]) b.box(start + (n - 1) * 0.465, y, z, (n - 1) * 0.93, 0.129, 0.108, "#f7d796");
  }
  for (const [x, y, z] of [
    [0.41, 0.37, -1.63],
    [0.51, 0.37, -2.4],
    [0.46, 1.09, -1.97],
  ]) {
    b.box(x, y, z, 1.03, 0.72, 0.71, "#ffbd34");
    for (const s of [-1, 1]) b.box(x + s * 0.286, y, z, 0.077, 0.74, 0.73, "#b76226");
  }
  for (let i = 0; i < 116; i++) {
    const x = rnd() * 9.8 - 4.9,
      z = rnd() * 8.8 - 4.4;
    if (Math.abs(x) < 4.55 && Math.abs(z) < 4.14 && (z > 0 || x < 1 || z > -1.16)) continue;
    if (rnd() < 0.42) flower(b, x, z, ["#fffada", "#ff6842", "#ffcd26", "#fff4de"][i % 4]);
    else b.box(x, 0.07, z, 0.075, 0.14, 0.06, "#69a831", rnd() - 0.5);
  }
  chicken(b, ticks, 0.53, 3.15);
  chicken(b, ticks, 3.94, 0.4);
  return b.finish();
}
