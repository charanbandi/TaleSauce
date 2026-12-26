import Fastify from "fastify";
import { describe, it, expect } from "vitest";
import { Db } from "../db/db.js";
import type { BrainListener } from "../brains/AgentBrain.js";
import { Orchestrator } from "../orchestrator.js";
import { registerAgentRoutes } from "./agents.js";
import { registerSettingsRoutes } from "./settings.js";

async function setup() {
  const db = new Db(":memory:");
  let fire: BrainListener = () => {};
  const orch = new Orchestrator(db, () => ({
    on(fn) {
      fire = fn;
    },
    start() {
      fire({ type: "state", state: "working" });
    },
    send() {
      fire({ type: "state", state: "working" });
    },
    stop() {},
  }));
  const app = Fastify();
  registerAgentRoutes(app, orch, {
    openclaw: true,
    claudecode: true,
    codex: false,
    cursor: false,
    defaultBrain: null,
  });
  registerSettingsRoutes(app, db);
  const agent = { name: "A", environment: "farm", brainKind: "openclaw" };
  const create = await app.inject({ method: "POST", url: "/agents", payload: agent });
  expect(create.statusCode).toBe(200);
  const id = create.json().config.id;
  return { app, orch, db, id, path: "/agents/" + id, agent, fire };
}
describe("agent API", () => {
  it("rejects unknown providers, blank names and malformed tasks", async () => {
    const { app, path, agent } = await setup();
    for (const patch of [
      { brainKind: "codex" },
      { name: "  " },
      { brainKind: "other" },
      { environment: "unknown" },
    ]) {
      const r = await app.inject({ method: "POST", url: "/agents", payload: { ...agent, ...patch } });
      expect(r.statusCode).toBe(400);
    }
    const blank = await app.inject({ method: "POST", url: path + "/task", payload: { task: " " } });
    expect(blank.statusCode).toBe(400);
    const removed = await app.inject({ method: "POST", url: "/agents/missing/task", payload: { task: "x" } });
    expect(removed.statusCode).toBe(404);
  });
  it("checks both provider switches and folder-only edits, then broadcasts the change", async () => {
    const { app, id, path, orch, db } = await setup();
    const edit = (payload: Record<string, string>) => app.inject({ method: "PATCH", url: path, payload });
    expect((await edit({ brainKind: "claudecode" })).statusCode).toBe(400);
    const out: unknown[] = [];
    orch.onEvent((e) => out.push(e));
    expect(
      (await edit({ brainKind: "claudecode", workingDir: process.cwd(), name: "Kai", environment: "office" }))
        .statusCode,
    ).toBe(200);
    expect((await edit({ workingDir: "." })).statusCode).toBe(400);
    expect(db.getAgent(id)?.environment).toBe("office");
    expect(out).toContainEqual({ type: "agent-added", agent: orch.runtimes()[0] });
  });
  it("prevents concurrent turns, reconstructs partial replies and allows a follow-up", async () => {
    const { app, id, path, orch, fire } = await setup();
    const task = () => app.inject({ method: "POST", url: path + "/task", payload: { task: "test" } });
    expect((await task()).statusCode).toBe(200);
    expect((await task()).statusCode).toBe(409);
    fire({ type: "token", text: "partial" });
    expect(orch.snapshot()).toMatchObject({
      streaming: { [id]: "partial" },
      messages: { [id]: [{ content: "test" }] },
    });
    fire({ type: "question", text: "Which?" });
    expect((await task()).statusCode).toBe(409);
    expect(
      (await app.inject({ method: "POST", url: path + "/reply", payload: { text: "one" } })).statusCode,
    ).toBe(200);
    fire({ type: "result", text: "ok" });
    expect(orch.snapshot()).toMatchObject({
      streaming: {},
      messages: { [id]: [{ content: "test" }, { content: "Which?" }, { content: "one" }, { content: "ok" }] },
    });
  });
  it("retains settings on bad input and rejects obsolete approvals", async () => {
    const { app, path, db } = await setup();
    const r = await app.inject({ method: "PUT", url: "/settings", payload: { focus: "bad", sliderPct: 200 } });
    expect(r.statusCode).toBe(400);
    expect(db.getSettings().sliderPct).toBe(50);
    const decision = await app.inject({
      method: "POST",
      url: path + "/decision",
      payload: { requestId: "old", decision: "allow" },
    });
    expect(decision.statusCode).toBe(409);
  });
});
