import type { AgentFields, AgentRuntime, Capabilities } from "@talesauce/shared";
import type { Focus } from "../store/store.js";

type Settings = { focus: Focus; sliderPct: number };
export interface Actions {
  send(id: string, text: string, reply: boolean): Promise<void>;
  decide(id: string, requestId: string, allow: boolean): Promise<void>;
  save(fields: AgentFields, id?: string): Promise<AgentRuntime>;
  remove(id?: string): Promise<void>;
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(data?.error || "Could not reach the TaleSauce server. Check that it’s running.");
  return data;
}

export const getCapabilities = () => request<Capabilities>("capabilities");
export const getSettings = () => request<Settings>("settings");
export const saveSettings = (s: Settings) => request<void>("settings", "PUT", s);

export const api: Actions = {
  send: (id, text, reply) =>
    request("agents/" + id + (reply ? "/reply" : "/task"), "POST", reply ? { text } : { task: text }),
  decide: (id, requestId, allow) =>
    request("agents/" + id + "/decision", "POST", { requestId, decision: allow ? "allow" : "deny" }),
  save: (fields, id) => request(id ? "agents/" + id : "agents", id ? "PATCH" : "POST", fields),
  remove: (id) => request(id ? "agents/" + id : "agents", "DELETE"),
};
