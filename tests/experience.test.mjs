import assert from "node:assert/strict";
import test from "node:test";
import { readFile, access } from "node:fs/promises";
import { filterProjects, projectsMarkdown } from "../dist/assets/catalog.js";
import { parseCommand } from "../dist/assets/guide.js";
import { Preferences } from "../dist/assets/preferences.js";
import { makeSphere, makeWorld, projectPoint } from "../dist/assets/scene.js";
import { isWorld, worlds } from "../dist/assets/universe.js";
import { travelProgress } from "../dist/assets/motion.js";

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

test("Universe navigator only parses supported local actions, preserving project queries", () => {
  assert.deepEqual(parseCommand("  theme Aurora "), { kind: "theme", theme: "aurora" });
  assert.deepEqual(parseCommand("find WSL Desktop"), { kind: "find", query: "WSL Desktop" });
  assert.deepEqual(parseCommand("agent mode"), { kind: "mode", mode: "agent" });
  assert.deepEqual(parseCommand("lab"), { kind: "page", path: "lab.html" });
  assert.deepEqual(parseCommand("multiverse"), { kind: "page", path: "lab.html" });
  assert.deepEqual(parseCommand("universe"), { kind: "page", path: "lab.html" });
  assert.deepEqual(parseCommand("constructor"), { kind: "help" });
  assert.deepEqual(parseCommand("https://unrelated.example"), { kind: "help" });
});

test("worlds produce distinct finite geometries at supported densities and reject inherited identifiers", () => {
  for (const count of [40, 100, 180]) {
    const sphere = makeWorld(count, "microsoftic");
    const helix = makeWorld(count, "workspace");
    const grid = makeWorld(count, "fluent");
    assert.deepEqual(sphere, makeSphere(count));
    assert.notDeepEqual(helix, sphere);
    assert.notDeepEqual(grid, helix);
    for (const points of [sphere, helix, grid]) {
      assert.equal(points.length, count);
      for (const point of points) assert.ok(Object.values(point).every(Number.isFinite));
    }
    for (const point of helix) assert.ok(Math.abs(Math.hypot(point.x, point.z) - .7) < 1e-10);
    for (const point of grid) assert.ok(Math.abs(point.z) <= .35);
  }
  for (const name of Object.keys(worlds)) assert.equal(isWorld(name), true);
  for (const invalid of [null, "", "constructor", "__proto__", "toString", "unknown"]) assert.equal(isWorld(invalid), false);
});

test("scroll travel is clamped before and after the stage, including short viewports", () => {
  assert.equal(travelProgress(100, 1800, 800), 0);
  assert.equal(travelProgress(-500, 1800, 800), .5);
  assert.equal(travelProgress(-1200, 1800, 800), 1);
  assert.equal(travelProgress(0, 600, 800), 0);
  assert.equal(travelProgress(-1, 600, 800), 1);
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
    assert.doesNotMatch(html, /ATLAS|open observatory|folded portal/i);
    assert.match(html, /id="motion-toggle"/);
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

test("Multiverse Agent context retains all real destinations and Fluent icons ship with attribution", async () => {
  const html = await readFile("dist/lab.html", "utf8");
  const agent = html.match(/<pre id="agent-content">([\s\S]*?)<\/pre>/)?.[1];
  for (const world of Object.values(worlds)) {
    assert.ok(agent.includes(world.title));
    assert.ok(agent.includes(new URL(world.url, "https://microsoftic.github.io/").href));
  }
  const sprite = await readFile("dist/icons/fluent.svg", "utf8");
  for (const icon of ["desktop", "code", "grid"]) assert.ok(sprite.includes(`id="${icon}"`));
  assert.match(await readFile("dist/icons/LICENSE.txt", "utf8"), /Copyright \(c\) 2020 Microsoft Corporation/);
  assert.match(await readFile("dist/icons/LICENSE.txt", "utf8"), /MIT License/);
});
test("every page shares the real OG image with matching dimensions and page-specific metadata", async () => {
  for (const route of ["index.html", "projects.html", "lab.html", "about.html"]) {
    const html = await readFile(`dist/${route}`, "utf8");
    const imageUrl = html.match(/<meta property="og:image" content="([^"]+)">/)?.[1];
    assert.ok(imageUrl);
    const image = new URL(imageUrl);
    assert.equal(image.origin, "https://microsoftic.github.io");
    const png = await readFile(`dist${image.pathname}`);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    const width = Number(html.match(/property="og:image:width" content="(\d+)"/)?.[1]);
    const height = Number(html.match(/property="og:image:height" content="(\d+)"/)?.[1]);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    assert.deepEqual([width, height], [png.readUInt32BE(16), png.readUInt32BE(20)]);
    assert.equal(html.match(/name="twitter:image" content="([^"]+)"/)?.[1], imageUrl);
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
    assert.equal(html.match(/property="og:url" content="([^"]+)"/)?.[1], `https://microsoftic.github.io/${route}`);
    assert.equal(html.match(/property="og:title" content="([^"]+)"/)?.[1], html.match(/<title>([^<]+)<\/title>/)?.[1]);
    assert.match(html, /property="og:image:alt" content="[^"]+"/);
  }
});

test("team purpose and independent affiliation are present for humans and agents", async () => {
  const html = await readFile("dist/about.html", "utf8");
  assert.match(html, /id="team"/);
  const agent = html.match(/<pre id="agent-content">([\s\S]*?)<\/pre>/)?.[1];
  assert.match(agent, /Microsoftic team/);
  assert.match(agent, /Windows, WSL, and GitHub/);
  assert.match(agent, /not affiliated with, sponsored by, or endorsed by Microsoft/);
});
