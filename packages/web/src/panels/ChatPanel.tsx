import { useEffect, useRef, useState } from "react";
import { SendHorizontal } from "lucide-react";
import { useStore } from "../store/store.js";
import type { AgentRuntime } from "@talesauce/shared";
import { suggestions } from "../net/demo.js";
import type { Actions } from "../net/rest.js";

export function ChatPanel({
  agent,
  actions,
  demo,
  online,
}: {
  agent: AgentRuntime;
  actions: Actions;
  demo: boolean;
  online: boolean;
}) {
  const { id, name } = agent.config;
  const messages = useStore((s) => s.messages[id]);
  const live = useStore((s) => s.chat[id]);
  const permissions = useStore((s) => s.permissions[id]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const history = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const reply = agent.state === "awaiting-user";
  const waiting = agent.state === "working" || agent.state === "going-to-workstation";
  const blocked =
    busy || !online || waiting || agent.state === "awaiting-permission" || agent.state === "reporting";
  useEffect(() => {
    const el = history.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [messages, live, permissions, agent.state]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    pinned.current = true;
    try {
      await action();
      setText("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function send(value: string) {
    if (!value.trim() || blocked) return;
    void run(() => actions.send(id, value.trim(), reply));
  }
  return (
    <>
      <div
        className="log"
        role="log"
        aria-label="Chat history"
        ref={history}
        onScroll={(e) => {
          const el = e.currentTarget;
          pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
      >
        {!!demo && <p className="notice">Scripted demo · No tools or files are accessed.</p>}
        {!messages?.length && !live && !waiting && (
          <div className="intro">
            <h3>Give {name} a task</h3>
            <p>
              {demo
                ? "Pick an example to see how the conversation works."
                : "Messages and replies are saved on your local server."}
            </p>
          </div>
        )}
        {messages?.map((m, i) => (
          <div className={"message " + m.role + " " + m.kind} key={i}>
            {m.content}
          </div>
        ))}
        {live ? (
          <div className="message assistant">
            {live}
            <i className="caret" />
          </div>
        ) : (
          waiting && <p className="thinking">{agent.activity}</p>
        )}
        {permissions?.map((p) => (
          <div className="warning" key={p.requestId}>
            <strong>{name} needs approval</strong>
            <pre>{p.summary}</pre>
            <button
              disabled={!online || busy}
              className="button"
              onClick={() => run(() => actions.decide(id, p.requestId, true))}
            >
              Allow
            </button>
            <button
              disabled={!online || busy}
              onClick={() => run(() => actions.decide(id, p.requestId, false))}
            >
              Deny
            </button>
          </div>
        ))}
      </div>
      {!demo && waiting && live && <p className="notice">{agent.activity}</p>}
      {demo && !blocked && (
        <div className="suggestions">
          {(reply ? ["Tomatoes", "Pumpkins"] : suggestions(agent)).map((t) => (
            <button key={t} onClick={() => send(t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      {(!online || error) && <p role="alert">{online ? error : "Reconnecting to the local server…"}</p>}
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
      >
        <textarea
          aria-label={reply ? "Reply" : "Task"}
          rows={2}
          value={text}
          disabled={busy}
          placeholder={reply ? "Your answer…" : demo ? "Try a sample task…" : "Message " + name + "…"}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(text);
            }
          }}
        />
        <button className="button" aria-label={reply ? "Reply" : "Send"} disabled={blocked || !text.trim()}>
          <SendHorizontal />
        </button>
      </form>
    </>
  );
}
