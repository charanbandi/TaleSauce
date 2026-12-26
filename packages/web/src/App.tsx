import { useEffect, useState } from "react";
import { Terminal } from "lucide-react";
import { brainKinds, type Capabilities } from "@talesauce/shared";
import { TopBar } from "./app/TopBar.js";
import { StageSplit } from "./app/StageSplit.js";
import { Headline, IslandPreview, Sky } from "./app/Art.js";
import { TaskDock } from "./panels/TaskDock.js";
import { Panel, RightPanel } from "./panels/RightPanel.js";
import { Onboarding } from "./app/Onboarding.js";
import { connectWs } from "./net/ws.js";
import { api, getCapabilities, getSettings, saveSettings, type Actions } from "./net/rest.js";
import { demoCaps, startDemo } from "./net/demo.js";
import { useStore } from "./store/store.js";
import { useSound } from "./game/SoundSystem.js";
import "@fontsource-variable/instrument-sans";
import "./styles.css";

const showcase = import.meta.env.MODE === "showcase";
type Session = { demo: boolean; caps: Capabilities; actions: Actions };

export function App() {
  const [session, setSession] = useState<Session>();
  const [online, setOnline] = useState(false);
  const [offline, setOffline] = useState(false);
  const [night, setNight] = useState(
    () => showcase && new URLSearchParams(location.search).get("night") === "1",
  );
  const [sound, setSound] = useState(false);
  const [scenic, setScenic] = useState(false);
  const [adding, setAdding] = useState(false);
  const [guide, setGuide] = useState(false);
  const [settings, setSettings] = useState(false);
  const [balance, setBalance] = useState(50);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const focus = useStore((s) => s.focus);
  const agent = useStore((s) => (s.selectedId ? s.agents[s.selectedId] : undefined));
  const select = useStore((s) => s.select);
  useSound(sound);

  useEffect(() => {
    if (!scenic) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape") setScenic(false);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [scenic]);

  useEffect(() => {
    let stopped = false;
    let disconnect: (() => void) | undefined;
    const preview = () => {
      const local = startDemo(new URLSearchParams(location.search).get("example"));
      disconnect = local.stop;
      setSession({ demo: true, caps: demoCaps, actions: local.actions });
      setOnline(true);
    };
    if (showcase || new URLSearchParams(location.search).has("demo")) preview();
    else
      getCapabilities()
        .then(async (caps) => {
          if (stopped) return;
          if (!brainKinds.some((k) => caps[k])) return preview();
          const prefs = await getSettings();
          if (stopped) return;
          useStore.getState().setFocus(prefs.focus);
          setBalance(prefs.sliderPct);
          disconnect = connectWs(setOnline);
          setSession({ demo: false, caps, actions: api });
        })
        .catch(() => {
          if (!stopped) {
            setOffline(true);
            preview();
          }
        });
    return () => {
      stopped = true;
      disconnect?.();
    };
  }, []);
  useEffect(() => {
    if (showcase || !session || session.demo) return;
    const save = window.setTimeout(() => {
      saveSettings({ focus, sliderPct: balance }).catch(() =>
        setError("Couldn’t save your view. Check the local server."),
      );
    }, 350);
    return () => window.clearTimeout(save);
  }, [balance, focus, session]);

  if (!session)
    return (
      <main className="shell">
        <Sky />
        <IslandPreview />
      </main>
    );
  const { demo, caps, actions } = session;
  const showSettings = () => {
    setConfirm(false);
    setSettings(true);
  };
  return (
    <main
      className={
        "shell" + (night ? " night" : "") + (scenic ? " scenic" : "") + (agent || adding ? " chatting" : "")
      }
    >
      <Sky />
      <TopBar
        night={night}
        theme={() => setNight((v) => !v)}
        sound={sound}
        toggle={() => setSound((v) => !v)}
        settings={showSettings}
        demo={demo}
      />
      <div className="intro-title">
        {demo ? (
          <>
            <Headline />
            <p>Pick an agent to try a sample task.</p>
          </>
        ) : (
          <p className="connection" role="status">
            <i className={"dot" + (!online ? " pending" : "")} />
            {online ? "Connected to local server" : "Reconnecting…"}
          </p>
        )}
      </div>
      <StageSplit night={night} balance={balance} scenic={scenic} toggleScenic={() => setScenic((v) => !v)} />
      <footer>
        <TaskDock onAdd={() => setAdding(true)} />
        {demo && (
          <button className="button run" onClick={() => setGuide(true)}>
            <Terminal />
            Run locally
          </button>
        )}
      </footer>
      {offline && (
        <div className="toast" role="status">
          Server offline. Showing demo. <button onClick={() => location.reload()}>Retry</button>
        </div>
      )}
      {error && (
        <div className="toast" role="alert">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
      {(adding || agent) && (
        <RightPanel
          key={agent?.config.id ?? "new"}
          online={online}
          actions={actions}
          caps={caps}
          demo={demo}
          agent={agent}
          close={() => {
            select(null);
            setAdding(false);
          }}
          done={() => setAdding(false)}
        />
      )}
      {guide && <Onboarding close={() => setGuide(false)} />}
      {settings && (
        <Panel close={() => setSettings(false)} title="World settings">
          <div className="guide">
            <h2>World settings</h2>
            <label>
              Island sizes
              <input
                type="range"
                value={balance}
                min={15}
                max={85}
                onChange={(e) => {
                  useStore.getState().setFocus(null);
                  setBalance(Number(e.target.value));
                }}
              />
            </label>
            <div className="scale">
              <span>Larger office</span>
              <button onClick={() => setBalance(50)}>Equal</button>
              <span>Larger farm</span>
            </div>
            <h3>{demo ? "Restart demo" : "Delete all agents"}</h3>
            <p>
              {demo
                ? "Restore the original four characters and clear your demo chats."
                : "This permanently deletes every local agent and their chat history."}
            </p>
            <button
              className="danger"
              disabled={!online}
              onClick={async () => {
                if (!confirm) return setConfirm(true);
                try {
                  await actions.remove();
                  setSettings(false);
                  useStore.getState().setFocus(null);
                  if (demo) setBalance(50);
                } catch (e) {
                  setSettings(false);
                  setError((e as Error).message);
                }
              }}
            >
              {confirm ? "Confirm reset" : demo ? "Restart demo" : "Delete all agents"}
            </button>
          </div>
        </Panel>
      )}
    </main>
  );
}
