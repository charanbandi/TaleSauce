import { maxAgents, type AgentFields, type AgentRuntime, type Capabilities } from "@talesauce/shared";
import { useStore } from "../store/store.js";
import type { Actions } from "./rest.js";

export const demoCaps: Capabilities = {
  openclaw: true,
  claudecode: true,
  codex: true,
  cursor: true,
  defaultBrain: null,
};
const crew: AgentFields[] = [
  { name: "Willow", environment: "farm", brainKind: "openclaw" },
  { name: "Rex", environment: "farm", brainKind: "codex" },
  { name: "Kai", environment: "office", brainKind: "claudecode" },
  { name: "Cass", environment: "office", brainKind: "cursor" },
];

function runtime(fields: AgentFields, id: string): AgentRuntime {
  return {
    config: {
      ...fields,
      id,
      pos: { x: 0, y: 0 },
      personality: {
        skill: "general",
        personality: "friendly",
        speakingStyle: "casual",
        appearance: "default",
        idleActions: ["walk"],
        workAnimation: "work",
      },
    },
    state: "idle",
    activity: "Ready",
  };
}

export function suggestions({ config: c }: AgentRuntime) {
  if (c.environment === "farm")
    return c.name === "Rex" ? ["Count the harvest", "Plan a garden"] : ["Plan a garden", "Count the harvest"];
  return c.brainKind === "claudecode"
    ? ["Run the tests", "Draft release notes"]
    : ["Draft release notes", "Review the code"];
}

// Offline and deliberately scripted. No network, model calls, or local file access.
export function startDemo(example: string | null = null) {
  const { ingest } = useStore.getState();
  const jobs = new Map<string, ReturnType<typeof setTimeout>>();
  let serial = 0;
  const fresh = () => crew.map((c) => runtime(c, String(++serial)));
  function reset() {
    jobs.forEach((timer) => clearTimeout(timer));
    jobs.clear();
    ingest({ type: "hello", agents: fresh() });
  }
  reset();
  function delay(id: string, callback: () => void, ms: number) {
    jobs.set(
      id,
      setTimeout(() => {
        jobs.delete(id);
        if (useStore.getState().agents[id]) callback();
      }, ms),
    );
  }
  function state(id: string, state: AgentRuntime["state"], activity: string) {
    ingest({ type: "agent-state", agentId: id, state, activity });
  }
  function finish(id: string, text: string) {
    const chunks = text.match(/\S+\s*/g) ?? [];
    function stream() {
      const chunk = chunks.shift();
      if (chunk) {
        ingest({ type: "token", agentId: id, text: chunk });
        delay(id, stream, 68);
      } else {
        ingest({ type: "result", agentId: id, text });
        state(id, "reporting", "Finished");
        delay(id, () => state(id, "idle", "Ready"), 2300);
      }
    }
    stream();
  }
  const actions: Actions = {
    async send(id, text, reply) {
      const a = useStore.getState().agents[id];
      if (!a || (reply ? a.state !== "awaiting-user" : a.state !== "idle"))
        throw new Error("This agent is busy.");
      const farm = a.config.environment === "farm";
      ingest({
        type: "user-message",
        agentId: id,
        message: { role: "user", kind: reply ? "chat" : "task", content: text },
      });
      state(id, "working", farm ? "Checking the garden" : "At the desk");
      delay(
        id,
        () => {
          if (farm && !reply && !/harvest|count/i.test(text)) {
            state(id, "awaiting-user", "Needs an answer");
            ingest({
              type: "question",
              agentId: id,
              text: "I’ve got one sunny row left. What should I plant there?",
            });
          } else if (farm) {
            finish(
              id,
              reply
                ? "I’ve put " +
                    text.slice(0, 60) +
                    " in the sunny row. I’ll water the seedlings in the morning and check the soil before dusk."
                : "I counted four pumpkins, four heads of lettuce and eight ripe tomatoes. That’s enough for a pot of sauce and a salad.",
            );
          } else if (a.config.brainKind === "claudecode" && !/release/i.test(text)) {
            state(id, "awaiting-permission", "Needs approval");
            ingest({
              type: "permission",
              agentId: id,
              requestId: id + "-test",
              tool: "Shell",
              summary: "Run npm test in the sample project",
            });
          } else {
            finish(
              id,
              /review/i.test(text)
                ? "I found a race in the sample chat. A late history request can erase new replies. Send the history with the connection snapshot to keep them in order."
                : "Release notes\n\nThe farm and office are now connected by a footbridge. You can follow agents to their desks, answer questions and switch to night mode.",
            );
          }
        },
        2100,
      );
    },
    async decide(id, requestId, allow) {
      if (!useStore.getState().permissions[id]?.some((p) => p.requestId === requestId)) return;
      ingest({ type: "permission-resolved", agentId: id, requestId });
      state(id, "working", allow ? "Running sample tests" : "Saving progress");
      delay(
        id,
        () =>
          finish(
            id,
            allow
              ? "All three sample checks passed. The chat opens, a task arrives at the right desk, and the reply survives a reconnect."
              : "I skipped the test run. No changes were made.",
          ),
        1800,
      );
    },
    async save(fields, id) {
      const agents = useStore.getState().agents;
      if (!id && Object.keys(agents).length >= maxAgents) throw new Error("The crew is full.");
      const agent = runtime(fields, id ?? String(++serial));
      ingest({ type: "agent-added", agent });
      return agent;
    },
    async remove(id) {
      if (!id) return reset();
      clearTimeout(jobs.get(id));
      jobs.delete(id);
      ingest({ type: "agent-removed", agentId: id });
    },
  };
  // These links only start predefined, in-memory tasks. They never reach live providers.
  if (example === "question" || example === "approval") {
    const name = example === "question" ? "Willow" : "Kai";
    const agent = Object.values(useStore.getState().agents).find((a) => a.config.name === name);
    if (agent) {
      useStore.getState().select(agent.config.id);
      void actions.send(agent.config.id, suggestions(agent)[0], false);
    }
  }
  return {
    actions,
    stop() {
      jobs.forEach((timer) => clearTimeout(timer));
      jobs.clear();
    },
  };
}
