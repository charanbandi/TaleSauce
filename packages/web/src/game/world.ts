import {
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  OrthographicCamera,
  BoxGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  PCFShadowMap,
  PointLight,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import type { AgentRuntime } from "@talesauce/shared";
import { actor } from "./actors.js";
import { bridge, disposeModel, random, type Tick } from "./blocks.js";
import { farm } from "./farm.js";
import { office } from "./office.js";
import { useStore, type Focus } from "../store/store.js";

const elevation = 0.536,
  heading = -0.61,
  separation = 7.38;
const environments = ["farm", "office"] as const;
export type View = { focus: Focus; night: boolean; zoom: number; rotation: number; balance: number };

/** Project the islands and HTML targets through one camera, including on resize.
 * Portrait screens use a vertical arrangement without shrinking the actors to dots. */
export function layout(width: number, height: number, view: View) {
  const stacked = !view.focus && height > width * 0.94;
  const bias = view.focus ? 0 : (view.balance - 50) * 0.0085;
  const largest = 1 + Math.abs(bias);
  const scale =
    Math.min(width / (view.focus || stacked ? 15 * largest : 30.3), height / (stacked ? 27 : 13.62 * largest)) *
    view.zoom;
  return { stacked, scale, bias };
}

export function mountWorld(host: HTMLDivElement, canvas: HTMLCanvasElement, view: View, fallback: () => void) {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 140);
  camera.position.set(0, 1.14 + 65 * Math.sin(elevation), 65 * Math.cos(elevation));
  camera.lookAt(0, 1.14, 0);
  camera.updateMatrixWorld();

  let renderer: WebGLRenderer | undefined;
  try {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, powerPreference: "low-power" });
    if (gl) renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  } catch {
    /* A disabled GPU still gets the same layout and interactive actors. */
  }
  function usePoster() {
    renderer?.dispose();
    renderer = undefined;
    fallback();
  }
  if (!renderer) usePoster();
  else {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
  }
  canvas.addEventListener("webglcontextlost", usePoster);
  const ambient = new HemisphereLight("#fff7ff", "#bea8ce", 1.96);
  const sun = new DirectionalLight("#fff2d9", 2.26);
  sun.position.set(-14, 24, 10);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, bottom: -16, top: 16, near: 0.5, far: 62 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.026;
  sun.shadow.bias = -0.00015;
  scene.add(ambient, sun);
  const bridgeRoot = new Group();
  scene.add(bridgeRoot);
  if (renderer) bridge(bridgeRoot);
  const islands = { farm: new Group(), office: new Group() };
  scene.add(islands.farm, islands.office);
  const lamps = environments.map((env) => {
    const light = new PointLight("#ffac46", 0, 10, 1.65);
    light.position.set(env === "farm" ? -1.62 : 0, 3, env === "farm" ? -0.24 : -1.55);
    islands[env].add(light);
    return light;
  });

  const rng = random(27);
  const fireflies = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial({ color: "#ffef81" }), 32);
  fireflies.frustumCulled = false;
  islands.farm.add(fireflies);
  const swarm = Array.from({ length: fireflies.count }, () => ({
    x: rng() * 10 - 5,
    y: 0.5 + rng() * 2.8,
    z: rng() * 8 - 3,
  }));
  const bug = new Object3D();
  function twinkle(t: number) {
    swarm.forEach(({ x, y, z }, i) => {
      bug.position.set(
        x + Math.cos(t * 0.65 + i) * 0.36,
        y + Math.sin(t * 1.2 + i) * 0.26,
        z + Math.sin(t * 0.55 + i) * 0.52,
      );
      bug.scale.setScalar(0.048 + 0.043 * Math.sin(2 * t + 3 * i));
      bug.updateMatrix();
      fireflies.setMatrixAt(i, bug.matrix);
    });
    fireflies.instanceMatrix.needsUpdate = true;
  }

  const ticks: Tick[] = [];
  if (renderer) islands.farm.add(farm(ticks));
  const officeTicks: Tick[] = [];
  let officeModel: Group | undefined,
    desks = 0;
  const players = new Map<string, ReturnType<typeof actor>>();
  let roster = "";
  let lastAgents: Record<string, AgentRuntime> | undefined;
  function populate(agents: AgentRuntime[]) {
    const signature = JSON.stringify(agents.map(({ config: c }) => [c.id, c.name, c.environment]));
    if (signature === roster) return;
    roster = signature;
    const officeCount = agents.filter((a) => a.config.environment === "office").length;
    const count = Math.max(3, officeCount);
    if (renderer && desks !== count) {
      if (officeModel) disposeModel(officeModel);
      desks = count;
      officeTicks.length = 0;
      officeModel = office(officeTicks, count);
      islands.office.add(officeModel);
    }
    players.forEach((p) => disposeModel(p.rig));
    players.clear();
    const slot = { farm: 0, office: 0 };
    for (const a of agents) {
      const { id, environment: env } = a.config;
      players.set(
        id,
        actor(a, slot[env]++, islands[env], env === "farm" ? agents.length - officeCount : officeCount),
      );
    }
  }
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const projected = new Vector3();
  let width = 1,
    height = 1,
    time = 0,
    last = 0,
    frame = 0,
    dirty = true;
  let previousFocus: Focus | undefined;
  let angle = heading,
    zoom = view.zoom,
    fade = -1;
  const resize = new ResizeObserver(([entry]) => {
    width = Math.max(1, entry.contentRect.width);
    height = Math.max(1, entry.contentRect.height);
    renderer?.setSize(width, height, false);
    dirty = true;
  });
  resize.observe(host);
  // Real providers may send reporting and idle within one animation frame.
  // Hold just the pose briefly without delaying the next real command.
  const reportingUntil = new Map<string, number>();
  const unsubscribe = useStore.subscribe((s, prev) => {
    if (s.agents !== prev.agents)
      for (const [id, a] of Object.entries(s.agents)) {
        if (a.state === "reporting") reportingUntil.set(id, time + 2);
        else if (a.state !== "idle") reportingUntil.delete(id);
      }
    if (s.agents !== prev.agents || s.selectedId !== prev.selectedId) dirty = true;
  });
  function draw(now: number) {
    frame = requestAnimationFrame(draw);
    const reduced = motion.matches;
    if (!dirty && (reduced || now - last < 32)) return;
    const dt = !last || reduced ? 0 : Math.min((now - last) * 0.001, 0.067);
    dirty = false;
    last = now;
    time = reduced ? 0 : time + dt;
    const { agents, selectedId } = useStore.getState();
    if (agents !== lastAgents) {
      populate(Object.values(agents));
      lastAgents = agents;
    }
    const blend = dt ? 1 - Math.exp(-dt * 10) : 1;
    zoom = MathUtils.lerp(zoom, view.zoom, blend);
    angle = MathUtils.lerp(angle, heading + (renderer ? view.rotation : 0), blend);
    const { stacked, scale, bias } = layout(width, height, { ...view, zoom });
    Object.assign(camera, {
      left: -width / 2 / scale,
      right: width / 2 / scale,
      top: height / 2 / scale,
      bottom: -height / 2 / scale,
    });
    camera.updateProjectionMatrix();
    bridgeRoot.visible = !view.focus && !stacked;
    bridgeRoot.position.x = separation * bias;
    if (fade !== Number(view.night)) {
      fade = Number(view.night);
      ambient.color.set(fade ? "#93aeff" : "#fff7ff");
      ambient.groundColor.set(fade ? "#856fcb" : "#bea8ce");
      ambient.intensity = fade ? 1.38 : 1.96;
      sun.color.set(fade ? "#a2c9ff" : "#fff2d9");
      sun.intensity = fade ? 1.39 : 2.26;
      lamps.forEach((l) => (l.intensity = fade ? 18 : 0));
    }
    const factor = stacked ? 6.72 : separation;
    for (const env of environments) {
      const sign = env === "farm" ? -1 : 1;
      const island = islands[env];
      island.visible = !view.focus || view.focus === env;
      const size = 1 - sign * bias;
      const spacing = view.focus ? 0 : (sign + bias) * factor;
      const x = stacked ? 0 : spacing,
        y = stacked ? -spacing / Math.cos(elevation) : 0;
      // Enter the new camera framing with a short easing motion.
      if (previousFocus !== view.focus || !dt) {
        island.scale.setScalar(dt ? 0.88 * size : size);
      }
      island.scale.setScalar(renderer ? MathUtils.lerp(island.scale.x, size, blend) : size);
      island.rotation.y = angle;
      island.position.set(x, y + (1 - size) * 1.14, 0);
      if (!renderer) {
        const image = host.querySelector<HTMLElement>('[data-poster="' + env + '"]');
        if (image) {
          image.hidden = !island.visible;
          image.style.width = 15 * scale * size + "px";
          image.style.transform =
            "translate(-50%, -50%) translate(" + x * scale + "px," + -y * Math.cos(elevation) * scale + "px)";
        }
      }
    }
    previousFocus = view.focus;
    fireflies.visible = view.night;
    if (view.night && renderer) twinkle(time);
    ticks.forEach((tick) => tick(time));
    officeTicks.forEach((tick) => tick(time));
    const labels = host.querySelectorAll<HTMLElement>("[data-actor]");
    for (const label of labels) {
      const id = label.dataset.actor!;
      const player = players.get(id),
        a = agents[id];
      if (!player || !a) continue;
      const env = a.config.environment,
        size = scale * islands[env].scale.x;
      const reporting = !reduced && a.state === "idle" && (reportingUntil.get(id) ?? 0) > time;
      player.update(time, dt, reporting ? { ...a, state: "reporting" } : a, reduced, id === selectedId);
      player.rig.getWorldPosition(projected).project(camera);
      const x = ((projected.x + 1) * width) / 2,
        y = ((1 - projected.y) * height) / 2;
      label.style.transform = "translate(" + x + "px," + y + "px) translate(-50%,-100%)";
      label.style.setProperty("--unit", size + "px");
      label.style.zIndex = String(Math.round(y) + 100);
      label.style.visibility = islands[env].visible ? "visible" : "hidden";
    }
    renderer?.render(scene, camera);
  }
  frame = requestAnimationFrame(draw);
  const refresh = () => {
    dirty = true;
  };
  motion.addEventListener("change", refresh);
  return {
    update(next: View) {
      view = next;
      dirty = true;
    },
    destroy() {
      cancelAnimationFrame(frame);
      resize.disconnect();
      unsubscribe();
      motion.removeEventListener("change", refresh);
      canvas.removeEventListener("webglcontextlost", usePoster);
      disposeModel(islands.farm);
      disposeModel(islands.office);
      disposeModel(bridgeRoot);
      sun.shadow.dispose();
      renderer?.dispose();
    },
  };
}
