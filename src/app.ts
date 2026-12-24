import { discoverProjects, type Project } from "./discovery.js";

function element<T extends HTMLElement>(id: string, type: { new(): T }): T {
  const result = document.getElementById(id);
  if (!(result instanceof type)) throw new Error(`Missing or invalid element: ${id}`);
  return result;
}

const grid = element("projects", HTMLDivElement);
const status = element("status", HTMLParagraphElement);
const count = element("project-count", HTMLSpanElement);
const search = element("search", HTMLInputElement);
const retry = element("retry", HTMLButtonElement);
let projects: Project[] = [];

function render(): void {
  const query = search.value.trim().toLowerCase();
  const visible = projects.filter(project =>
    `${project.name} ${project.description ?? ""}`.toLowerCase().includes(query)
  );
  grid.replaceChildren();
  count.textContent = String(projects.length).padStart(2, "0");

  for (const [index, project] of visible.entries()) {
    const card = document.createElement("article");
    card.className = "project-card";
    const number = document.createElement("span");
    number.className = "card-number";
    number.textContent = String(index + 1).padStart(2, "0");
    const badge = document.createElement("span");
    badge.className = "card-badge";
    badge.textContent = "PUBLIC PROJECT";
    const heading = document.createElement("h3");
    heading.textContent = project.name;
    const description = document.createElement("p");
    description.textContent = project.description || "Explore the project and its published site.";
    const links = document.createElement("div");
    links.className = "card-links";
    const site = document.createElement("a");
    site.href = project.siteUrl;
    site.textContent = "Visit website ↗";
    const source = document.createElement("a");
    source.href = project.repositoryUrl;
    source.textContent = "Repository ↗";
    source.className = "source-link";
    links.append(site, source);
    card.append(number, badge, heading, description, links);
    grid.append(card);
  }

  status.textContent = visible.length
    ? `${visible.length} ${visible.length === 1 ? "project" : "projects"} shown`
    : query ? "No projects match your search." : "No public project websites found yet.";
}

async function load(): Promise<void> {
  retry.hidden = true;
  search.disabled = true;
  status.textContent = "Discovering public projects on GitHub…";
  grid.replaceChildren();
  try {
    projects = await discoverProjects();
    search.disabled = false;
    render();
  } catch (error) {
    projects = [];
    count.textContent = "—";
    status.textContent = error instanceof Error ? error.message : "Unable to load projects. Please try again.";
    retry.hidden = false;
  }
}

search.addEventListener("input", render);
retry.addEventListener("click", () => { void load(); });
void load();
