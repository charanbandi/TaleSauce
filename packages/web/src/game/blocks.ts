import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Color,
  MeshLambertMaterial,
  Object3D,
  MeshBasicMaterial,
} from "three";

export type Tick = (seconds: number) => void;

// A model has one instanced draw per rigid part. Thousands of individual bricks
// can share a geometry and material without thousands of draw calls.
export class Blocks {
  readonly root = new Group();
  private bricks: { matrix: Matrix4; color: Color; glow: boolean }[] = [];
  private readonly brush = new Object3D();

  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string, roll = 0, glow = false) {
    this.brush.position.set(x, y, z);
    this.brush.scale.set(w, h, d);
    this.brush.rotation.set(0, 0, roll);
    this.brush.updateMatrix();
    this.bricks.push({ matrix: this.brush.matrix.clone(), color: new Color(color), glow });
  }

  // Finish once per static assembly or moving joint.
  finish(parent?: Group, x = 0, y = 0, z = 0) {
    for (const glow of [false, true]) {
      const batch = this.bricks.filter((b) => b.glow === glow);
      if (!batch.length) continue;
      const material = glow ? new MeshBasicMaterial() : new MeshLambertMaterial();
      const mesh = new InstancedMesh(new BoxGeometry(), material, batch.length);
      batch.forEach((brick, i) => {
        mesh.setMatrixAt(i, brick.matrix);
        mesh.setColorAt(i, brick.color);
      });
      mesh.castShadow = mesh.receiveShadow = !glow;
      this.root.add(mesh);
    }
    this.bricks = [];
    this.root.position.set(x, y, z);
    parent?.add(this.root);
    return this.root;
  }
}

export function disposeModel(group: Group) {
  group.traverse((obj) => {
    if (obj instanceof InstancedMesh) {
      obj.geometry.dispose();
      obj.material.dispose();
      obj.dispose();
    }
  });
  group.removeFromParent();
}

/** Stable landscaping on every client. */
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}

export function terrain(b: Blocks, office = false) {
  const rand = random(office ? 252 : 84);
  const soils = ["#be774a", "#bf7042", "#ce8450", "#b97047", "#d38b56", "#ae6641"];
  const rocks = ["#96634f", "#80534b", "#915d4b", "#9e684e", "#a16950"];
  const greens = ["#9ad648", "#9dce3d", "#aadd49", "#85bf34", "#99cc42", "#a1d946"];
  const pick = (list: string[]) => list[Math.floor(rand() * list.length)];
  b.box(0, -0.95, 0, 9.92, 1.26, 8.92, soils[0]);
  // Irregular, tapering strata under a level turf cap.
  for (let i = 0; i < 20; ++i)
    for (let j = 0; j < 18; ++j) {
      const x = i * 0.5 - 4.75,
        z = j * 0.5 - 4.25;
      const edge = Math.min(i, j, 19 - i, 17 - j);
      const depth = 0.46 * Math.floor(rand() * 2.7 + Math.min(edge, 3) * 0.81) + 1.25;
      const grass = 0.32 + 0.12 * Math.floor(rand() * 3);
      if (edge <= 2) {
        b.box(x, -depth / 2 - 0.18, z, 0.5, depth - 0.36, 0.5, pick(rocks));
        if (!edge) {
          b.box(x, -0.79, z, 0.506, 1.06, 0.506, pick(soils));
          if (rand() < 0.36)
            b.box(x, -0.79 - rand() * 0.23, z, 0.519, 0.12 + rand() * 0.15, 0.519, pick(soils));
        }
      }
      if (!edge || !office) b.box(x, -grass / 2, z, 0.5, grass, 0.5, pick(greens));
      if (!edge && rand() < 0.31) {
        const len = 2 + Math.floor(rand() * 6);
        for (let k = 0; k < len; k++)
          b.box(
            x + (i === 0 ? -0.26 : i === 19 ? 0.26 : 0),
            -0.25 - k * 0.22,
            z + (j === 0 ? -0.26 : j === 17 ? 0.26 : 0),
            0.22 + rand() * 0.1,
            0.26,
            0.24,
            k % 2 ? "#5aad49" : "#439745",
          );
        if (len > 4)
          b.box(
            x + (i === 0 ? -0.3 : i === 19 ? 0.3 : 0.164),
            -0.66,
            z + (j === 0 ? -0.3 : j === 17 ? 0.3 : 0.175),
            0.241,
            0.72,
            0.231,
            "#72bb2a",
          );
      }
    }
  b.box(0, -1.96, 0, 7.06, 1.17, 6.03, rocks[1]);
}

export function leaves(b: Blocks, x: number, y: number, z: number, size: number, color: string) {
  b.box(x, y, z, size, 0.76 * size, size, color);
  b.box(x - size * 0.12, y + 0.42 * size, z, size * 0.65, 0.32 * size, 0.8 * size, color);
}

export function flower(b: Blocks, x: number, z: number, color: string, y = 0) {
  b.box(x, y + 0.13, z, 0.046, 0.26, 0.048, "#498837");
  b.box(x + 0.055, y + 0.12, z, 0.1, 0.07, 0.07, "#64b735");
  b.box(x, y + 0.295, z, 0.17, 0.11, 0.17, color);
  b.box(x, y + 0.36, z, 0.074, 0.05, 0.074, "#ffad3b");
}

export function bridge(parent: Group) {
  const b = new Blocks();
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.34,
      sag = (49 - i * i) * 0.005;
    b.box(x, -sag - 0.08, 0, 0.315, 0.15, 1.28, i % 3 ? "#d59455" : "#edb06a");
    for (const z of [-0.55, 0.55]) {
      if (i % 3 === 0) {
        b.box(x, 0.31 - sag, z, 0.129, 0.94, 0.129, "#84422c");
        b.box(x, 0.68 - sag, z, 0.152, 0.08, 0.15, "#ffc17a");
      }
      b.box(x, 0.59 - sag, z, 0.36, 0.067, 0.067, "#7e4231", i * 0.031);
      b.box(x, -0.155 - sag, z, 0.37, 0.09, 0.12, "#734130", i * 0.031);
    }
  }
  return b.finish(parent);
}
