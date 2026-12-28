import assert from "node:assert/strict";
import test from "node:test";
import { readFile, access } from "node:fs/promises";
import { filterProjects, projectsMarkdown } from "../dist/assets/catalog.js";
import { parseCommand } from "../dist/assets/guide.js";
import { Preferences, themes, isTheme } from "../dist/assets/preferences.js";
import { projectPoint, focusForPoint, approachAngle } from "../dist/assets/scene.js";
import { buildNetwork, pointForNode, isSectionNode } from "../dist/assets/network.js";
import { pagePath } from "../dist/assets/navigation.js";
import { travelProgress, sectionTravel, sectionPose } from "../dist/assets/motion.js";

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

test("Microsoftic navigator only parses supported local actions, preserving project queries", () => {
  assert.deepEqual(parseCommand("  theme Aurora "), { kind: "theme", theme: "aurora" });
  assert.deepEqual(parseCommand("find WSL Desktop"), { kind: "find", query: "WSL Desktop" });
  assert.deepEqual(parseCommand("agent mode"), { kind: "mode", mode: "agent" });
  assert.deepEqual(parseCommand("lab"), { kind: "page", path: "/connections/" });
  assert.deepEqual(parseCommand("connections"), { kind: "page", path: "/connections/" });
  assert.deepEqual(parseCommand("vision"), { kind: "page", path: "/about/#vision" });
  assert.deepEqual(parseCommand("constructor"), { kind: "help" });
  assert.deepEqual(parseCommand("https://unrelated.example"), { kind: "help" });
});

test("network points represent only actual sections and all projects, with stable positions after discovery", () => {
  const section = { id: "section:home:vision", label: "Vision", href: "/#vision", kind: "section" };
  const initial = buildNetwork([section, section], projects.slice(0, 1));
  assert.equal(initial.length, 2);
  const expanded = buildNetwork([section], projects);
  assert.equal(expanded.length, 3);
  assert.deepEqual(expanded.map(node => node.href), [section.href, ...projects.map(project => project.siteUrl)]);
  assert.deepEqual(pointForNode(initial[1].id), pointForNode(expanded[1].id));
  assert.equal(buildNetwork([], []).length, 0);
  for (const invalid of [null, {}, { ...section, href: "javascript:alert(1)" }, { ...section, href: "missing.html#test" }]) assert.equal(isSectionNode(invalid), false);
  assert.equal(isSectionNode(section), true);
  assert.notDeepEqual(pointForNode("project:alpha"), pointForNode("project:beta"));
});

test("document-wide travel is clamped, including pages shorter than the viewport", () => {
  assert.equal(travelProgress(-100, 1800, 800), 0);
  assert.equal(travelProgress(500, 1800, 800), .5);
  assert.equal(travelProgress(1200, 1800, 800), 1);
  assert.equal(travelProgress(0, 600, 800), 0);
  assert.equal(travelProgress(1, 600, 800), 1);
});

test("each section has its own visible parallax range rather than only document-wide travel", () => {
  assert.equal(sectionTravel(800, 800), 1);
  assert.equal(sectionTravel(200, 800), 0);
  assert.equal(sectionTravel(-400, 800), -1);
  assert.ok((sectionTravel(650, 800) - sectionTravel(350, 800)) * 64 > 30);
  assert.ok(Number.isFinite(sectionTravel(0, 0)));
  assert.ok(sectionPose(0).depth === 0);
  assert.equal(sectionPose(-1).depth, sectionPose(1).depth);
  assert.ok(sectionPose(1).depth < 0);
  assert.equal(sectionPose(2).depth, sectionPose(1).depth);
});

test("section camera targets bring every actual node forward and take the short angular path", () => {
  for (let index = 0; index < 100; index++) {
    const point = pointForNode(`section:${index}`);
    const target = focusForPoint(point);
    const projected = projectPoint(point, target.yaw, target.pitch, 100);
    assert.ok(Math.abs(projected.x) < 1e-10);
    assert.ok(projected.y < -40 && projected.y > -50);
    assert.ok(projected.depth > .9);
  }
  assert.ok(Math.abs(approachAngle(Math.PI - .05, -Math.PI + .05, .5) - Math.PI) < 1e-10);
});

test("enhanced navigation only accepts published site paths", () => {
  assert.equal(pagePath("/"), "/");
  assert.equal(pagePath("/about.html"), "/about/");
  assert.equal(pagePath("/connections"), "/connections/");
  assert.equal(pagePath("/projects/index.html"), "/projects/");
  for (const path of ["/assets/app.js", "/api/projects.json", "/other/index.html", "/constructor", "/com.wslc.desktop/"]) assert.equal(pagePath(path), undefined);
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
  const points = Array.from({ length: 100 }, (_, index) => pointForNode(`section:${index}`));
  assert.equal(points.length, 100);
  for (const point of points) assert.ok(Math.abs(Math.hypot(point.x, point.y, point.z) - 1) < 1e-10);
  assert.ok(projectPoint({ x: .5, y: 0, z: 1 }, 0, 0, 100).x > projectPoint({ x: .5, y: 0, z: -1 }, 0, 0, 100).x);
  assert.ok(Math.abs(projectPoint({ x: 1, y: 0, z: 0 }, Math.PI / 2, 0, 100).x) < 1e-10);
});

