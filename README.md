# Microsoftic / Intelligence, made useful

The home of an independent team building **AI applications, solutions, products, SDKs, and relevant developer tools**, with a Microsoft-ecosystem focus. Our ambition is to close the distance between what intelligence makes possible and what people can actually use. The site at **https://microsoftic.github.io/** connects that purpose with real public projects.

The content distinguishes long-term direction from released work: capability areas are not a fabricated product portfolio. The directory reflects actual public Pages-enabled repositories.

## Explore

| Page | What it does |
| --- | --- |
| Overview (`index.html`) | Purpose, big-picture vision, four capability areas, building principles, and the first three discovered projects |
| Projects (`projects.html`) | All discovered sites, description search, alphabetical/recently-updated sorting, and manual refresh |
| Connections (`lab.html`) | Accessible section index, how the shared map works, motion/perspective controls, and themes |
| Team & vision (`about.html`) | Team purpose, long-term ambition, AI/developer focus, principles, contribution paths, discovery, and privacy; no artwork gallery |

## Brand identity and sharing

Microsoftic builds toward connected AI experiences and reusable foundations around Microsoft products and platforms. About highlights our actual public WSL Desktop project and clearly states that Microsoftic is not affiliated with, sponsored by, or endorsed by Microsoft. No member biographies, customers, partnerships, release counts, or SDK launches are invented.

The original **four-horizon compass** uses four offset kite-shaped panels in azure, turquoise, violet, and rose around an open center. A beveled blue glass tile, dimensional shadows, and luminous gradients give the icon its own app-like identity, distinct from Microsoft's upright four-square window. The wordmark reads **Microsoftic / Ideas into impact** and the social cover says **Intelligence, made useful**. Original artwork is not a guarantee of trademark clearance.

The desktop, code, and grid symbols are Microsoft's **Fluent UI System Icons**, not Microsoft product logos. They are vendored locally in [`public/icons/fluent.svg`](public/icons/fluent.svg), with exact upstream path geometry and `currentColor` fills. See the [upstream project](https://github.com/microsoft/fluentui-system-icons) and included [MIT license and attribution](public/icons/LICENSE.txt). Their use does not imply affiliation.

| Asset | Dimensions / purpose |
| --- | --- |
| [`public/brand/mark.svg`](public/brand/mark.svg) | Scalable glass-gradient app icon |
| [`public/brand/logo.svg`](public/brand/logo.svg), [`public/brand/og.svg`](public/brand/og.svg) | Editable vector layouts; keep alongside `mark.svg` |
| [`public/brand/icon.png`](public/brand/icon.png) | 512 × 512 icon artwork |
| [`public/brand/logo.png`](public/brand/logo.png) | 1008 × 280 horizontal logo |
| [`public/brand/og.png`](public/brand/og.png) | 1200 × 630 social-sharing cover |
| [`public/brand/apple-touch-icon.png`](public/brand/apple-touch-icon.png) | 180 × 180 touch icon |
| [`public/brand/favicon-32.png`](public/brand/favicon-32.png) | 32 × 32 raster favicon |
| [`public/favicon.svg`](public/favicon.svg) | Self-contained scalable favicon |

These are intentional source assets, not disposable build artifacts. Raster artwork is exported from the SVG layouts at the dimensions above; the small favicon uses simplified shading for legibility. The About page intentionally does not display logo/OG previews or download controls. The OG image remains available to social-sharing crawlers.

Every built page includes its own Open Graph title, description, canonical URL, large-image card metadata, image alt text, and the shared absolute OG image URL. Social previews work after the site and assets are deployed publicly; external platforms may cache earlier previews. The static build copies the ready-to-use artwork without an image service or new build dependency.

## Themes and motion

Choose **Midnight** (blue glass), **Porcelain** (frosted light), or **Aurora** (cyan/violet) in the header or Connections page. The original Microsoftic design combines Windows-inspired acrylic depth with iOS-inspired rounded glass surfaces, using system fonts, translucent navigation, soft lighting, and gradient controls rather than copying an operating-system interface. Theme, mode, and global motion preferences stay in local storage. If storage is blocked, the page still works and reports that settings cannot be saved.

**One persistent 3D network** accompanies the whole application, not separate boxed animations. Each section has its own scroll-linked travel: headings, eyebrows, and copy move at different depths as they enter the viewport. The camera turns toward the current section's actual point, bringing it to the front above the brand icon rather than only changing its label. Ambient orbit remains gentle so the current connection stays legible. Every point links to a real section or discovered project. Section nodes are generated from `id` and `data-map-label` on page fragments; add a labeled section and it joins the map automatically. Project nodes use the existing discovery catalog. Stable identifier-based positions prevent new projects from rearranging existing points.

Internal navigation progressively loads the four physical routes while preserving the same canvas, rotation, controls, theme, catalog, and navigator. Back/forward navigation and section links work; without JavaScript, the physical pages still load normally. A failed enhanced navigation explicitly falls back to a normal page load.

Hover/focus holds the map steady; drag its background to rotate. **Explore connections** opens the same scene in a native keyboard-accessible dialog. On small screens the background is quiet and noninteractive until opened, so it cannot block reading or scrolling. The Connections page also has a complete static text index.

The header's **Pause animations** control stops automatic orbit, camera tracking, and section parallax. System reduced motion takes priority. Text remains fully visible and untransformed in either paused state; the map caption explains why motion is paused. Manual dragging and perspective controls remain available. Animation stops in hidden tabs and Agent mode. There is no scroll hijacking, forced snapping, artificial density, WebGL, or graphics dependency.

## Human and Agent modes

- **Human:** visual pages, interactive scene, directory, and the local guide.
- **Agent:** page content as plain Markdown, current project metadata, a copy-context action, and a JSON download.
- Explicit `?mode=agent` or `?mode=human` overrides the saved preference. Mode is not inferred from user-agent strings.
- [`llms.txt`](https://microsoftic.github.io/llms.txt) and [`api/projects.json`](https://microsoftic.github.io/api/projects.json) are static resources for clients that do not execute JavaScript. After the snapshot step, `llms.txt` also includes the discovered projects.

## Microsoftic navigator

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
connections
vision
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
| `src/scene.ts` | One persistent 3D scene, semantic point links, dialog access, and perspective controls |
| `src/motion.ts` | Global motion preference, reduced motion, and frame-coalesced scroll progress |
| `src/network.ts` | Real section/project nodes and stable 3D positions |
| `src/navigation.ts` | Progressive internal navigation with ordinary-page fallback and browser history |
| `src/site.ts` | Shared route metadata |
| `src/guide.ts` | Microsoftic navigator command parsing and guide UI |
| `scripts/build.mjs` | Generates physical HTML routes, static agent text, and discovery placeholder |
| `scripts/snapshot.mjs` | Publishes public metadata to JSON and `llms.txt` |
| `tests/` | Focused automated regressions |
| `dist/` | Generated static site; ignored by Git |

Generated output in `dist/` is disposable; `npm run build` recreates it. Dependencies, coverage, caches, logs, and local `.env` files are also ignored. Keep `package-lock.json` committed so installs remain reproducible.

See [architecture notes](docs/ARCHITECTURE.md) for data flow and implementation details.

## Privacy and accessibility

No analytics, chat backend, external fonts, trackers, or login. GitHub receives public API requests; hosting services may retain normal access logs. Preferences stay in local storage. All project strings are rendered as text, not injected as HTML. The guide supports native dialog keyboard behavior, the pages provide skip navigation and labeled controls, and motion can be paused.
