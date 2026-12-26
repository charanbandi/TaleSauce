import { describe, it, expect } from "vitest";
import { applyEvent, initialState } from "./reducer.js";
import type { AgentRuntime } from "@talesauce/shared";

const rt = (id: string): AgentRuntime => ({
  config: {
    id,
    name: id,
    environment: "farm",
    brainKind: "openclaw",
    personality: {
      skill: "",
      personality: "",
      speakingStyle: "",
      appearance: "",
      idleActions: [],
      workAnimation: "",
    },
    pos: { x: 0, y: 0 },
  },
  state: "idle",
  activity: "",
});

describe("applyEvent", () => {
  it("hello populates agents", () => {
    const s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    expect(Object.keys(s.agents)).toEqual(["a1"]);
  });
  it("agent-state updates state + activity", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "agent-state", agentId: "a1", state: "working", activity: "Working" });
    expect(s.agents.a1.state).toBe("working");
    expect(s.agents.a1.activity).toBe("Working");
  });
  it("token appends to the agent's streaming buffer", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "token", agentId: "a1", text: "he" });
    s = applyEvent(s, { type: "token", agentId: "a1", text: "llo" });
    expect(s.chat.a1).toBe("hello");
  });
  it("result commits the streamed text (not the summary) and clears the buffer", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "token", agentId: "a1", text: "Watering " });
    s = applyEvent(s, { type: "token", agentId: "a1", text: "the crops" });
    s = applyEvent(s, { type: "result", agentId: "a1", text: "Watered everything." });
    expect(s.chat.a1).toBe("");
    expect(s.messages.a1.at(-1)).toEqual({ role: "assistant", kind: "result", content: "Watering the crops" });
  });
  it("result falls back to the summary when nothing streamed", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "result", agentId: "a1", text: "All done." });
    expect(s.messages.a1.at(-1)).toEqual({ role: "assistant", kind: "result", content: "All done." });
  });
  it("result shows a placeholder instead of a blank bubble when both streamed and summary are empty", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "result", agentId: "a1", text: "   " });
    expect(s.messages.a1.at(-1)).toEqual({
      role: "assistant",
      kind: "result",
      content: "✅ Done — no message to show.",
    });
  });
  it("question stores a question message", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "question", agentId: "a1", text: "which?" });
    expect(s.messages.a1.at(-1)).toEqual({ role: "assistant", kind: "question", content: "which?" });
  });
  it("error surfaces a chat message and clears the streaming buffer", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "token", agentId: "a1", text: "partial" });
    s = applyEvent(s, { type: "error", agentId: "a1", message: "OpenClaw is unreachable." });
    expect(s.chat.a1).toBe("");
    const last = s.messages.a1.at(-1)!;
    expect(last.role).toBe("assistant");
    expect(last.kind).toBe("error");
    expect(last.content).toContain("OpenClaw is unreachable.");
  });
  it("permission adds a card for the agent", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, {
      type: "permission",
      agentId: "a1",
      requestId: "r1",
      tool: "Bash",
      summary: "Run: npm test",
    });
    expect(s.permissions.a1).toEqual([{ requestId: "r1", tool: "Bash", summary: "Run: npm test" }]);
  });
  it("permission dedupes on requestId (reconnect replay)", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "permission", agentId: "a1", requestId: "r1", tool: "Bash", summary: "x" });
    s = applyEvent(s, { type: "permission", agentId: "a1", requestId: "r1", tool: "Bash", summary: "x" });
    expect(s.permissions.a1).toHaveLength(1);
  });
  it("permission-resolved removes the card", () => {
    let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1")] });
    s = applyEvent(s, { type: "permission", agentId: "a1", requestId: "r1", tool: "Bash", summary: "x" });
    s = applyEvent(s, { type: "permission-resolved", agentId: "a1", requestId: "r1" });
    expect(s.permissions.a1).toEqual([]);
  });
});

it("clears stale approvals and stream fragments on authoritative reconnect", () => {
  let s = applyEvent(initialState(), { type: "hello", agents: [rt("a1"), rt("a2")] });
  s = applyEvent(s, { type: "token", agentId: "a1", text: "stale" });
  s = applyEvent(s, { type: "permission", agentId: "a1", requestId: "old", tool: "test", summary: "test" });
  s = applyEvent(s, { type: "hello", agents: [rt("a1")], streaming: { a1: "current" } });
  expect(s.chat).toEqual({ a1: "current" });
  expect(s.permissions).toEqual({});
  expect(s.messages).toEqual({ a1: [] });
});
