# Microsoftic Universe

A multipage home for public Microsoftic projects at **https://microsoftic.github.io/**. One independent universe within a creative Multiverse: scroll-linked 3D scenes, three explorable worlds, three themes, Human/Agent reading modes, and automatic project discovery.

## Explore

| Page | What it does |
| --- | --- |
| Overview (`index.html`) | Interactive 3D hero, a scroll-linked parallax journey, and the first three directory entries alphabetically |
| Projects (`projects.html`) | All discovered sites, description search, alphabetical/recently-updated sorting, and manual refresh |
| Multiverse lab (`lab.html`) | Switch between spherical Microsoftic, double-helix Workspace, and dimensional-grid Design worlds; rotate, pause, tune geometry, and follow real project/design links |
| About (`about.html`) | The independent Microsoftic team, Microsoft-ecosystem focus, downloadable brand assets, and discovery/privacy notes |

## Brand identity and sharing

Microsoftic is an independent team building useful features and workflows around Microsoft products and platforms. About introduces that purpose, highlights the public WSL Desktop project, and clearly states that Microsoftic is not affiliated with, sponsored by, or endorsed by Microsoft. No individual team members or partnership claims are invented.

The original **four-horizon compass** uses four offset kite-shaped panels in azure, turquoise, violet, and copper around an open center. Its silhouette is deliberately different from Microsoft's upright four-square window. The logo pairs it with the Microsoftic Universe wordmark; the header, footer, favicons, About panel, and updated orbital social cover share the identity. Original artwork is not a guarantee of trademark clearance.

The desktop, code, and grid symbols are Microsoft's **Fluent UI System Icons**, not Microsoft product logos. They are vendored locally in [`public/icons/fluent.svg`](public/icons/fluent.svg), with exact upstream path geometry and `currentColor` fills. See the [upstream project](https://github.com/microsoft/fluentui-system-icons) and included [MIT license and attribution](public/icons/LICENSE.txt). Their use does not imply affiliation.

| Asset | Dimensions / purpose |
| --- | --- |
| [`public/brand/mark.svg`](public/brand/mark.svg) | Scalable simplified vector mark; transparent background |
| [`public/brand/icon.png`](public/brand/icon.png) | 512 × 512 icon artwork |
| [`public/brand/logo.png`](public/brand/logo.png) | 1008 × 280 horizontal logo |
| [`public/brand/og.png`](public/brand/og.png) | 1200 × 630 social-sharing cover |
| [`public/brand/apple-touch-icon.png`](public/brand/apple-touch-icon.png) | 180 × 180 touch icon |
| [`public/brand/favicon-32.png`](public/brand/favicon-32.png) | 32 × 32 raster favicon |
| [`public/favicon.svg`](public/favicon.svg) | Self-contained scalable favicon |

These are intentional source assets, not disposable build artifacts. The About page provides download links. Raster artwork and the simplified vector mark share the same compass concept; the vector is optimized for small UI use.

Every built page includes its own Open Graph title, description, canonical URL, large-image card metadata, image alt text, and the shared absolute OG image URL. Social previews work after the site and assets are deployed publicly; external platforms may cache earlier previews. The static build copies the ready-to-use artwork without an image service or new build dependency.

## Themes and motion

Choose **Midnight**, **Porcelain** (light), or **Aurora** in the header or the lab. Theme, mode, and global motion preferences are saved in local storage, not sent to a service. If storage is blocked, the page still works and reports that preferences cannot be saved.

Scenes use actual 3D coordinates and perspective projection onto canvases, not pre-rendered video. Drag to rotate. Scrolling the Overview journey changes the actual camera angle and scale while CSS 3D layers move at different depths. The header's **Pause animations** control stops automatic and scroll-linked motion globally; scenes also have local pause controls. System reduced motion always takes priority and removes the long sticky journey. Manual dragging and sliders still work. Animation stops offscreen, in background tabs, and in Agent mode. No WebGL or graphics dependency is needed.

The **Multiverse** is our creative navigation concept, not a Microsoft product: Microsoftic links to our directory, Workspace to WSL Desktop, and Design to Fluent UI System Icons. Share a selected world with `lab.html?world=microsoftic`, `?world=workspace`, or `?world=fluent`. Invalid values open the home universe. The live project orbit uses discovered public Pages sites, never fictional sample projects.

## Human and Agent modes

