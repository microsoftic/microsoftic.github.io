# Microsoftic connected experience architecture

## Static multipage delivery

TypeScript compiles to native browser modules in `dist/assets`. The builder renders the shared template and four fragments to physical `.html` routes defined in `site.ts`. All direct GitHub Pages URLs work without an SPA fallback; core content, the section index, and navigation exist without JavaScript.

`navigation.ts` progressively intercepts only ordinary same-origin links to these four routes. It fetches and validates the next HTML document, replaces only main content, updates page-specific metadata and browser history, and focuses the requested section. The header, footer, canvas, scene state, preferences, guide, and discovered catalog remain alive. Delegated page controls are installed once. Newer navigations abort older requests; failures notify and perform ordinary navigation. Popstate restores the prior route and position. Downloads, external links, and modified clicks retain native behavior.

The builder creates static page context in the Agent pane, a sitemap, robots directives, `llms.txt`, and an unavailable project-snapshot placeholder. It does not silently request GitHub during local builds or tests.

## Brand assets and social metadata

`public/brand` contains a dimensional glass-gradient four-horizon compass, a Microsoftic / Ideas into impact wordmark, favicons, and a 1200 × 630 social cover carrying the team's Intelligence, made useful positioning. SVG layouts reference the colocated mark; PNG exports are standalone. About intentionally contains no logo/OG gallery or download controls. Social metadata still points to the PNG cover.

`public/icons/fluent.svg` vendors Microsoft's MIT-licensed Desktop, Code, and Grid Fluent UI System Icons as external SVG symbols. Original paths are retained with `currentColor` fills. Attribution and the complete license ship at `icons/LICENSE.txt`; these are design icons, not product logos.

The shared template includes per-page Open Graph and large-image card metadata with canonical absolute URLs, image dimensions, content type, and alternative text. These are rendered into static HTML for crawlers without JavaScript; all pages share the same cover. Tests verify actual PNG dimensions against the published metadata and check the page-specific canonical URLs and titles.

The team narrative centers on AI applications, solutions, products, SDKs, and tools, distinguishing focus and ambition from actual releases. WSL Desktop is a concrete public example; there are no invented products, biographies, customers, or partnerships. Purpose and the independence disclaimer flow into Agent mode through the same fragments.

## Project data

`discovery.ts` fetches all pages of the public organization repository API with per-request timeouts. It filters on `has_pages`, rejects explicitly private repositories, and excludes the organization site itself. GitHub-provided descriptions are inserted with `textContent`. Repository and default website links are constructed from encoded repository names. Custom domains have an explicit maintainer mapping.

The same discovery function powers the server-side snapshot step. GitHub Actions authenticates only the snapshot fetch with its scoped token and publishes JSON plus a project appendix in `llms.txt`. Nothing containing credentials is written to the site. Hourly scheduling is eventual, not a latency guarantee.

At runtime, a failed live query triggers a same-origin snapshot request. Snapshot fields, timestamps, and link protocols are validated before use. The UI explicitly reports fallback data and generation time. If both sources fail, an error and retry control remain visible. Refresh failure retains an already-loaded catalog but reports that it is previous data. A successful empty live response replaces older data.

## Views and preferences

The header selects theme and Human/Agent mode. Valid explicit mode query parameters override stored preferences. Static Agent context is generated from the same controlled page fragments and enriched with the full discovered catalog, source, and timestamps. Copy uses the Clipboard API with a visible failure state; export uses a temporary JSON Blob URL.

Local-storage access is isolated in `Preferences` and catches storage-access failures only, reporting non-persistence visibly. It never stores messages or credentials. Mode and theme controls apply immediately even when storage is denied.

## One continuous semantic network

The builder extracts section/article `id` and `data-map-label` attributes into a validated, duplicate-checked map embedded as JSON in every route. The Connections text index and machine-readable content use the same section list. A newly labeled section needs no hand-maintained node entry.

`network.ts` combines every section with every discovered project, deduplicating by stable identifier. `pointForNode` deterministically maps identifiers onto 3D coordinates so new projects do not move existing nodes. There are no decorative point records or synthetic products. The existing live/snapshot pipeline remains the source of project data; search only filters cards, not the global map.

`scene.ts` initializes one fixed canvas and projects its connected edges, orbital lines, and real HTML anchor nodes. Anchor destinations work with or without enhanced navigation. Hover and keyboard focus hold ambient motion for stable targets. Active-section changes calculate yaw and pitch from the node's actual coordinates, then interpolate over the shortest angle to bring it to the front above the brand icon. A gentle ambient orbit keeps that destination legible. Paused motion preserves the camera instead of recentering it as sections change. Node labels use textContent. A Canvas2D failure reports visibly while the static section/project links remain usable.

The same scene element is moved into a native modal dialog for expanded exploration, then returned without recreation. Compact layouts leave the background inert and aria-hidden outside that dialog, preventing accidental interception or invisible tab stops. The map has ordinary anchor semantics, native Escape/focus behavior, and a static alternative index.

`motion.ts` coalesces scroll/resize/content-size events through one requested frame. Alongside document-wide progress, each labeled section receives a clamped viewport-relative offset and heading opacity. Only child content is transformed, keeping section geometry stable for measurement. Headings, copy, and eyebrows travel at different rates; no content is hidden pending JavaScript or an observer. The current section drives camera tracking. Global pause and system reduced motion disable section transforms and opacity changes as well as automatic/scroll-linked camera motion; hidden tabs and Agent mode stop the loop. There is no scroll hijacking or snapping. Scene state and slider values survive internal navigation; fresh controls are synchronized on page change.

Theme variables define blue Midnight glass, frosted Porcelain, and cyan/violet Aurora. System typography, translucent sticky navigation, rounded surfaces, hairline highlights, and gradient controls implement Microsoftic's own Windows/iOS-inspired design. Backdrop blur is progressive enhancement over readable tinted backgrounds.

`guide.ts` is an original deterministic command guide, not an LLM integration. Supported commands select local UI actions, filter known projects, or offer explicit navigation links. Unsupported inputs produce command help rather than invented answers. All messages are browser-local text.

## Verification

`npm test` compiles the browser code, builds the physical routes, and runs Node tests covering pagination/filtering, snapshot fallback and invalid data, search/sort, supported commands, denied storage, perspective geometry, and generated links. Live API and browser checks are separate from these deterministic tests. GitHub Actions deploys only from `main` after tests and snapshot generation succeed.
