# TaleSauce on GitHub Pages

The [landing page](index.html) introduces the project at [charanbandi.github.io/TaleSauce](https://charanbandi.github.io/TaleSauce/). Its [styles](styles.css) and [interactions](main.js) load locally. The **Try the demo** link opens `demo.html`, a static build of the [React and Three.js app](../packages/web). No model account or server is involved.

## Preview the site

Use Node.js 22 or 24 with npm. From the repository root, run

```sh
npm ci
npm run build:pages
```

Open `packages/web/dist-pages/index.html` in a browser. When you open the page from disk, its demo links launch the bundled `TaleSauce.html`. When served over HTTP, they use the faster, split JavaScript build. The deployment artifact has its own local fonts, artwork, and audio.

To edit the landing page without rebuilding, open `site/index.html` directly after the first build. Run `npm run export` after changing the app to refresh the offline demo at the repository root. Run `npm run demo` for live editing of the interactive app.

## Walkthrough screenshots

The three source previews in `site/media` combine snapshots of the actual interface with software renders of its 3D models. The [build script](build.mjs) includes them so the tour works without Chrome. The [homepage check](check-home.mjs) validates both local and hosted links, scene selection, theme changes and setup commands.

With Chrome installed, run `npm run check:pages` after building. The [browser check](check-pages.mjs) loads the artifact at the project prefix, captures the current WebGL demo at 1152 × 756, and switches the built walkthrough to those PNGs. The captures are in `packages/web/dist-pages/media/`. The script also checks narrow layouts, night mode, the GPU fallback, task approval and the setup guide. Any WebSocket or unexpected network request fails the check.

| Demo link | Starting point |
| --- | --- |
| `demo.html` | Both islands with four characters |
| `demo.html?example=question` | Willow asks what to plant |
| `demo.html?example=approval` | Kai requests permission to run sample tests |
| `demo.html?night=1` | The islands after dark |

## Publishing

Set the repository’s Pages source to **GitHub Actions**. The [workflow](../.github/workflows/deploy-pages.yml) tests pull requests. A successful push to `main` or a manual run on `main` publishes only `packages/web/dist-pages/`. The server, its database and the root environment file stay out of that folder.

Forks should change the GitHub and social preview URLs in the two HTML entries, the project links in the root README, and the repository constant in `TopBar.tsx`.
