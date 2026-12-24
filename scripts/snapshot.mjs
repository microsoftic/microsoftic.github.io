import { readFile, writeFile } from "node:fs/promises";
import { discoverProjects } from "../dist/assets/discovery.js";
import { projectsMarkdown } from "../dist/assets/catalog.js";

const projects = await discoverProjects((url, options) => {
  const headers = new Headers(options?.headers);
  headers.set("User-Agent", "Microsoftic-Observatory");
  if (process.env.GITHUB_TOKEN) headers.set("Authorization", `Bearer ${process.env.GITHUB_TOKEN}`);
  return fetch(url, { ...options, headers });
});
const snapshot = { schemaVersion: 1, generatedAt: new Date().toISOString(), projects };
await writeFile("dist/api/projects.json", `${JSON.stringify(snapshot, null, 2)}\n`);
const agentOverview = (await readFile("dist/llms.txt", "utf8")).split("\n## Published project snapshot")[0];
await writeFile("dist/llms.txt", `${agentOverview}\n## Published project snapshot\nGenerated: ${snapshot.generatedAt}\n\n${projectsMarkdown(projects) || "No public Pages-enabled projects found."}\n`);
console.log(`Published snapshot of ${projects.length} public project sites.`);
