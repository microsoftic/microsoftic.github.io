import { loadCatalog, type Catalog, type Project } from "./discovery.js";
import { filterProjects, projectsMarkdown } from "./catalog.js";
import { initializeGuide } from "./guide.js";
import { Preferences, isTheme, type Theme, type Mode } from "./preferences.js";
import { initializeScene } from "./scene.js";
import { initializeMotion } from "./motion.js";
import { initializeUniverse } from "./universe.js";

function element<T extends HTMLElement>(id: string, type: { new(): T }): T {
  const result = document.getElementById(id);
  if (!(result instanceof type)) throw new Error(`Missing or invalid element: ${id}`);
  return result;
}

const root = document.documentElement;
const human = element("human-view", HTMLDivElement);
const agent = element("agent-view", HTMLElement);
const agentContent = element("agent-content", HTMLPreElement);
const agentBase = agentContent.textContent ?? "";
const feedback = element("agent-feedback", HTMLParagraphElement);
const themeSelect = element("theme", HTMLSelectElement);
const grid = document.getElementById("projects");
const search = document.getElementById("search");
const sort = document.getElementById("sort");
const empty = document.getElementById("empty-projects");
const toast = element("toast", HTMLDivElement);
let toastTimer: ReturnType<typeof setTimeout>;
let catalog: Catalog | null = null;
let discoveryStatus = "Connecting to GitHub…";
let loading = false;

function notify(message: string): void {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 7000);
}
const preferences = new Preferences(() => localStorage, notify);

function setTheme(theme: Theme, persist = true): void {
  root.dataset.theme = theme;
  themeSelect.value = theme;
  document.querySelectorAll<HTMLElement>("[data-theme-choice]").forEach(button =>
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === theme))
  );
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim());
  if (persist) preferences.write("theme", theme);
  document.dispatchEvent(new Event("theme-change"));
}

function setMode(mode: Mode, persist = true): void {
  root.dataset.mode = mode;
  human.hidden = mode === "agent";
  agent.hidden = mode === "human";
  document.querySelectorAll<HTMLElement>("[data-mode-choice]").forEach(button => {
    if (button.closest(".mode-switch")) button.setAttribute("aria-pressed", String(button.dataset.modeChoice === mode));
  });
  if (persist) {
    preferences.write("mode", mode);
    const url = new URL(location.href);
    url.searchParams.set("mode", mode);
    history.replaceState(null, "", url);
    element("main", HTMLElement).focus({ preventScroll: true });
  }
  document.dispatchEvent(new Event("mode-change"));
}

const storedTheme = preferences.read("theme");
setTheme(isTheme(storedTheme) ? storedTheme : "midnight", false);
const queryMode = new URLSearchParams(location.search).get("mode");
const storedMode = preferences.read("mode");
setMode(queryMode === "agent" || queryMode === "human"
  ? queryMode
  : storedMode === "agent" ? "agent" : "human", false);
if (queryMode === "agent" || queryMode === "human") preferences.write("mode", queryMode);

themeSelect.addEventListener("change", () => { if (isTheme(themeSelect.value)) setTheme(themeSelect.value); });
document.querySelectorAll<HTMLElement>("[data-theme-choice]").forEach(button => button.addEventListener("click", () => {
  const theme = button.dataset.themeChoice ?? null;
  if (isTheme(theme)) setTheme(theme);
}));
document.querySelectorAll<HTMLElement>("[data-mode-choice]").forEach(button => button.addEventListener("click", () => {
  const mode = button.dataset.modeChoice;
  if (mode === "human" || mode === "agent") setMode(mode);
}));
document.querySelector(`[data-nav="${document.body.dataset.page}"]`)?.setAttribute("aria-current", "page");
element("year", HTMLSpanElement).textContent = String(new Date().getFullYear());

function updateAgent(): void {
  const source = catalog
    ? `Source: ${catalog.source === "live" ? "live GitHub API" : "published snapshot"}\nFetched/generated: ${catalog.generatedAt}${catalog.warning ? `\nLive API warning: ${catalog.warning}` : ""}`
    : discoveryStatus;
  agentContent.textContent = `${agentBase}\n\n## Project discovery\n${source}\nStatus: ${discoveryStatus}\n\n${catalog
    ? catalog.projects.length ? projectsMarkdown(catalog.projects) : "No public Pages-enabled projects found."
    : "Project data is not available yet."}`;
}

function setStatus(message: string): void {
  document.querySelectorAll("[data-discovery-status]").forEach(node => { node.textContent = message; });
}

