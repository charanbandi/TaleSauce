import { useRef, useEffect, useState, type ReactNode } from "react";
import { Settings2, X, MessageSquare } from "lucide-react";
import { brainNames, type AgentRuntime, type Capabilities } from "@talesauce/shared";
import type { Actions } from "../net/rest.js";
import { ChatPanel } from "./ChatPanel.js";
import { AgentConfigPanel } from "./AgentConfigPanel.js";
import { Portrait } from "../app/Art.js";

export function Panel({
  close,
  title,
  children,
  chat = false,
}: {
  close: () => void;
  title: string;
  children: ReactNode;
  chat?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={chat ? "drawer" : "modal"}
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="panel">
        <button className="close circle" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}

export function RightPanel({
  agent,
  online,
  actions,
  caps,
  demo,
  close,
  done,
}: {
  agent?: AgentRuntime;
  online: boolean;
  actions: Actions;
  caps: Capabilities;
  demo: boolean;
  close: () => void;
  done: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const c = agent?.config;
  return (
    <Panel title={c?.name ?? "Add agent"} close={close} chat>
      <div className="drawer-head">
        {c ? (
          <>
            <Portrait agent={c} />
            <div>
              <h2>{c.name}</h2>
              <small>
                {c.environment === "farm" ? "Farm" : "Office"} · {brainNames[c.brainKind]}
              </small>
            </div>
            <button
              className="circle"
              onClick={() => setEditing((v) => !v)}
              aria-label={editing ? "Back to chat" : "Agent settings"}
            >
              {editing ? <MessageSquare /> : <Settings2 />}
            </button>
          </>
        ) : (
          <h2>Add agent</h2>
        )}
      </div>
      {!online && (!agent || editing) ? (
        <p role="alert">Waiting for the local server…</p>
      ) : editing || !agent ? (
        <AgentConfigPanel
          key={c?.sessionId}
          agent={agent}
          caps={caps}
          actions={actions}
          demo={demo}
          done={() => {
            setEditing(false);
            done();
          }}
        />
      ) : (
        <ChatPanel agent={agent} online={online} actions={actions} demo={demo} />
      )}
    </Panel>
  );
}
