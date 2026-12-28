import type { Project } from "./discovery.js";

export function filterProjects(projects: Project[], query: string, sort: string): Project[] {
  const needle = query.trim().toLowerCase();
  return projects.filter(project =>
    `${project.name} ${project.description ?? ""}`.toLowerCase().includes(needle)
  ).sort((a, b) => sort === "updated"
    ? Date.parse(b.updatedAt) - Date.parse(a.updatedAt) || a.name.localeCompare(b.name)
    : a.name.localeCompare(b.name));
}

export function projectsMarkdown(projects: Project[]): string {
  return projects.map(project => `### ${project.name}\n${project.description ?? "Public project website."}\n- Website: ${project.siteUrl}\n- Repository: ${project.repositoryUrl}\n- Updated: ${project.updatedAt}`).join("\n\n");
}
