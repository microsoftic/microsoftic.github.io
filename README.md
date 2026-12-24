# Microsoftic project directory

The organization website at <https://microsoftic.github.io/> lists public Microsoftic repositories with GitHub Pages enabled. It fetches GitHub's organization repository API whenever a visitor opens the site, so new project sites appear automatically without changes or redeployment here.

## Publishing

1. Push this repository to `microsoftic/microsoftic.github.io` on the `main` branch.
2. In that repository, select **Settings → Pages → Build and deployment → Source: GitHub Actions**. The first deployment may require an administrator to enable Pages and approve the `github-pages` environment.
3. Run **Actions → Deploy organization site → Run workflow** if the first push ran before Pages was enabled. Subsequent pushes to `main` deploy automatically.

Each project repository must independently enable and successfully deploy GitHub Pages. The directory discovers Pages-enabled repositories; it does not create, deploy, or verify those sites. Pages must be available under the organization's GitHub plan and settings.

By default, links use `https://microsoftic.github.io/<repository-name>/`. For a project with a different Pages address, add a repository-name-to-URL entry in `customDomains` in `src/discovery.ts` and redeploy. GitHub's public repository listing does not reliably expose the actual Pages custom domain, and the repository homepage field can point to an unrelated website.

## Local development

Requires Node.js 20 or later.

```powershell
npm ci
npm start
```

Open <http://127.0.0.1:8080/>. The local server fetches real public GitHub data; stop it with Ctrl+C.

```powershell
npm run typecheck
npm test
npm run build
```

The build produces a static site in `dist/`; it can be hosted on GitHub Pages without a backend. The workflow tests the build before deployment.

## How discovery works

- The browser requests `GET /orgs/microsoftic/repos?type=public&per_page=100`, following all result pages.
- Only repositories with `has_pages: true` are shown; the directory repository itself is excluded. Descriptions and repository links come from GitHub.
- GitHub's Pages flag means Pages is enabled, not that a deployment is healthy. A newly enabled or failed site may appear before it works.
- Requests are unauthenticated and subject to GitHub's per-IP rate limits. Errors are displayed with a retry button and a link to the organization. No token is stored in the browser or repository. Visitors need access to GitHub's API.
- This public directory must not list private repository details. GitHub Pages itself is publicly accessible.

## Project layout

| Path | Purpose |
| --- | --- |
| `public/` | HTML, styles, and favicon copied to the deployed site |
| `src/` | TypeScript discovery and interface |
| `tests/` | Discovery regression tests |
| `scripts/` | Build and local preview scripts |
| `.github/workflows/pages.yml` | GitHub Actions build and Pages deployment |

The site uses a Google Fonts stylesheet; browsers can fall back to system fonts if it is blocked.