function projectCard(project: Project, index: number): HTMLElement {
  const card = document.createElement("article");
  card.className = "project-card";
  const top = document.createElement("div");
  top.className = "project-card-top";
  const glyph = document.createElement("span");
  glyph.className = "project-glyph";
  glyph.textContent = project.name.includes("desktop") ? "⌘" : "◎";
  glyph.setAttribute("aria-hidden", "true");
  const number = document.createElement("span");
  number.className = "project-index";
  number.textContent = `PROJECT / ${String(index + 1).padStart(2, "0")}`;
  top.append(glyph, number);
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = "PUBLIC / GITHUB PAGES";
  const heading = document.createElement("h3");
  heading.textContent = project.name;
  const description = document.createElement("p");
  description.textContent = project.description || "A new possibility from the Microsoftic constellation. Explore the project and its published website.";
  const links = document.createElement("div");
  links.className = "card-links";
  const site = document.createElement("a");
  site.href = project.siteUrl;
  site.textContent = "Visit website ↗";
  site.setAttribute("aria-label", `Visit ${project.name} website`);
  const source = document.createElement("a");
  source.href = project.repositoryUrl;
  source.textContent = "Repository ↗";
  source.setAttribute("aria-label", `${project.name} repository`);
  links.append(site, source);
  card.append(top, tag, heading, description, links);
  return card;
}

function renderProjects(): void {
  if (!catalog) return;
  const query = search instanceof HTMLInputElement ? search.value : "";
  const order = sort instanceof HTMLSelectElement ? sort.value : "name";
  const matches = filterProjects(catalog.projects, query, order);
  document.querySelectorAll("[data-project-count]").forEach(node => { node.textContent = String(catalog?.projects.length ?? 0).padStart(2, "0"); });
  if (grid instanceof HTMLElement) {
    const limit = Number(grid.dataset.limit) || Infinity;
    grid.replaceChildren(...matches.slice(0, limit).map(projectCard));
  }
  const orbits = document.getElementById("project-orbits");
  if (orbits) {
    orbits.replaceChildren(...catalog.projects.slice(0, 4).map(project => {
      const link = document.createElement("a");
      link.className = "project-orbit";
      link.href = project.siteUrl;
      const icon = document.createElement("img");
      icon.src = "brand/mark.svg";
      icon.alt = "";
      icon.width = 24;
      icon.height = 24;
      const label = document.createElement("span");
      label.textContent = project.name;
      link.append(icon, label);
      return link;
    }));
    if (catalog.projects.length === 0) orbits.textContent = "New public project sites will appear here when Pages is enabled.";
  }
  if (empty instanceof HTMLElement) empty.hidden = matches.length > 0;
  setStatus(`${discoveryStatus} · ${matches.length} ${matches.length === 1 ? "project" : "projects"}${query ? " matching your search" : " available"}`);
  updateAgent();
}

async function load(): Promise<void> {
  if (loading) return;
  loading = true;
  discoveryStatus = "Connecting to GitHub…";
  setStatus(discoveryStatus);
  document.querySelectorAll<HTMLButtonElement>("[data-refresh]").forEach(button => { button.disabled = true; });
  try {
    catalog = await loadCatalog();
    discoveryStatus = catalog.source === "live"
      ? "Live from GitHub"
      : `Live API unavailable. Showing snapshot from ${new Date(catalog.generatedAt).toLocaleString()}`;
    renderProjects();
    document.querySelectorAll<HTMLElement>("[data-refresh]").forEach(button => {
      button.hidden = document.body.dataset.page === "home" && catalog?.source === "live";
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Discovery is unavailable. Please try again.";
    discoveryStatus = catalog ? `Refresh failed; retaining previously loaded data. ${message}` : message;
    if (catalog) renderProjects();
    else {
      setStatus(discoveryStatus);
      updateAgent();
    }
    document.querySelectorAll<HTMLElement>("[data-refresh]").forEach(button => { button.hidden = false; });
  } finally {
    loading = false;
    document.querySelectorAll<HTMLButtonElement>("[data-refresh]").forEach(button => { button.disabled = false; });
  }
}

if (search instanceof HTMLInputElement) {
  search.value = new URLSearchParams(location.search).get("q") ?? "";
  search.addEventListener("input", renderProjects);
}
sort?.addEventListener("change", renderProjects);
document.getElementById("clear-search")?.addEventListener("click", () => {
  if (search instanceof HTMLInputElement) { search.value = ""; search.focus(); renderProjects(); }
});
document.querySelectorAll("[data-refresh]").forEach(button => button.addEventListener("click", () => { void load(); }));

element("copy-context", HTMLButtonElement).addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(agentContent.textContent ?? "");
    feedback.textContent = "Page context copied.";
  } catch {
    feedback.textContent = "Clipboard access was denied. Select and copy the text below manually.";
  }
});
element("download-projects", HTMLButtonElement).addEventListener("click", () => {
  if (!catalog) { feedback.textContent = "Project data isn't available yet. Wait for discovery, then try again."; return; }
  const blob = new Blob([JSON.stringify({ schemaVersion: 1, ...catalog }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "microsoftic-projects.json";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  feedback.textContent = "Project JSON download requested.";
});

initializeGuide({
  setTheme, setMode,
  projects: () => catalog?.projects ?? [],
  discoveryStatus: () => discoveryStatus
});
initializeMotion(preferences);
initializeUniverse();
document.querySelectorAll<HTMLCanvasElement>("canvas[data-universe-scene]").forEach(initializeScene);
updateAgent();
void load();
