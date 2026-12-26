import type { FastifyInstance } from "fastify";
import type { Db } from "../db/db.js";

export function registerSettingsRoutes(app: FastifyInstance, db: Db) {
  app.get("/settings", async () => db.getSettings());
  app.put<{ Body: { sliderPct: number; focus: string | null } }>("/settings", async (req, reply) => {
    const { sliderPct, focus } = req.body ?? {};
    if (
      !Number.isFinite(sliderPct) ||
      sliderPct < 15 ||
      sliderPct > 85 ||
      (focus !== null && focus !== "farm" && focus !== "office")
    )
      return reply.code(400).send({ error: "Invalid world settings." });
    db.saveSettings({ sliderPct, focus });
    return { ok: true };
  });
}
