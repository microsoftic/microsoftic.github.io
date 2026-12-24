# Organization observatory architecture

## Static multipage delivery

TypeScript compiles to native browser modules in `dist/assets`. The Node builder renders `public/template.html` with each fragment in `public/pages`, creating four physical `.html` pages. There is no client-side router or SPA fallback, so direct GitHub Pages navigation works. Core content and navigation exist in the delivered HTML, even without JavaScript.

The builder creates static page context in the Agent pane, a sitemap, robots directives, `llms.txt`, and an unavailable project-snapshot placeholder. It does not silently request GitHub during local builds or tests.

## Brand assets and social metadata

`public/brand` contains committed artwork: an original folded-portal vector mark, raster icon and logo, touch/raster favicons, and a 1200 × 630 PNG social cover. The simplified vector mark is used in shared navigation and the About identity panel, while `public/favicon.svg` embeds the same geometry in a self-contained background tile. The About page exposes the logo, icon, and OG cover with download links.

The shared template includes per-page Open Graph and large-image card metadata with canonical absolute URLs, image dimensions, content type, and alternative text. These are rendered into static HTML for crawlers without JavaScript; all pages share the same cover. Tests verify actual PNG dimensions against the published metadata and check the page-specific canonical URLs and titles.

About describes Microsoftic's independent team and complementary Microsoft-ecosystem tooling without inventing member biographies or official affiliation. Its team description and disclaimer flow into Agent mode through the same page-fragment conversion.

## Project data

`discovery.ts` fetches all pages of the public organization repository API with per-request timeouts. It filters on `has_pages`, rejects explicitly private repositories, and excludes the organization site itself. GitHub-provided descriptions are inserted with `textContent`. Repository and default website links are constructed from encoded repository names. Custom domains have an explicit maintainer mapping.

The same discovery function powers the server-side snapshot step. GitHub Actions authenticates only the snapshot fetch with its scoped token and publishes JSON plus a project appendix in `llms.txt`. Nothing containing credentials is written to the site. Hourly scheduling is eventual, not a latency guarantee.

At runtime, a failed live query triggers a same-origin snapshot request. Snapshot fields, timestamps, and link protocols are validated before use. The UI explicitly reports fallback data and generation time. If both sources fail, an error and retry control remain visible. Refresh failure retains an already-loaded catalog but reports that it is previous data. A successful empty live response replaces older data.

## Views and preferences

The header selects theme and Human/Agent mode. Valid explicit mode query parameters override stored preferences. Static Agent context is generated from the same controlled page fragments and enriched with the full discovered catalog, source, and timestamps. Copy uses the Clipboard API with a visible failure state; export uses a temporary JSON Blob URL.

Local-storage access is isolated in `Preferences` and catches storage-access failures only, reporting non-persistence visibly. It never stores messages or credentials. Mode and theme controls apply immediately even when storage is denied.

## 3D scene and ATLAS

`scene.ts` constructs a Fibonacci sphere in three dimensions, connects nearby vertices, rotates its coordinates, and projects depth onto a responsive, device-pixel-scaled 2D canvas. Orbit rings use the same projection. It uses no pre-rendered imagery or external graphics library. A requestAnimationFrame loop is stopped for paused state, background tabs, and Agent mode; reduced-motion users start paused. Lab sliders change speed, point density, and perspective scale.

`guide.ts` is an original deterministic command guide, not an LLM integration. Supported commands select local UI actions, filter known projects, or offer explicit navigation links. Unsupported inputs produce command help rather than invented answers. All messages are browser-local text.

## Verification

`npm test` compiles the browser code, builds the physical routes, and runs Node tests covering pagination/filtering, snapshot fallback and invalid data, search/sort, supported commands, denied storage, perspective geometry, and generated links. Live API and browser checks are separate from these deterministic tests. GitHub Actions deploys only from `main` after tests and snapshot generation succeed.
