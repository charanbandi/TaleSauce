import { create } from "zustand";
import type { ServerEvent } from "@talesauce/shared";
import { applyEvent, initialState, type AppState } from "../net/reducer.js";

export type Focus = "farm" | "office" | null;

interface Store extends AppState {
  selectedId: string | null;
  focus: Focus; // which environment is shown solo (null = both)
  soundEnv: "farm" | "office"; // which environment's ambient plays
  ingest: (e: ServerEvent) => void;
  select: (id: string | null) => void;
  setFocus: (f: Focus) => void;
}

export const useStore = create<Store>((set) => ({
  ...initialState(),
  selectedId: null,
  focus: null,
  soundEnv: "farm",
  ingest: (e) =>
    set((s) => {
      const ns = applyEvent(s, e);
      // Deselect a removed agent so the chat drawer closes.
      if (s.selectedId && !ns.agents[s.selectedId]) return { ...ns, selectedId: null };
      return ns;
    }),
  select: (id) =>
    set((s) => ({
      selectedId: id,
      soundEnv: id && s.agents[id] ? s.agents[id].config.environment : s.soundEnv,
    })),
  setFocus: (f) => set(f ? { focus: f, soundEnv: f } : { focus: f }),
}));
