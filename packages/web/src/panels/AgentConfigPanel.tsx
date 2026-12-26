import { useState } from "react";
import {
  brainKinds,
  brainNames,
  type AgentRuntime,
  type Capabilities,
  type BrainKind,
  type Environment,
} from "@talesauce/shared";
import { Trash2 } from "lucide-react";
import { useStore } from "../store/store.js";
import type { Actions } from "../net/rest.js";

export function AgentConfigPanel({
  agent,
  caps,
  actions,
  demo,
  done,
}: {
  agent?: AgentRuntime;
  caps: Capabilities;
  actions: Actions;
  demo: boolean;
  done: () => void;
}) {
  const focus = useStore((s) => s.focus);
  const config = agent?.config;
  const kinds = brainKinds.filter((k) => caps[k]);
  const [name, setName] = useState(config?.name ?? "");
  const [brain, setBrain] = useState(config?.brainKind ?? caps.defaultBrain ?? kinds[0]);
  const [env, setEnv] = useState<Environment>(
    config?.environment ?? focus ?? (brain === "openclaw" ? "farm" : "office"),
  );
  const [dir, setDir] = useState(config?.workingDir ?? "");
  const [session, setSession] = useState(config?.sessionId ?? "");
  const [model, setModel] = useState(config?.model ?? "");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const coding = brain !== "openclaw";
  const active = agent && agent.state !== "idle" && agent.state !== "error";
  async function commit(remove = false) {
    setBusy(true);
    setError("");
    try {
      if (remove && config) {
        await actions.remove(config.id);
        useStore.getState().select(null);
      } else {
        const a = await actions.save(
          {
            name: name.trim(),
            environment: env,
            brainKind: brain,
            model: model.trim(),
            workingDir: coding ? dir.trim() : "",
            sessionId: coding ? session.trim() : "",
          },
          config?.id,
        );
        const s = useStore.getState();
        if (s.focus && env !== s.focus) s.setFocus(env);
        s.select(a.config.id);
      }
      done();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <form
      className="settings"
      onSubmit={(e) => {
        e.preventDefault();
        void commit();
      }}
    >
      {demo && <p>Demo agents use scripted replies. Changes last until you refresh the page.</p>}
      {active && <p>Finish the current task before editing this agent.</p>}
      <fieldset disabled={active || busy}>
        <label>
          Name
          <input
            required
            maxLength={28}
            autoComplete="off"
            placeholder="Agent name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Location
          <select value={env} onChange={(e) => setEnv(e.target.value as Environment)}>
            <option value="farm">Farm</option>
            <option value="office">Office</option>
          </select>
        </label>
        <label>
          {demo ? "Simulated provider" : "Provider"}
          <select
            value={brain}
            onChange={(e) => {
              setBrain(e.target.value as BrainKind);
              setModel("");
              setSession("");
            }}
          >
            {!caps[brain] && (
              <option value={brain} disabled>
                {brainNames[brain]} unavailable
              </option>
            )}
            {kinds.map((k) => (
              <option key={k} value={k}>
                {brainNames[k]}
              </option>
            ))}
          </select>
        </label>
        {!demo && coding && (
          <>
            <label>
              Working directory
              <input
                value={dir}
                required
                placeholder="/absolute/path/to/project"
                onChange={(e) => {
                  setDir(e.target.value);
                  setSession("");
                }}
              />
            </label>
            <small>Use a trusted local project. Changing folders starts a new session.</small>
            <label>
              Session ID <span>(optional)</span>
              <input value={session} placeholder="New session" onChange={(e) => setSession(e.target.value)} />
            </label>
          </>
        )}
        {!demo && brain !== "claudecode" && (
          <label>
            Model <span>(optional)</span>
            <input placeholder="Provider default" value={model} onChange={(e) => setModel(e.target.value)} />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <button className="button" disabled={busy || !name.trim() || !caps[brain]}>
          {agent ? "Save changes" : "Create agent"}
        </button>
      </fieldset>
      {config &&
        (confirm ? (
          <div className="warning">
            <p>Remove {config.name} and delete their chat history?</p>
            <button className="danger" type="button" disabled={busy} onClick={() => commit(true)}>
              Delete agent
            </button>
            <button type="button" onClick={() => setConfirm(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" disabled={busy} className="danger" onClick={() => setConfirm(true)}>
            <Trash2 />
            Delete agent
          </button>
        ))}
    </form>
  );
}
