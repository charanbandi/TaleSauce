import type { FastifyInstance } from "fastify";
import { nanoid } from "nanoid";
import { statSync } from "node:fs";
import { isAbsolute } from "node:path";
import {
  brainKinds,
  maxAgents,
  type AgentConfig,
  type AgentFields,
  type AgentRuntime,
  type Capabilities,
} from "@talesauce/shared";
import type { Orchestrator } from "../orchestrator.js";

function validWorkingDir(dir?: string) {
  if (!dir || !isAbsolute(dir)) return false;
  try {
    return statSync(dir).isDirectory();
  } catch {
    return false;
  }
}

function fields(body: Partial<AgentFields>, caps: Capabilities, old?: AgentConfig): AgentFields | string {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Expected agent settings.";
  const { name, environment, brainKind } = { ...old, ...body };
  if (typeof name !== "string" || !name.trim() || name.trim().length > 28)
    return "Enter a name of up to 28 characters.";
  if (environment !== "office" && environment !== "farm") return "Select the farm or office.";
  if (!brainKind || !brainKinds.includes(brainKind) || !caps[brainKind]) return "Select an enabled provider.";
  const switched = old?.brainKind !== brainKind;
  const dir = body.workingDir ?? old?.workingDir;
  const model = body.model ?? (switched ? undefined : old?.model);
  const session = body.sessionId ?? (switched || dir !== old?.workingDir ? undefined : old?.sessionId);
  if ([dir, model, session].some((s) => s !== undefined && (typeof s !== "string" || s.includes("\0"))))
    return "Invalid agent setting.";
  if (session?.trim().startsWith("-") || model?.trim().startsWith("-")) return "Invalid session or model.";
  const coding = brainKind !== "openclaw";
  if (coding && !validWorkingDir(dir?.trim())) return "Enter an absolute path to an existing project folder.";
  return {
    name: name.trim(),
    brainKind,
    environment,
    model: model?.trim() || undefined,
    workingDir: coding ? dir?.trim() : undefined,
    sessionId: coding ? session?.trim() || undefined : undefined,
  };
}

const canStart = (a: AgentRuntime) => a.state === "idle" || a.state === "error";
type Route = { Params: { id: string } };

export function registerAgentRoutes(app: FastifyInstance, orch: Orchestrator, caps: Capabilities) {
  const find = (id: string) => orch.runtimes().find((a) => a.config.id === id);
  app.get("/agents", async () => orch.runtimes());

  for (const action of ["task", "reply"] as const) {
    app.post<Route & { Body: { task?: string; text?: string } }>(
      "/agents/:id/" + action,
      async (req, reply) => {
        const { id } = req.params;
        const agent = find(id);
        if (!agent) return reply.code(404).send({ error: "Agent no longer exists." });
        const value = action === "task" ? req.body?.task : req.body?.text;
        if (typeof value !== "string" || !value.trim())
          return reply.code(400).send({ error: "Enter a message." });
        if (action === "task" ? !canStart(agent) : agent.state !== "awaiting-user")
          return reply.code(409).send({ error: "The agent’s state changed. Check the conversation." });
        const { brainKind, workingDir } = agent.config;
        if (!caps[brainKind])
          return reply.code(400).send({ error: "Enable this provider or choose another in agent settings." });
        if (brainKind !== "openclaw" && !validWorkingDir(workingDir))
          return reply.code(400).send({ error: "Set an existing project folder in agent settings first." });
        if (action === "task") orch.startTask(id, value.trim());
        else orch.reply(id, value.trim());
        return { ok: true };
      },
    );
  }

  app.post<{ Body: Partial<AgentConfig> }>("/agents", async (req, reply) => {
    if (orch.runtimes().length >= maxAgents) return reply.code(409).send({ error: "The crew is full." });
    const config = fields(req.body, caps);
    if (typeof config === "string") return reply.code(400).send({ error: config });
    return orch.addAgent({
      ...config,
      id: nanoid(),
      personality: req.body.personality ?? {
        skill: "general help",
        personality: "friendly and curious",
        speakingStyle: "casual",
        appearance: "default",
        idleActions: ["stroll"],
        workAnimation: "work-loop",
      },
      pos: req.body.pos ?? { x: 6, y: 6 },
    });
  });

  app.delete("/agents", async () => {
    orch.removeAllAgents();
    return { ok: true };
  });
  app.delete<Route>("/agents/:id", async (req, reply) => {
    if (!find(req.params.id)) return reply.code(404).send({ error: "Agent no longer exists." });
    orch.removeAgent(req.params.id);
    return { ok: true };
  });

  app.post<Route & { Body: { requestId: string; decision: string } }>(
    "/agents/:id/decision",
    async (req, reply) => {
      const { requestId, decision } = req.body ?? {};
      const { id } = req.params;
      if (!requestId || (decision !== "allow" && decision !== "deny"))
        return reply.code(400).send({ error: "Choose Allow or Deny." });
      if (!orch.pendingPermissions(id).some((p) => p.requestId === requestId))
        return reply.code(409).send({ error: "This request is no longer pending." });
      orch.decide(id, requestId, decision === "allow");
      return { ok: true };
    },
  );

  app.patch<Route & { Body: Partial<AgentFields> }>("/agents/:id", async (req, reply) => {
    const agent = find(req.params.id);
    if (!agent) return reply.code(404).send({ error: "Agent no longer exists." });
    if (!canStart(agent)) return reply.code(409).send({ error: "Finish the current task first." });
    const config = fields(req.body, caps, agent.config);
    if (typeof config === "string") return reply.code(400).send({ error: config });
    return orch.updateAgentConfig(req.params.id, config);
  });
}