test("all four published routes include static content, agent context, and valid local links", async () => {
  for (const path of ["/", "/projects/", "/connections/", "/about/"]) {
    const html = await readFile(`dist${path}index.html`, "utf8");
    assert.doesNotMatch(html, /\{\{\w+\}\}/);
    assert.match(html, /id="human-view"/);
    assert.match(html, /id="agent-content"/);
    assert.match(html, /<h1>/);
    assert.doesNotMatch(html, /ATLAS|open observatory|folded portal|multiverse|universe/i);
    assert.match(html, /id="motion-toggle"/);
    assert.equal(Array.from(html.matchAll(/<canvas\b/g)).length, 1);
    const agentText = html.match(/<pre id="agent-content">([\s\S]*?)<\/pre>/)?.[1];
    assert.ok(agentText);
    assert.doesNotMatch(agentText, /Connecting to GitHub|Nothing in this orbit/);
    for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const link = match[1];
      if (/^(https?:|#)/.test(link)) continue;
      const local = link.split(/[?#]/)[0];
      await access(`dist${local}${local.endsWith("/") ? "index.html" : ""}`);
    }
  }
  assert.match(await readFile("dist/llms.txt", "utf8"), /not an AI model/i);
});

test("all semantic map destinations resolve and static section links work without JavaScript", async () => {
  const home = await readFile("dist/index.html", "utf8");
  const sections = JSON.parse(home.match(/<script id="section-map" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const html = await readFile("dist/lab.html", "utf8");
  const agent = html.match(/<pre id="agent-content">([\s\S]*?)<\/pre>/)?.[1];
  assert.ok(sections.length > 20);
  assert.equal(new Set(sections.map(section => section.id)).size, sections.length);
  for (const section of sections) {
    assert.equal(isSectionNode(section), true);
    const [page, id] = section.href.split("#");
    const target = await readFile(`dist${page}index.html`, "utf8");
    assert.ok(target.includes(`id="${id}"`), section.href);
    assert.ok(html.includes(`href="${section.href}"`));
    assert.ok(agent.includes(new URL(section.href, "https://microsoftic.github.io/").href));
  }
  const sprite = await readFile("dist/icons/fluent.svg", "utf8");
  for (const icon of ["desktop", "code", "grid"]) assert.ok(sprite.includes(`id="${icon}"`));
  assert.match(await readFile("dist/icons/LICENSE.txt", "utf8"), /Copyright \(c\) 2020 Microsoft Corporation/);
  assert.match(await readFile("dist/icons/LICENSE.txt", "utf8"), /MIT License/);
});
test("every page shares the real OG image with matching dimensions and page-specific metadata", async () => {
  for (const route of ["/", "/projects/", "/connections/", "/about/"]) {
    const html = await readFile(`dist${route}index.html`, "utf8");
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
    assert.equal(html.match(/property="og:url" content="([^"]+)"/)?.[1], `https://microsoftic.github.io${route}`);
    assert.equal(html.match(/property="og:title" content="([^"]+)"/)?.[1], html.match(/<title>([^<]+)<\/title>/)?.[1]);
    assert.match(html, /property="og:image:alt" content="[^"]+"/);
  }
});

test("all eight themes are available in the header and Connections page", async () => {
  assert.equal(themes.length, 8);
  const html = await readFile("dist/connections/index.html", "utf8");
  for (const theme of themes) {
    assert.equal(isTheme(theme), true);
    assert.ok(html.includes(`<option value="${theme}">`));
    assert.ok(html.includes(`data-theme-choice="${theme}"`));
  }
});

test("legacy pages are compatibility copies with clean canonical URLs", async () => {
  for (const [legacy, canonical] of [["projects.html", "/projects/"], ["lab.html", "/connections/"], ["about.html", "/about/"]]) {
    const html = await readFile(`dist/${legacy}`, "utf8");
    assert.ok(html.includes(`<link rel="canonical" href="https://microsoftic.github.io${canonical}">`));
    assert.equal(html, await readFile(`dist${canonical}index.html`, "utf8"));
  }
});

test("team purpose and independent affiliation are present for humans and agents", async () => {
  const html = await readFile("dist/about.html", "utf8");
  assert.match(html, /id="team"/);
  const agent = html.match(/<pre id="agent-content">([\s\S]*?)<\/pre>/)?.[1];
  assert.match(agent, /applications, solutions, products, SDKs/);
  assert.match(agent, /not a claim of a finished platform/);
  assert.match(agent, /Windows, WSL, and GitHub/);
  assert.match(agent, /not affiliated with, sponsored by, or endorsed by Microsoft/);
  const human = html.match(/<div id="human-view">([\s\S]*?)<\/div>\s*<section id="agent-view"/)?.[1];
  assert.ok(human);
  assert.doesNotMatch(human, /<figure|brand\/(?:logo|og)\.(?:png|svg)/);
});
