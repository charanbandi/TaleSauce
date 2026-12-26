import type { AgentRuntime, ServerEvent, ChatMessage } from "@talesauce/shared";

export interface PermissionAsk {
  requestId: string;
  tool: string;
  summary: string;
}

export interface AppState {
  agents: Record<string, AgentRuntime>;
  chat: Record<string, string>; // live streaming buffer per agent
  messages: Record<string, ChatMessage[]>;
  permissions: Record<string, PermissionAsk[]>;
}

export function initialState(): AppState {
  return { agents: {}, chat: {}, messages: {}, permissions: {} };
}

export function applyEvent(s: AppState, e: ServerEvent): AppState {
  switch (e.type) {
    case "hello": {
      const agents: Record<string, AgentRuntime> = {};
      const messages: AppState["messages"] = {};
      for (const a of e.agents) {
        agents[a.config.id] = a;
        messages[a.config.id] = e.messages?.[a.config.id] ?? [];
      }
      return { ...s, agents, messages, chat: e.streaming ?? {}, permissions: {} };
    }
    case "user-message":
      return pushMsg(s, e.agentId, e.message);
    case "agent-added":
      return {
        ...s,
        agents: { ...s.agents, [e.agent.config.id]: e.agent },
        messages: { ...s.messages, [e.agent.config.id]: s.messages[e.agent.config.id] ?? [] },
      };
    case "agent-removed": {
      const agents = { ...s.agents };
      delete agents[e.agentId];
      const messages = { ...s.messages };
      delete messages[e.agentId];
      const permissions = { ...s.permissions };
      delete permissions[e.agentId];
      const chat = { ...s.chat };
      delete chat[e.agentId];
      return { ...s, agents, messages, permissions, chat };
    }
    case "agent-state": {
      const a = s.agents[e.agentId];
      if (!a) return s;
      return { ...s, agents: { ...s.agents, [e.agentId]: { ...a, state: e.state, activity: e.activity } } };
    }
    case "token":
      return { ...s, chat: { ...s.chat, [e.agentId]: (s.chat[e.agentId] ?? "") + e.text } };
    case "question":
      return pushMsg(clearChat(s, e.agentId), e.agentId, {
        role: "assistant",
        kind: "question",
        content: e.text,
      });
    case "result": {
      // Keep the text the user just watched stream in as the committed message, so the
      // reply isn't replaced by a one-shot summary. Fall back to the result text when
      // nothing streamed (e.g. the model answered only via the ✅DONE line).
      const streamed = (s.chat[e.agentId] ?? "").trim();
      const content = streamed || (e.text ?? "").trim() || "✅ Done — no message to show.";
      return pushMsg(clearChat(s, e.agentId), e.agentId, { role: "assistant", kind: "result", content });
    }
    case "error":
      return pushMsg(clearChat(s, e.agentId), e.agentId, {
        role: "assistant",
        kind: "error",
        content: e.message,
      });
    case "permission": {
      const cur = s.permissions[e.agentId] ?? [];
      if (cur.some((p) => p.requestId === e.requestId)) return s;
      return {
        ...s,
        permissions: {
          ...s.permissions,
          [e.agentId]: [...cur, { requestId: e.requestId, tool: e.tool, summary: e.summary }],
        },
      };
    }
    case "permission-resolved":
      return {
        ...s,
        permissions: {
          ...s.permissions,
          [e.agentId]: (s.permissions[e.agentId] ?? []).filter((p) => p.requestId !== e.requestId),
        },
      };
    default:
      return s;
  }
}

function clearChat(s: AppState, id: string): AppState {
  return { ...s, chat: { ...s.chat, [id]: "" } };
}
function pushMsg(s: AppState, id: string, m: ChatMessage): AppState {
  return { ...s, messages: { ...s.messages, [id]: [...(s.messages[id] ?? []), m].slice(-50) } };
}
