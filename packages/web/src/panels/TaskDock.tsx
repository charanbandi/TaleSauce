import { brainNames, maxAgents, type AgentRuntime } from "@talesauce/shared";
import { Plus } from "lucide-react";
import { Portrait } from "../app/Art.js";
import { useStore } from "../store/store.js";

export function statusFor(a: AgentRuntime) {
  switch (a.state) {
    case "working":
    case "going-to-workstation":
      return "Working";
    case "awaiting-user":
    case "walking-to-front":
      return "Question";
    case "awaiting-permission":
      return "Approval";
    case "reporting":
      return "Done";
    case "error":
      return "Error";
    case "idle":
      return "Ready";
  }
}

export function TaskDock({ onAdd }: { onAdd: () => void }) {
  const agents = useStore((s) => s.agents);
  const focus = useStore((s) => s.focus);
  const select = useStore((s) => s.select);
  const selected = useStore((s) => s.selectedId);
  const visible = Object.values(agents).filter((a) => !focus || a.config.environment === focus);
  const full = Object.keys(agents).length >= maxAgents;
  return (
    <section className="dock glass" aria-label="Agent crew">
      {visible.map((a) => (
        <button
          className="crew"
          key={a.config.id}
          aria-pressed={selected === a.config.id}
          title={a.config.name + " · " + a.activity}
          aria-label={a.config.name + ", " + brainNames[a.config.brainKind] + ", " + statusFor(a)}
          onClick={() => select(a.config.id)}
          data-status={statusFor(a)}
        >
          <span className="avatar">
            <Portrait agent={a.config} />
            <i className="dot" />
          </span>
          <span>
            <b>{a.config.name}</b>
            <small>{a.state === "idle" ? brainNames[a.config.brainKind] : statusFor(a)}</small>
          </span>
        </button>
      ))}
      {!visible.length && <span className="empty">No agents here yet</span>}
      {!full && (
        <button className="add" onClick={onAdd} aria-label="Add agent" title="Add agent">
          <Plus />
        </button>
      )}
    </section>
  );
}
