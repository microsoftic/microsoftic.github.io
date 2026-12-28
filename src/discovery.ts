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
  private?: boolean;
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
    const response = await fetcher(url, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "no-cache",
      signal: AbortSignal.timeout(12_000)
    });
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
      if (repo.private === true || !repo.has_pages || repo.name.toLowerCase() === `${organization}.github.io`) continue;
      projects.push({
        name: repo.name,
        description: repo.description,
        repositoryUrl: `https://github.com/${organization}/${encodeURIComponent(repo.name)}`,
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

export interface Catalog {
  projects: Project[];
  source: "live" | "snapshot";
  generatedAt: string;
  warning?: string;
}

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== "object") return false;
  const project = value as Record<string, unknown>;
  return typeof project.name === "string" &&
    (project.description === null || typeof project.description === "string") &&
    typeof project.repositoryUrl === "string" && project.repositoryUrl.startsWith("https://github.com/microsoftic/") &&
    typeof project.siteUrl === "string" && /^https:\/\/[^/\s@]+(?:\/|$)/.test(project.siteUrl) &&
    typeof project.updatedAt === "string" && Number.isFinite(Date.parse(project.updatedAt));
}

export async function loadCatalog(fetcher: typeof fetch = fetch): Promise<Catalog> {
  try {
    return { projects: await discoverProjects(fetcher), source: "live", generatedAt: new Date().toISOString() };
  } catch (error) {
    const warning = error instanceof Error ? error.message : "The live GitHub API is unavailable.";
    try {
      const response = await fetcher("/api/projects.json", { cache: "no-cache", signal: AbortSignal.timeout(8_000) });
      if (!response.ok) throw new Error(`Snapshot request failed (${response.status}).`);
      const snapshot: unknown = await response.json();
      if (!snapshot || typeof snapshot !== "object") throw new Error("Project snapshot is invalid.");
      const data = snapshot as Record<string, unknown>;
      if (typeof data.generatedAt !== "string" || !Number.isFinite(Date.parse(data.generatedAt)) ||
        !Array.isArray(data.projects) || !data.projects.every(isProject)) {
        throw new Error("No valid published project snapshot is available.");
      }
      return { projects: data.projects, source: "snapshot", generatedAt: data.generatedAt, warning };
    } catch (snapshotError) {
      const detail = snapshotError instanceof Error ? snapshotError.message : "Snapshot unavailable.";
      throw new Error(`${warning} ${detail}`);
    }
  }
}
