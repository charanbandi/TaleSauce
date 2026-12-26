import { asset } from "../asset.js";
import { useStore } from "../store/store.js";
import type { AgentRuntime } from "@talesauce/shared";
import { useEffect } from "react";

function soundFor(a: AgentRuntime, prev: AgentRuntime) {
  if (a.state === prev.state) return;
  if (a.state === "working") return prev.state === "awaiting-permission" ? "permission-resolve" : "task-start";
  if (a.state === "reporting") return "done";
  if (a.state === "awaiting-user") return "question";
  if (a.state === "awaiting-permission") return "permission";
  if (a.state === "error") return "error";
}

export function useSound(enabled: boolean) {
  const env = useStore((s) => s.soundEnv);
  useEffect(() => {
    if (!enabled) return;
    const ambient = new Audio(asset("audio/" + (env === "farm" ? "ambient-farm.m4a" : "ambient-office.mp3")));
    ambient.loop = true;
    ambient.volume = 0.24;
    void ambient.play().catch(() => {});
    const effects = new Set<HTMLAudioElement>();
    const unsubscribe = useStore.subscribe((s, prev) => {
      if (s.agents === prev.agents) return;
      for (const [id, a] of Object.entries(s.agents)) {
        const key = prev.agents[id] && soundFor(a, prev.agents[id]);
        if (!key) continue;
        const clip = new Audio(asset("audio/sfx-" + key + ".ogg"));
        clip.volume = 0.38;
        effects.add(clip);
        clip.onended = () => effects.delete(clip);
        void clip.play().catch(() => effects.delete(clip));
      }
    });
    return () => {
      unsubscribe();
      ambient.pause();
      effects.forEach((clip) => clip.pause());
    };
  }, [enabled, env]);
}
