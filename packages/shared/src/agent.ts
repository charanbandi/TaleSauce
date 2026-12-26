export type Environment = "farm" | "office";
export type BrainKind = "openclaw" | "claudecode" | "codex" | "cursor";

export interface BrainCapabilities {
  /** interactive = live Allow/Deny cards (Claude Code); sandboxed = surface-only, auto-approved */
  gating: "interactive" | "sandboxed";
  /** Whether resume-by-session-id is supported */
  resumable: boolean;
}

/** Visual states the orchestrator can put an agent in; the client renders them. */
export type AgentVisualState =
  | "idle"
  | "going-to-workstation"
  | "working"
  | "walking-to-front"
  | "awaiting-user"
  | "awaiting-permission"
  | "reporting"
  | "error";

export interface AgentPersonality {
  skill: string;
  personality: string;
  speakingStyle: string;
  appearance: string;
  idleActions: string[];
  workAnimation: string;
}

export interface AgentConfig {
  id: string;
  name: string;
  environment: Environment;
  brainKind: BrainKind;
  /** OpenClaw model override for tasks; falls back to env default. */
  model?: string;
  /** Claude Code session id (optional; set to resume an existing session). */
  sessionId?: string;
  /** Local repo the agent works in (cwd). Required for brainKind "claudecode", "codex", "cursor". */
  workingDir?: string;
  personality: AgentPersonality;
  pos: { x: number; y: number };
}

export interface AgentRuntime {
  config: AgentConfig;
  state: AgentVisualState;
  /** One-line "current activity" for the task dock. */
  activity: string;
}

export const brainNames: Record<BrainKind, string> = {
  openclaw: "OpenClaw",
  claudecode: "Claude Code",
  codex: "Codex CLI",
  cursor: "Cursor CLI",
};
export const brainKinds = Object.keys(brainNames) as BrainKind[];
export const maxAgents = 6;
export type Capabilities = Record<BrainKind, boolean> & { defaultBrain: BrainKind | null };
export type AgentFields = Pick<
  AgentConfig,
  "name" | "brainKind" | "environment" | "model" | "workingDir" | "sessionId"
>;
export interface ChatMessage {
  role: "user" | "assistant";
  kind: "chat" | "task" | "question" | "result" | "error";
  content: string;
}
