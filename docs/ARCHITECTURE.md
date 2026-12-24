# Microsoftic Universe architecture

## Static multipage delivery

TypeScript compiles to native browser modules in `dist/assets`. The Node builder renders `public/template.html` with each fragment in `public/pages`, creating four physical `.html` pages. There is no client-side router or SPA fallback, so direct GitHub Pages navigation works. Core content and navigation exist in the delivered HTML, even without JavaScript.

The builder creates static page context in the Agent pane, a sitemap, robots directives, `llms.txt`, and an unavailable project-snapshot placeholder. It does not silently request GitHub during local builds or tests.

## Brand assets and social metadata

`public/brand` contains original four-horizon compass artwork: a four-kite vector mark, raster icon and Universe wordmark, touch/raster favicons, and a 1200 × 630 PNG social cover. The vector is used in navigation, 3D overlays, and About; `public/favicon.svg` embeds the same geometry in a background tile. The approved orbital cover composition retains its headline with the new emblem. About exposes downloads.

`public/icons/fluent.svg` vendors Microsoft's MIT-licensed Desktop, Code, and Grid Fluent UI System Icons as external SVG symbols. Original paths are retained with `currentColor` fills. Attribution and the complete license ship at `icons/LICENSE.txt`; these are design icons, not product logos.

The shared template includes per-page Open Graph and large-image card metadata with canonical absolute URLs, image dimensions, content type, and alternative text. These are rendered into static HTML for crawlers without JavaScript; all pages share the same cover. Tests verify actual PNG dimensions against the published metadata and check the page-specific canonical URLs and titles.

About describes Microsoftic's independent team and complementary Microsoft-ecosystem tooling without inventing member biographies or official affiliation. Its team description and disclaimer flow into Agent mode through the same page-fragment conversion.

## Project data

`discovery.ts` fetches all pages of the public organization repository API with per-request timeouts. It filters on `has_pages`, rejects explicitly private repositories, and excludes the organization site itself. GitHub-provided descriptions are inserted with `textContent`. Repository and default website links are constructed from encoded repository names. Custom domains have an explicit maintainer mapping.

The same discovery function powers the server-side snapshot step. GitHub Actions authenticates only the snapshot fetch with its scoped token and publishes JSON plus a project appendix in `llms.txt`. Nothing containing credentials is written to the site. Hourly scheduling is eventual, not a latency guarantee.

At runtime, a failed live query triggers a same-origin snapshot request. Snapshot fields, timestamps, and link protocols are validated before use. The UI explicitly reports fallback data and generation time. If both sources fail, an error and retry control remain visible. Refresh failure retains an already-loaded catalog but reports that it is previous data. A successful empty live response replaces older data.

## Views and preferences

The header selects theme and Human/Agent mode. Valid explicit mode query parameters override stored preferences. Static Agent context is generated from the same controlled page fragments and enriched with the full discovered catalog, source, and timestamps. Copy uses the Clipboard API with a visible failure state; export uses a temporary JSON Blob URL.

Local-storage access is isolated in `Preferences` and catches storage-access failures only, reporting non-persistence visibly. It never stores messages or credentials. Mode and theme controls apply immediately even when storage is denied.

## 3D worlds, motion, and navigation

`universe.ts` owns typed world definitions and their actual destinations. `?world=` initializes the lab selection, validated against own keys; unknown values fall back to Microsoftic. Selection updates the accessible buttons, detail panel, URL, and a world-change event. The builder includes every world's description and destination in static Agent context using these same definitions.

`scene.ts` initializes each `canvas[data-universe-scene]` separately. Microsoftic uses a Fibonacci sphere, Workspace a double helix, and Design a wavy dimensional grid. Nearby vertices are connected, rotated, and perspective-projected onto responsive, device-pixel-scaled 2D canvases. Orbit rings share the projection. Lab sliders change speed, density, and scale while preserving the selected world. Project orbit links come from the normal discovered catalog, with visible loading/failure states.

`motion.ts` controls a persisted global pause setting; system reduced motion takes priority and disables the global resume button with an explanation. Passive scroll/resize events coalesce through one requested frame, computing clamped journey progress. Progress drives actual canvas camera yaw/pitch/scale and layered CSS perspective transforms. There is no perpetual scroll polling loop. Pausing resets the journey to a static composition and removes its long sticky space. Scenes' independent animation loops stop offscreen (IntersectionObserver), in hidden tabs, in Agent mode, and when locally or globally paused. Local playback buttons explain global pause instead of offering a nonfunctional resume. Manual manipulation remains available.

`guide.ts` is an original deterministic command guide, not an LLM integration. Supported commands select local UI actions, filter known projects, or offer explicit navigation links. Unsupported inputs produce command help rather than invented answers. All messages are browser-local text.

## Verification

`npm test` compiles the browser code, builds the physical routes, and runs Node tests covering pagination/filtering, snapshot fallback and invalid data, search/sort, supported commands, denied storage, perspective geometry, and generated links. Live API and browser checks are separate from these deterministic tests. GitHub Actions deploys only from `main` after tests and snapshot generation succeed.
