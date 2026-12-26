import { expect, it } from "vitest";
import { Box3, Group, Vector3 } from "three";
import { layout } from "./world.js";
import { farm } from "./farm.js";
import { office } from "./office.js";
import { disposeModel, type Tick } from "./blocks.js";

it("fits both islands at phone and desktop sizes", () => {
  const prefs = { focus: null, night: false, balance: 50, rotation: 0, zoom: 1 };
  expect(layout(375, 550, prefs).stacked).toBe(true);
  expect(layout(1366, 598, prefs).stacked).toBe(false);
  expect(layout(375, 550, { ...prefs, focus: "office" }).stacked).toBe(false);
});
it("draws both detailed islands in a bounded number of batches", () => {
  const ticks: Tick[] = [];
  const world = new Group();
  world.add(farm(ticks), office(ticks, 6));
  ticks.forEach((f) => f(1));
  let batches = 0,
    blocks = 0;
  world.traverse((o) => {
    if ("isInstancedMesh" in o && "count" in o) {
      batches++;
      blocks += Number(o.count);
    }
  });
  expect(blocks).toBeGreaterThan(1600);
  expect(batches).toBeLessThan(20);
  const box = new Box3().setFromObject(world);
  const size = box.getSize(new Vector3());
  expect(size.x).toBeLessThan(12);
  expect(size.y).toBeLessThan(11);
  disposeModel(world);
});
