import { Group, MathUtils } from "three";
import type { AgentRuntime, Environment } from "@talesauce/shared";
import { appearanceFor } from "./appearance.js";
import { Blocks } from "./blocks.js";
import { nextSpriteIntent } from "./stateMachine.js";
import { desks } from "./office.js";

function doll({ name, id }: AgentRuntime["config"]) {
  const { hair, skin, shirt, style, hat } = appearanceFor(name, id);
  const torso = new Blocks(),
    face = new Blocks(),
    eyes = new Blocks();
  const dark = "#261931";
  torso.box(0, 0.74, 0, 0.665, 0.7, 0.47, shirt);
  torso.box(0, 0.46, 0, 0.675, 0.19, 0.475, "#3f435c");
  torso.box(0, 1.05, 0, 0.43, 0.12, 0.49, "#ffefd4");
  if (style === "straw") {
    torso.box(0, 0.74, 0.246, 0.451, 0.5, 0.065, "#4175a3");
    for (const s of [-1, 1]) torso.box(s * 0.178, 0.957, 0.265, 0.08, 0.25, 0.051, "#4175a3");
  }
  face.box(0, 0.49, 0, 1.064, 0.94, 0.893, skin);
  face.box(0, 0.896, -0.028, 1.158, 0.41, 1.092, hair);
  face.box(0, 0.51, -0.416, 1.14, 0.81, 0.38, hair);
  face.box(-0.32, 0.733, 0.484, 0.371, 0.213, 0.116, hair);
  face.box(0.11, 0.79, 0.473, 0.41, 0.165, 0.161, hair);
  face.box(0, 0.178, 0.459, 0.144, 0.051, 0.045, "#963d30");
  for (const s of [-1, 1]) {
    eyes.box(s * 0.228, 0, 0, 0.113, 0.2, 0.075, dark);
    eyes.box(s * 0.205, 0.06, 0.041, 0.04, 0.055, 0.014, "#fffced");
    face.box(s * 0.377, 0.241, 0.454, 0.16, 0.081, 0.025, "#f07f69");
    face.box(s * 0.53, 0.57, 0.026, 0.129, 0.484, 0.814, hair);
    face.box(s * 0.56, 0.322, 0.212, 0.13, 0.229, 0.249, skin);
    if (style === "bun") {
      face.box(s * 0.23, 0.219, 0.499, 0.419, 0.054, 0.049, dark);
      face.box(s * 0.23, 0.554, 0.499, 0.419, 0.054, 0.049, dark);
      for (const d of [-1, 1]) face.box(s * 0.23 + d * 0.192, 0.39, 0.5, 0.047, 0.322, 0.049, dark);
    }
    if (style === "straw") face.box(s * 0.51, 0.079, -0.08, 0.22, 0.774, 0.5, hair);
  }
  if (style === "bun") {
    face.box(0, 0.379, 0.496, 0.088, 0.044, 0.055, dark);
    face.box(0.265, 1.224, -0.23, 0.63, 0.536, 0.645, hair);
    face.box(0.265, 1.108, -0.23, 0.687, 0.121, 0.67, hat);
  } else if (style === "straw") {
    face.box(0, 0.99, 0, 1.618, 0.168, 1.42, hat);
    face.box(0, 1.155, 0, 1.1, 0.181, 1.042, "#ed6231");
    face.box(0, 1.322, 0, 1.035, 0.211, 0.99, hat);
  } else if (style === "cap") {
    face.box(0, 0.98, 0, 1.247, 0.254, 1.185, hat);
    face.box(0, 1.168, 0, 1.108, 0.162, 1.103, hat);
    face.box(0, 0.91, 0.62, 1.28, 0.12, 0.43, hat);
    face.box(0, 1.084, 0.61, 0.21, 0.19, 0.06, "#fff4d3");
  } else {
    face.box(-0.23, 1.105, 0, 0.62, 0.239, 0.89, hair);
    face.box(0.245, 1.03, 0.08, 0.501, 0.285, 0.993, hair);
    face.box(0.402, 0.75, 0.44, 0.211, 0.32, 0.206, hair);
  }
  const joints = [-1, 1].map((side) => {
    const arm = new Blocks(),
      leg = new Blocks();
    arm.box(0, -0.178, 0, 0.207, 0.362, 0.39, shirt);
    arm.box(0, -0.437, 0, 0.198, 0.22, 0.27, skin);
    leg.box(0, -0.17, 0, 0.231, 0.364, 0.26, "#333452");
    leg.box(0, -0.347, 0.045, 0.29, 0.155, 0.365, "#5e372d");
    return {
      side,
      hand: arm.finish(torso.root, side * 0.439, 1, 0),
      foot: leg.finish(torso.root, side * 0.186, 0.433, 0),
    };
  });
  const blink = eyes.finish(face.root, 0, 0.38, 0.47);
  const head = face.finish(torso.root, 0, 1.04, 0);
  return { body: torso.finish(), head, blink, joints };
}

