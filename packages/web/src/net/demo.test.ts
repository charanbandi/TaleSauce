import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useStore } from "../store/store.js";
import { startDemo } from "./demo.js";

let demo: ReturnType<typeof startDemo>;
const state = useStore.getState;
beforeEach(() => {
  vi.useFakeTimers();
  demo = startDemo();
});
afterEach(() => {
  demo.stop();
  state().select(null);
  vi.useRealTimers();
});

it.each([
  ["question", "Willow", "awaiting-user"],
  ["approval", "Kai", "awaiting-permission"],
])("opens the %s example from the landing page", (example, name, expected) => {
  demo.stop();
  demo = startDemo(example);
  vi.runAllTimers();
  const agent = state().agents[state().selectedId!];
  expect(agent.config.name).toBe(name);
  expect(agent.state).toBe(expected);
});

it("ignores any other example value", () => {
  demo.stop();
  demo = startDemo("not-a-task");
  vi.runAllTimers();
  expect(state().selectedId).toBeNull();
  expect(Object.values(state().agents).every((agent) => agent.state === "idle")).toBe(true);
});

it("completes the farm question loop without a network or model", async () => {
  const fetch = vi.spyOn(globalThis, "fetch");
  const id = Object.values(state().agents).find((a) => a.config.name === "Willow")!.config.id;
  await demo.actions.send(id, "Plan a garden", false);
  await expect(demo.actions.send(id, "again", false)).rejects.toThrow();
  vi.runAllTimers();
  expect(state().agents[id].state).toBe("awaiting-user");
  await demo.actions.send(id, "Tomatoes", true);
  vi.runAllTimers();
  expect(state().agents[id].state).toBe("idle");
  expect(state().messages[id].at(-1)?.content).toContain("Tomatoes");
  expect(fetch).not.toHaveBeenCalled();
  fetch.mockRestore();
});

it.each([true, false])("resolves the sample approval once (allow=%s)", async (allow) => {
  const id = Object.values(state().agents).find((a) => a.config.name === "Kai")!.config.id;
  await demo.actions.send(id, "Run the tests", false);
  vi.runAllTimers();
  const request = state().permissions[id][0];
  await demo.actions.decide(id, request.requestId, allow);
  vi.runAllTimers();
  expect(state().permissions[id]).toHaveLength(0);
  expect(state().messages[id].at(-1)?.content).toContain(allow ? "passed" : "skipped");
});

it("does not resurrect chats or deleted agents after demo reset", async () => {
  const id = Object.keys(state().agents)[0];
  state().select(id);
  await demo.actions.send(id, "count", false);
  await demo.actions.remove();
  vi.runAllTimers();
  expect(state().selectedId).toBeNull();
  expect(state().agents[id]).toBeUndefined();
  expect(state().messages[id]).toBeUndefined();
});
