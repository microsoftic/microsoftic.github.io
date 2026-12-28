import assert from "node:assert/strict";
import test from "node:test";
import { discoverProjects, loadCatalog } from "../dist/assets/discovery.js";

function repo(name, hasPages = true) {
  return {
    name,
    description: `${name} description`,
    html_url: `https://github.com/microsoftic/${name}`,
    has_pages: hasPages,
    updated_at: "2026-01-01T00:00:00Z"
  };
}

test("discovers all pages, excludes the directory and repositories without Pages, and sorts", async () => {
  const first = [repo("z-project"), repo("microsoftic.github.io"), repo("unpublished", false)];
  while (first.length < 100) first.push(repo(`ignored-${first.length}`, false));
  const calls = [];
  const projects = await discoverProjects(async url => {
    calls.push(url);
    return Response.json(calls.length === 1 ? first : [repo("a project")]);
  });
  assert.equal(calls.length, 2);
  assert.match(calls[1], /page=2$/);
  assert.deepEqual(projects.map(project => project.name), ["a project", "z-project"]);
  assert.equal(projects[0].siteUrl, "https://microsoftic.github.io/a%20project/");
  assert.equal(projects[1].repositoryUrl, "https://github.com/microsoftic/z-project");
});

test("reports rate limits and malformed responses instead of showing an empty list", async () => {
  await assert.rejects(discoverProjects(async () => new Response(null, { status: 403 })), /rate limit/i);
  await assert.rejects(discoverProjects(async () => Response.json({ message: "unexpected" })), /unexpected response/i);
  await assert.rejects(discoverProjects(async () => Response.json([{ name: "broken" }])), /unexpected response/i);
});

test("returns an empty list when no repository has Pages enabled", async () => {
  assert.deepEqual(await discoverProjects(async () => Response.json([repo("no-pages", false)])), []);
});

test("repository names do not resolve inherited custom-domain properties", async () => {
  const [project] = await discoverProjects(async () => Response.json([repo("constructor")]));
  assert.equal(project.siteUrl, "https://microsoftic.github.io/constructor/");
});

test("never publishes private repositories even if an authenticated response includes one", async () => {
  const projects = await discoverProjects(async () => Response.json([{ ...repo("private-project"), private: true }]));
  assert.deepEqual(projects, []);
});

test("falls back to a timestamped public snapshot and preserves the live error", async () => {
  const snapshot = {
    generatedAt: "2026-12-24T00:00:00Z",
    projects: [{
      name: "public-site", description: null,
      repositoryUrl: "https://github.com/microsoftic/public-site",
      siteUrl: "https://microsoftic.github.io/public-site/",
      updatedAt: "2026-12-23T00:00:00Z"
    }]
  };
  const result = await loadCatalog(async url => url === "/api/projects.json"
    ? Response.json(snapshot)
    : new Response(null, { status: 429 }));
  assert.equal(result.source, "snapshot");
  assert.equal(result.generatedAt, snapshot.generatedAt);
  assert.equal(result.projects[0].name, "public-site");
  assert.match(result.warning, /rate limit/i);
});

test("a successful empty live result is not replaced by an outdated snapshot", async () => {
  let requests = 0;
  const result = await loadCatalog(async () => { requests++; return Response.json([]); });
  assert.equal(result.source, "live");
  assert.deepEqual(result.projects, []);
  assert.equal(requests, 1);
});

test("an unavailable or unsafe snapshot fails explicitly", async () => {
  for (const snapshot of [
    { generatedAt: null, projects: [] },
    { generatedAt: "2026-12-24T00:00:00Z", projects: [{ name: "bad", description: null, repositoryUrl: "https://github.com/microsoftic/bad", siteUrl: "javascript:alert(1)", updatedAt: "2026-12-24T00:00:00Z" }] }
  ]) {
    await assert.rejects(loadCatalog(async url => url === "/api/projects.json"
      ? Response.json(snapshot)
      : new Response(null, { status: 503 })), /503.*snapshot/i);
  }
});
