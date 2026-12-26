import { asset } from "../asset.js";
import { AudioLines, Building2, Globe2, Github, Moon, Settings2, Sprout, Sun, VolumeX } from "lucide-react";
import { useStore } from "../store/store.js";

export const repo = "https://github.com/charanbandi/TaleSauce";
const views = [
  ["World", null, Globe2],
  ["Farm", "farm", Sprout],
  ["Office", "office", Building2],
] as const;

export function TopBar({
  night,
  theme,
  sound,
  toggle,
  settings,
  demo,
}: {
  night: boolean;
  theme: () => void;
  sound: boolean;
  toggle: () => void;
  settings: () => void;
  demo: boolean;
}) {
  const focus = useStore((s) => s.focus);
  const setFocus = useStore((s) => s.setFocus);
  const select = useStore((s) => s.select);
  const onPages = import.meta.env.PROD && import.meta.env.MODE === "showcase" && location.protocol !== "file:";
  const brand = (
    <>
      <img width="39" height="39" alt="" src={asset("favicon.svg")} />
      TaleSauce
      {demo && <span className="demo-label">Demo</span>}
    </>
  );
  return (
    <header>
      {onPages ? (
        <a className="brand" href="./" title="Back to TaleSauce" aria-label="TaleSauce home">
          {brand}
        </a>
      ) : (
        <div className="brand">{brand}</div>
      )}
      <nav className="glass" aria-label="Camera">
        {views.map(([name, value, Icon]) => (
          <button
            key={name}
            aria-pressed={value === focus}
            onClick={() => {
              setFocus(value);
              select(null);
            }}
          >
            <Icon />
            {name}
          </button>
        ))}
      </nav>
      <div className="utilities">
        <div role="group" aria-label="World controls" className="glass controls">
          <button
            onClick={toggle}
            title={sound ? "Mute" : "Enable sound"}
            aria-pressed={sound}
            aria-label="Sound"
          >
            {sound ? <AudioLines /> : <VolumeX />}
          </button>
          <button
            onClick={theme}
            title={night ? "Day mode" : "Night mode"}
            aria-pressed={night}
            aria-label="Night mode"
          >
            {night ? <Sun /> : <Moon />}
          </button>
          <button onClick={settings} aria-label="World settings" title="World settings">
            <Settings2 />
          </button>
        </div>
        <a
          className="button github"
          aria-label="GitHub repository"
          href={repo}
          target="_blank"
          rel="noreferrer"
        >
          <Github />
          <span>GitHub</span>
        </a>
      </div>
    </header>
  );
}
