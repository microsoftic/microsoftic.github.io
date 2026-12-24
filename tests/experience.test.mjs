import assert from "node:assert/strict";
import test from "node:test";
import { readFile, access } from "node:fs/promises";
import { filterProjects, projectsMarkdown } from "../dist/assets/catalog.js";
import { parseCommand } from "../dist/assets/guide.js";
import { Preferences } from "../dist/assets/preferences.js";
import { makeSphere, projectPoint } from "../dist/assets/scene.js";

const projects = [
  { name: "alpha", description: "Container tools", updatedAt: "2026-01-01T00:00:00Z", repositoryUrl: "https://github.com/microsoftic/alpha", siteUrl: "https://microsoftic.github.io/alpha/" },
  { name: "beta", description: null, updatedAt: "2026-12-01T00:00:00Z", repositoryUrl: "https://github.com/microsoftic/beta", siteUrl: "https://microsoftic.github.io/beta/" }
];

test("project search matches descriptions, sorts by update, and does not mutate source", () => {
  assert.deepEqual(filterProjects(projects, " CONTAINER ", "name").map(project => project.name), ["alpha"]);
  assert.deepEqual(filterProjects(projects, "", "updated").map(project => project.name), ["beta", "alpha"]);
  assert.equal(projects[0].name, "alpha");
  const markdown = projectsMarkdown(projects);
  assert.match(markdown, /### beta/);
  assert.match(markdown, /Website: https:\/\/microsoftic.github.io\/alpha\//);
});

test("ATLAS only parses supported local actions, preserving project queries", () => {
  assert.deepEqual(parseCommand("  theme Aurora "), { kind: "theme", theme: "aurora" });
  assert.deepEqual(parseCommand("find WSL Desktop"), { kind: "find", query: "WSL Desktop" });
  assert.deepEqual(parseCommand("agent mode"), { kind: "mode", mode: "agent" });
  assert.deepEqual(parseCommand("lab"), { kind: "page", path: "lab.html" });
  assert.deepEqual(parseCommand("constructor"), { kind: "help" });
  assert.deepEqual(parseCommand("https://unrelated.example"), { kind: "help" });
});

test("blocked browser storage explains non-persistence without breaking current-page preferences", () => {
  const notices = [];
  const prefs = new Preferences(() => { throw new Error("Storage blocked"); }, message => notices.push(message));
  assert.equal(prefs.read("theme"), null);
  prefs.write("theme", "aurora");
  assert.equal(notices.length, 1);
  assert.match(notices[0], /won't be saved/);
});

test("constellation points lie in 3D space and projection varies with depth and rotation", () => {
  const points = makeSphere(100);
  assert.equal(points.length, 100);
  for (const point of points) assert.ok(Math.abs(Math.hypot(point.x, point.y, point.z) - 1) < 1e-10);
  assert.ok(projectPoint({ x: .5, y: 0, z: 1 }, 0, 0, 100).x > projectPoint({ x: .5, y: 0, z: -1 }, 0, 0, 100).x);
  assert.ok(Math.abs(projectPoint({ x: 1, y: 0, z: 0 }, Math.PI / 2, 0, 100).x) < 1e-10);
});

test("all four published routes include static content, agent context, and valid local links", async () => {
  for (const path of ["index.html", "projects.html", "lab.html", "about.html"]) {
    const html = await readFile(`dist/${path}`, "utf8");
    assert.doesNotMatch(html, /\{\{\w+\}\}/);
    assert.match(html, /id="human-view"/);
    assert.match(html, /id="agent-content"/);
    assert.match(html, /<h1>/);
    const agentText = html.match(/<pre id="agent-content">([\s\S]*?)<\/pre>/)?.[1];
    assert.ok(agentText);
    assert.doesNotMatch(agentText, /Connecting to GitHub|Nothing in this orbit/);
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const link = match[1];
      if (/^(https?:|#)/.test(link)) continue;
      const local = link.split(/[?#]/)[0];
      await access(`dist/${local}`);
    }
  }
  assert.match(await readFile("dist/llms.txt", "utf8"), /not an AI model/i);
});
