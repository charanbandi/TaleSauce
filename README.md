[![TaleSauce, a voxel farm and office connected by a footbridge](assets/preview.png)](https://charanbandi.github.io/TaleSauce/)

# TaleSauce

**Watch your AI agents work in a tiny 3D world.** Each agent has a character, a conversation, and a place to work. Open a chat to assign a task. When someone needs an answer or a tool approval, their character steps forward and waves.

[Project page](https://charanbandi.github.io/TaleSauce/) · [Try the demo](https://charanbandi.github.io/TaleSauce/demo.html) · [Connect your agents](#setup) · [How it works](#how-it-works)

## Try a task

| [Answer Willow’s question](https://charanbandi.github.io/TaleSauce/demo.html?example=question) | [Review Kai’s command](https://charanbandi.github.io/TaleSauce/demo.html?example=approval) |
| --- | --- |
| [![Willow and Rex beside the vegetable garden](media/farm-question.webp)](https://charanbandi.github.io/TaleSauce/demo.html?example=question) | [![Kai and Cass at the office](media/office-approval.webp)](https://charanbandi.github.io/TaleSauce/demo.html?example=approval) |
| Choose what goes in the last sunny row. Willow takes your answer back to the garden. | Check the proposed test command. Allow or deny it and see how Kai responds. |

The demo uses scripted examples and makes no provider calls. It runs entirely in your browser. Open **World settings → Restart demo** to reset the crew.

Drag to rotate the islands or [visit at night](https://charanbandi.github.io/TaleSauce/demo.html?night=1). Choose **Hide controls** next to the zoom buttons for a clear view. Press **Esc** or tap the corner button to bring them back.

### Try the demo from source

Use Node.js 22 or 24 with npm. From the repository root, run

```sh
npm ci
npm run demo
```

Open the address printed by Vite.

### Take the demo offline

Choose **Save offline demo** in the homepage footer. To build it from source, run `npm run export` after installing dependencies.

Double-click **TaleSauce.html** at the top of the repository or copy that one file to another computer. It opens in a browser without a server or API key. The export includes the scene, fonts, fallback art, sound effects, and 24-second ambient loops. The web app keeps the original, longer recordings.

Edit the [homepage](site/index.html) and [app entry](packages/web/index.html) separately. The app and the export share [the interface](packages/web/src/App.tsx) and [styles](packages/web/src/styles.css). Rebuild the export after editing those files.

## Setup

The local app connects up to six agents to a Fastify server on your machine. Start with a trusted project directory. A coding agent can read or change files according to its provider's permissions.

```sh
git clone https://github.com/charanbandi/TaleSauce.git
cd TaleSauce
npm ci
cp -n .env.example .env
```

If you already have a root `.env`, edit it in place. Enable at least one provider, then run `npm run dev` and open [localhost:5173](http://localhost:5173). Restart the server after changing the environment.

| Provider | What to put in the root `.env` | What you need |
| --- | --- | --- |
| OpenClaw | `OPENCLAW_API_URL`, `OPENCLAW_API_KEY` and optionally `OPENCLAW_TASK_MODEL` | A streaming, OpenAI-compatible chat completions endpoint |
| Claude Code | `CLAUDE_CODE_ENABLED=true` or `ANTHROPIC_API_KEY` | A local Claude login or API key. The SDK can request tool approval in chat. |
| Codex CLI | `CODEX_ENABLED=true` | An authenticated `codex` executable on your PATH |
| Cursor CLI | `CURSOR_ENABLED=true` | An authenticated `cursor-agent` executable on your PATH |

When one provider is available, TaleSauce creates a starter agent in an empty database. With several providers, set `DEFAULT_BRAIN` to `openclaw`, `claudecode`, `codex`, or `cursor`, or use **+** to choose one. With none enabled, the demo opens automatically. You can also append `?demo` to explore it independently.

**Before a coding task**, open the agent’s settings and enter the absolute path to an existing project folder. You can optionally supply a session ID to resume work. Codex and Cursor run through their own CLIs and do not show the Claude approval card. Check the CLI’s permissions before assigning work.

**Local data.** The database defaults to `packages/server/talesauce.sqlite` under the npm scripts. It stores agent settings, recent conversations, and world preferences. The UI shows the latest 50 messages per agent. Deleting an agent deletes its saved chat. Keep the local API private and keep credentials out of Git. Model requests follow the provider you configure.

## How it works

| Component | Responsibility |
| --- | --- |
| [Three.js scene](packages/web/src/game) | Builds both islands from instanced blocks. A single orthographic camera positions the scenery, moving characters, and clickable labels. |
| [React client](packages/web/src/App.tsx) | Renders the crew dock and chat, handles keyboard controls and reduced motion, and falls back to illustrated islands without WebGL 2. |
| [Orchestrator](packages/server/src/orchestrator.ts) | Owns each agent’s state and pending tool requests. A reconnect restores recent messages, active streams, and unresolved approvals. |
| [Provider adapters](packages/server/src/brains) | Normalize streaming HTTP, Claude SDK events and CLI output into the same task lifecycle. |
| [Shared protocol](packages/shared/src) | Defines the TypeScript contracts used by the browser and server. |

The [full scene render](media/hero.png) shows both islands. The app and GitHub Pages use the same renderer. The [demo adapter](packages/web/src/net/demo.ts) feeds the same client state transitions as the live server, which lets visitors try conversations and tool approvals without a backend.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Build the shared contract and start the local server and Vite |
| `npm test` | Run Vitest across all three workspaces |
| `npm run build` | Type-check and build the shared package, server and web client |
| `npm run build:pages` | Build and check the homepage, demo, and offline download under `packages/web/dist-pages/` |
| `npm run check:pages` | Capture the walkthrough screenshots and test the built site with Chrome |
| `npm run export` | Build and check the standalone `TaleSauce.html` |

The [Pages workflow](.github/workflows/deploy-pages.yml) tests pull requests and publishes verified builds from `main`. See the [deployment notes](site/README.md).

TaleSauce is a non-commercial portfolio project. See [credits and asset licenses](LICENSES.md).