type Spot = [number, number];
const home: Record<Environment, Spot[]> = {
  farm: [
    [-0.98, 1.88],
    [2.55, -0.39],
    [0.13, 3.4],
    [0.59, 0.01],
    [4.18, -1.22],
    [-2.26, 0.1],
  ],
  office: [
    [-1.25, 0.48],
    [2.38, 1.91],
    [3.65, 0.24],
    [0.14, 2.45],
    [-2.87, 0.16],
    [-2.76, 2.65],
  ],
};
const crops: Spot[] = [
  [-1.74, 2.87],
  [-1.8, 1.27],
  [-3.7, 0.55],
  [-1.2, 0.29],
  [0.51, -0.16],
  [1.46, -0.95],
];

function destination(agent: AgentRuntime, slot: number, count: number): Spot {
  const env = agent.config.environment;
  const move = nextSpriteIntent(agent.state).move;
  if (move === "workstation") {
    if (env === "farm") return crops[slot];
    const [x, z] = desks[slot];
    return [x, z + 1.05];
  }
  if (move === "front")
    return env === "office" ? [2.91 - slot * 0.795, 3.05] : [1.03 - slot * 0.434, 1.93 + slot * 0.32];
  if (env === "office" && count >= 4) {
    const [x, z] = desks[slot];
    return [x + (slot % 2 ? 0.44 : -0.44), z + 1.58];
  }
  return home[env][slot];
}

export function actor(agent: AgentRuntime, slot: number, parent: Group, count: number) {
  const { body, head, blink, joints } = doll(agent.config);
  const rig = new Group();
  rig.add(body);
  const env = agent.config.environment;
  const [x, z] = destination(agent, slot, count);
  rig.position.set(x, env === "farm" ? 0.046 : 0.25, z);
  parent.add(rig);
  const phase = slot * 2.4 + (env === "farm" ? 1.43 : 0);

  function update(t: number, dt: number, rt: AgentRuntime, reduce: boolean, selected: boolean) {
    const { move, bubble } = nextSpriteIntent(rt.state);
    let [tx, tz] = destination(rt, slot, count);
    // Short, staggered walks along the paths between workstations.
    if (rt.state === "idle" && !selected && !reduce && count <= 3) {
      const patrol = (t + phase * 2.5) % 18;
      if (patrol > 9 && patrol < 13) {
        tx += slot === 0 ? 0.86 : -0.81;
        tz += env === "farm" ? 0.37 : -0.25;
      }
    }
    const p = rig.position;
    const dx = tx - p.x,
      dz = tz - p.z,
      dist = Math.hypot(dx, dz);
    const walking = dist > 0.018 && !reduce;
    const speed = walking ? Math.min(1, (dt * 3.5) / dist) : 1;
    p.x += dx * speed;
    p.z += dz * speed;
    const working = move === "workstation";
    const wave =
      !walking &&
      (bubble === "question" || bubble === "permission" || bubble === "result" || (selected && !working));
    const turn = walking
      ? Math.atan2(dx, dz)
      : working
        ? env === "office"
          ? 2.93
          : -1.11
        : 0.63 + Math.sin(phase + t * 0.752) * 0.32;
    const arc = turn - body.rotation.y;
    body.rotation.y += Math.atan2(Math.sin(arc), Math.cos(arc)) * (reduce || !dt ? 1 : 1 - Math.exp(-dt * 10));
    head.rotation.x = rt.state === "error" ? 0.31 : working ? 0.13 : 0;
    head.rotation.z = wave ? 0.085 : Math.sin(t * 1.93 + phase) * 0.038;
    body.position.y = walking ? Math.abs(Math.sin(t * 10)) * 0.09 : 0.019 * Math.sin(t * 2.68 + phase);
    blink.scale.y = !reduce && (t + phase) % 4.8 < 0.119 ? 0.09 : 1;
    body.scale.setScalar(MathUtils.lerp(body.scale.x, selected ? 1.1 : 1, reduce ? 1 : 0.16));
    for (const { hand, foot, side } of joints) {
      foot.rotation.x = walking ? side * Math.sin(t * 10) * 0.64 : 0;
      hand.rotation.x = walking ? -foot.rotation.x : working ? -1.28 + side * Math.sin(t * 11) * 0.32 : -0.11;
      hand.rotation.z = side === 1 && wave ? 2.45 + Math.sin(t * 8) * 0.37 : side * 0.11;
    }
  }
  return { rig, update };
}
