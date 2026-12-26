import { asset } from "../asset.js";
import { useState } from "react";
import { Check, Copy, Download, ExternalLink } from "lucide-react";
import { repo } from "./TopBar.js";
import { Panel } from "../panels/RightPanel.js";

const commands = ["git clone " + repo + ".git", "cd TaleSauce", "npm ci", "cp .env.example .env"].join("\n");
export function Onboarding({ close }: { close: () => void }) {
  const [copied, setCopied] = useState("");
  return (
    <Panel title="Run locally" close={close}>
      <div className="guide">
        <img width="46" src={asset("favicon.svg")} alt="" />
        <h2>Run TaleSauce locally</h2>
        <p>
          You’re exploring a scripted demo. To give your agents real tasks, start the local server with Node.js
          22 or newer.
        </p>
        <div className="code">
          <pre>{commands}</pre>
          <button
            aria-label="Copy commands"
            title="Copy commands"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(commands);
                setCopied("Copied");
              } catch {
                setCopied("Select the commands to copy them manually.");
              }
            }}
          >
            {copied === "Copied" ? <Check /> : <Copy />}
          </button>
        </div>
        <small role="status">{copied}</small>
        <h3>Connect a provider</h3>
        <p>
          Edit <code>.env</code> to enable OpenClaw, Claude Code, Codex CLI or Cursor CLI. For example, if you
          already use Codex, set <code>CODEX_ENABLED=true</code>.
        </p>
        <p>
          Run <code>npm run dev</code> and open the local address printed by Vite. For coding agents, set the
          working directory in agent settings.
        </p>
        <a className="button" href={repo + "#setup"} target="_blank" rel="noreferrer">
          Setup guide <ExternalLink />
        </a>
        {import.meta.env.PROD && import.meta.env.MODE === "showcase" && location.protocol !== "file:" && (
          <a className="download" href="./TaleSauce.html" download="TaleSauce.html">
            <Download /> Save the offline demo
          </a>
        )}
      </div>
    </Panel>
  );
}
