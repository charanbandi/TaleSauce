import type { AgentRuntime, AgentVisualState, ChatMessage } from "./agent.js";

/** Server → client over WebSocket. Server is authoritative. */
export type ServerEvent =
  | {
      type: "hello";
      agents: AgentRuntime[];
      messages?: Record<string, ChatMessage[]>;
      streaming?: Record<string, string>;
    }
  | { type: "user-message"; agentId: string; message: ChatMessage }
  | { type: "agent-state"; agentId: string; state: AgentVisualState; activity: string }
  | { type: "token"; agentId: string; text: string }
  | { type: "question"; agentId: string; text: string }
  | { type: "result"; agentId: string; text: string }
  | { type: "agent-added"; agent: AgentRuntime }
  | { type: "agent-removed"; agentId: string }
  | { type: "error"; agentId: string; message: string }
  | { type: "permission"; agentId: string; requestId: string; tool: string; summary: string }
  | { type: "permission-resolved"; agentId: string; requestId: string };

/** Client → server over WebSocket (commands also available via REST). */
export type ClientCommand = { type: "subscribe" };
