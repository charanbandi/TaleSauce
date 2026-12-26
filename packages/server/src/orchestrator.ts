import type {
  AgentConfig,
  AgentRuntime,
  AgentVisualState,
  AgentFields,
  ChatMessage,
  ServerEvent,
} from "@talesauce/shared";
import type { AgentBrain, BrainEvent } from "./brains/AgentBrain.js";
import { Db } from "./db/db.js";

export type BrainFactory = (agent: AgentConfig) => AgentBrain;
type EventSink = (e: ServerEvent) => void;

interface PendingPerm {
  requestId: string;
  tool: string;
  summary: string;
}
interface Live {
  brain: AgentBrain;
  runtime: AgentRuntime;
  perms: PendingPerm[];
  stream: string;
}

export class Orchestrator {
  private live = new Map<string, Live>();
  private sinks: EventSink[] = [];

  constructor(
    private db: Db,
    private makeBrain: BrainFactory,
  ) {
    for (const cfg of db.listAgents()) {
      this.live.set(cfg.id, {
        brain: this.bind(cfg),
        runtime: { config: cfg, state: "idle", activity: "Hanging out" },
        perms: [],
        stream: "",
      });
    }
  }

  onEvent(sink: EventSink) {
    this.sinks.push(sink);
  }
  private emit(e: ServerEvent) {
    for (const s of this.sinks) s(e);
  }

  runtimes(): AgentRuntime[] {
    return [...this.live.values()].map((l) => l.runtime);
  }

  snapshot(): ServerEvent {
    const messages: Record<string, ChatMessage[]> = {},
      streaming: Record<string, string> = {};
    for (const [id, l] of this.live) {
      messages[id] = this.db.listMessages(id).map(({ role, kind, content }) => ({ role, kind, content }));
      if (l.stream) streaming[id] = l.stream;
    }
    return { type: "hello", agents: this.runtimes(), messages, streaming };
  }

  pendingPermissions(id: string): PendingPerm[] {
    return this.live.get(id)?.perms ?? [];
  }

  decide(agentId: string, requestId: string, allow: boolean) {
    const l = this.live.get(agentId);
    if (!l || !l.perms.some((p) => p.requestId === requestId)) return;
    l.perms = l.perms.filter((p) => p.requestId !== requestId);
    (l.brain as { decide?: (r: string, a: boolean) => void }).decide?.(requestId, allow);
    this.emit({ type: "permission-resolved", agentId, requestId });
    if (l.perms.length === 0) this.setState(agentId, "working", "Working: on it…");
  }

  updateAgentConfig(id: string, patch: Partial<AgentFields>) {
    const l = this.live.get(id);
    if (!l) return;
    this.db.updateAgent(id, patch);
    const cfg = this.db.getAgent(id)!;
    const old = l.brain;
    l.runtime = { config: cfg, state: "idle", activity: "Ready" };
    l.brain = this.bind(cfg);
    old.stop();
    this.emit({ type: "agent-added", agent: l.runtime });
    return l.runtime;
  }

  addAgent(cfg: AgentConfig): AgentRuntime {
    this.db.insertAgent(cfg);
    const runtime: AgentRuntime = { config: cfg, state: "idle", activity: "Settling in" };
    this.live.set(cfg.id, { brain: this.bind(cfg), runtime, perms: [], stream: "" });
    this.emit({ type: "agent-added", agent: runtime });
    return runtime;
  }

  removeAgent(id: string): void {
    const l = this.live.get(id);
    if (!l) return;
    this.live.delete(id);
    try {
      l.brain.stop();
    } catch {
      /* already stopped */
    }
    this.db.deleteAgent(id);
    this.emit({ type: "agent-removed", agentId: id });
  }

  /** Delete every agent so the world starts from scratch. */
  removeAllAgents(): void {
    for (const id of [...this.live.keys()]) this.removeAgent(id);
  }

  startTask(agentId: string, task: string) {
    const l = this.live.get(agentId);
    if (!l) return;
    this.db.insertMessage({ agentId, role: "user", content: task, kind: "task" });
    this.emit({ type: "user-message", agentId, message: { role: "user", content: task, kind: "task" } });
    l.brain.start(task);
  }

  reply(agentId: string, text: string) {
    const l = this.live.get(agentId);
    if (!l) return;
    this.db.insertMessage({ agentId, role: "user", content: text, kind: "chat" });
    this.emit({ type: "user-message", agentId, message: { role: "user", content: text, kind: "chat" } });
    l.brain.send(text);
  }

  private setState(id: string, state: AgentVisualState, activity: string) {
    const l = this.live.get(id);
    if (!l) return;
    l.runtime.state = state;
    l.runtime.activity = activity;
    this.emit({ type: "agent-state", agentId: id, state, activity });
  }

  private bind(cfg: AgentConfig): AgentBrain {
    const brain = this.makeBrain(cfg);
    brain.on((e: BrainEvent) => {
      if (this.live.get(cfg.id)?.brain === brain) this.handle(cfg.id, e);
    });
    return brain;
  }

  private handle(id: string, e: BrainEvent) {
    const current = this.live.get(id)!;
    if (e.type === "result" || e.type === "error" || e.type === "question") {
      for (const p of current.perms)
        this.emit({ type: "permission-resolved", agentId: id, requestId: p.requestId });
      current.perms = [];
      // Session identifiers are written by the coding bridges during a turn.
      const saved = this.db.getAgent(id);
      if (saved && current.runtime.config.sessionId !== saved.sessionId) {
        current.runtime.config = saved;
        this.emit({ type: "agent-added", agent: current.runtime });
      }
    }
    switch (e.type) {
      case "state":
        if (e.state === "working") this.setState(id, "working", `Working: on it…`);
        break;
      case "token":
        current.stream += e.text;
        this.emit({ type: "token", agentId: id, text: e.text });
        break;
      case "question":
        current.stream = "";
        this.db.insertMessage({ agentId: id, role: "assistant", content: e.text, kind: "question" });
        this.setState(id, "walking-to-front", "Has a question for you");
        this.setState(id, "awaiting-user", "Waiting on your answer");
        this.emit({ type: "question", agentId: id, text: e.text });
        break;
      case "result":
        this.db.insertMessage({
          agentId: id,
          role: "assistant",
          content: current.stream.trim() || e.text.trim() || "Done.",
          kind: "result",
        });
        current.stream = "";
        this.setState(id, "reporting", "Reporting back");
        this.emit({ type: "result", agentId: id, text: e.text });
        this.setState(id, "idle", "Hanging out");
        break;
      case "error":
        current.stream = "";
        this.db.insertMessage({ agentId: id, role: "assistant", kind: "error", content: e.message });
        this.emit({ type: "error", agentId: id, message: e.message });
        this.setState(id, "error", e.message);
        break;
      case "tool-activity":
        if (!current.perms.length) this.setState(id, "working", e.summary);
        break;
      case "permission": {
        const l = this.live.get(id);
        if (l) l.perms.push({ requestId: e.requestId, tool: e.tool, summary: e.summary });
        this.setState(id, "awaiting-permission", `Asking: ${e.summary}`);
        this.emit({
          type: "permission",
          agentId: id,
          requestId: e.requestId,
          tool: e.tool,
          summary: e.summary,
        });
        break;
      }
    }
  }
}
