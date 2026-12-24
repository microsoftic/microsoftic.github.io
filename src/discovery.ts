export interface Project {
  name: string;
  description: string | null;
  repositoryUrl: string;
  siteUrl: string;
  updatedAt: string;
}

interface GitHubRepository {
  name: string;
  description: string | null;
  html_url: string;
  has_pages: boolean;
  updated_at: string;
}

const organization = "microsoftic";

// Only add explicit overrides for Pages sites that use a custom domain.
const customDomains: Record<string, string> = {};

function isRepository(value: unknown): value is GitHubRepository {
  if (!value || typeof value !== "object") return false;
  const repo = value as Record<string, unknown>;
  return typeof repo.name === "string" &&
    (typeof repo.description === "string" || repo.description === null) &&
    typeof repo.html_url === "string" && typeof repo.has_pages === "boolean" &&
    typeof repo.updated_at === "string";
}

export async function discoverProjects(fetcher: typeof fetch = fetch): Promise<Project[]> {
  const projects: Project[] = [];
  for (let page = 1; ; page++) {
    const url = `https://api.github.com/orgs/${organization}/repos?type=public&per_page=100&page=${page}`;
    const response = await fetcher(url, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) {
      throw new Error(response.status === 403 || response.status === 429
        ? "GitHub's API rate limit was reached. Please try again later."
        : `GitHub returned an error (${response.status}). Please try again.`);
    }
    const batch: unknown = await response.json();
    if (!Array.isArray(batch) || !batch.every(isRepository)) {
      throw new Error("GitHub returned an unexpected response. Please try again later.");
    }
    for (const repo of batch) {
      if (!repo.has_pages || repo.name.toLowerCase() === `${organization}.github.io`) continue;
      projects.push({
        name: repo.name,
        description: repo.description,
        repositoryUrl: repo.html_url,
        siteUrl: Object.hasOwn(customDomains, repo.name)
          ? customDomains[repo.name]
          : `https://${organization}.github.io/${encodeURIComponent(repo.name)}/`,
        updatedAt: repo.updated_at
      });
    }
    if (batch.length < 100) break;
  }
  return projects.sort((a, b) => a.name.localeCompare(b.name));
}