- **Human:** visual pages, interactive scene, directory, and the local guide.
- **Agent:** page content as plain Markdown, current project metadata, a copy-context action, and a JSON download.
- Explicit `?mode=agent` or `?mode=human` overrides the saved preference. Mode is not inferred from user-agent strings.
- [`llms.txt`](https://microsoftic.github.io/llms.txt) and [`api/projects.json`](https://microsoftic.github.io/api/projects.json) are static resources for clients that do not execute JavaScript. After the snapshot step, `llms.txt` also includes the discovered projects.

## Universe navigator

An original, command-based assistant. Open it using the corner button or **Ctrl/⌘ K**. It is not generative AI, a fictional-character recreation, or a celebrity impersonation. No messages leave the browser.

Supported commands:

```text
find wsl
search container
theme midnight
theme porcelain
theme aurora
agent mode
human mode
projects
lab
universe
multiverse
about
home
help
```

Project matches link directly to their websites. Navigation commands provide an explicit link rather than unexpectedly navigating away.

## Automatic project discovery

1. Enable and deploy GitHub Pages in a **public** repository owned by `microsoftic`.
2. The browser requests every page of GitHub's public organization repository listing, includes repositories where `has_pages` is true, and excludes this directory.
3. Newly enabled sites appear on the next visit or when **Refresh** is selected. There is no manual project list to maintain.
4. An hourly GitHub Actions workflow also builds a public, timestamped JSON snapshot. If the live API is unavailable or rate-limited, the interface explicitly shows the snapshot and its age. If neither source works, a visible error and retry control are shown.

GitHub schedules can be delayed; scheduled workflows only run from the default branch and may be disabled in inactive public repositories. Live browser discovery still works without the scheduled snapshot.

**Important:** this directory does not enable Pages, publish another repository, verify deployment health, or expose private repositories. GitHub's `has_pages` flag means Pages is enabled, not that a successful deployment exists.

Default links are `https://microsoftic.github.io/<repository-name>/`. For custom-domain exceptions, configure `customDomains` in `src/discovery.ts`. The public repository listing cannot reliably identify a Pages custom domain; the repository homepage may point to something else. A redirect at the default Pages address may already handle your custom domain.

## Develop

Requires **Node.js 20+** and npm.

```powershell
npm ci
npm start
```

Open **http://127.0.0.1:8080/**. Stop the local server with Ctrl+C. Source changes require rebuilding/restarting; this is a minimal static preview, not a hot-reload server.

If that port is in use, set `$env:PORT = "8097"` before starting and open that port instead.

```powershell
npm run typecheck
npm test
npm run build
npm run snapshot
```

`npm test` builds all pages and runs the discovery, snapshot, search, guide-command, preference, 3D geometry, and published-route regressions. `npm run snapshot` is an optional **network** step after building and must succeed before publishing the fallback snapshot. Tests themselves use mocked API responses and do not require GitHub access. A normal build deliberately writes an unavailable placeholder snapshot (`generatedAt: null`), never fabricated project data.

On machines that require the Microsoft npm mirror:

```powershell
npm ci --registry=https://packagefeedproxy.microsoft.io/npm/
```

## Publish to GitHub Pages

Origin: **https://github.com/microsoftic/microsoftic.github.io**.

1. Develop on `dev`, then promote the verified changes to `main`.
2. Push `main` and select **Settings → Pages → Source: GitHub Actions**.
3. If necessary, run **Actions → Deploy organization site → Run workflow** on `main` after enabling Pages.
4. Approve the `github-pages` environment if your organization requires it.

The workflow builds and tests on pull requests, then builds, refreshes the snapshot, and deploys on `main` pushes, manual runs on `main`, and the hourly schedule. A failed discovery/snapshot job fails visibly instead of publishing an empty replacement catalog.

The workflow's normal `GITHUB_TOKEN` is sufficient; it is used only server-side for public repository discovery. **Never add tokens to browser code, HTML, or committed data.** Generated content contains only public metadata.

## Structure

| Path | Purpose |
| --- | --- |
| `public/template.html` | Shared accessible shell and Human/Agent controls |
| `public/pages/` | Four pages of static HTML content |
| `public/style.css` | Responsive layouts and theme variables |
| `src/app.ts` | Preferences, discovery rendering, Agent exports, page wiring |
| `src/discovery.ts` | Paginated public API discovery and validated snapshot fallback |
| `src/scene.ts` | Three-dimensional geometry, projection, motion, and lab controls |
| `src/motion.ts` | Global motion preference, reduced motion, and frame-coalesced scroll progress |
| `src/universe.ts` | Typed worlds, shareable selections, destinations, and world-switch events |
| `src/guide.ts` | Universe navigator command parsing and guide UI |
| `scripts/build.mjs` | Generates physical HTML routes, static agent text, and discovery placeholder |
| `scripts/snapshot.mjs` | Publishes public metadata to JSON and `llms.txt` |
| `tests/` | Focused automated regressions |
| `dist/` | Generated static site; ignored by Git |

Generated output in `dist/` is disposable; `npm run build` recreates it. Dependencies, coverage, caches, logs, and local `.env` files are also ignored. Keep `package-lock.json` committed so installs remain reproducible.

See [architecture notes](docs/ARCHITECTURE.md) for data flow and implementation details.

## Privacy and accessibility

No analytics, chat backend, external fonts, trackers, or login. GitHub receives public API requests; hosting services may retain normal access logs. Preferences stay in local storage. All project strings are rendered as text, not injected as HTML. The guide supports native dialog keyboard behavior, the pages provide skip navigation and labeled controls, and motion can be paused.
