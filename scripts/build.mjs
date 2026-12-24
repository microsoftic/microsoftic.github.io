import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { worlds } from "../dist/assets/universe.js";

await mkdir("dist", { recursive: true });
for (const entry of await readdir("public")) {
  if (entry !== "template.html" && entry !== "pages") await cp(`public/${entry}`, `dist/${entry}`, { recursive: true });
}

const pages = [
  { id: "home", path: "index.html", title: "Microsoftic Universe", description: "One independent universe within a multiverse of possibilities. Explore our projects, scroll through 3D worlds, and discover tools around Microsoft." },
  { id: "projects", path: "projects.html", title: "Project directory", description: "Automatically discover and search public Microsoftic GitHub Pages websites." },
  { id: "lab", path: "lab.html", title: "Multiverse lab", description: "Explore Microsoftic, Workspace, and Design universes with interactive 3D geometry, live project links, and your own perspective." },
  { id: "about", path: "about.html", title: "The Microsoftic team", description: "Meet the independent Microsoftic team building useful features and workflows around Windows, WSL, and GitHub. Not affiliated with Microsoft." }
];
const template = await readFile("public/template.html", "utf8");
const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const markdown = html => html
  .replace(/<!-- agent:omit:start -->[\s\S]*?<!-- agent:omit:end -->/g, "")
  .replace(/<(button|label|select|output)\b[^>]*>[\s\S]*?<\/\1>/g, "")
  .replace(/<canvas\b[^>]*>[\s\S]*?<\/canvas>/g, "")
  .replace(/<span\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/span>/g, "")
  .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g, (_, level, text) => `\n\n${"#".repeat(Number(level))} ${text}\n\n`)
  .replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, href, text) => `[${text}](${new URL(href, "https://microsoftic.github.io/")})`)
  .replace(/<\/(?:p|article|section|div|aside|button)>/g, "\n\n")
  .replace(/<br\s*\/?>/g, "\n")
  .replace(/<[^>]+>/g, "")
  .replaceAll("&amp;", "&").replaceAll("&gt;", ">").replaceAll("&lt;", "<")
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n/g, "\n\n").trim();

for (const page of pages) {
  const content = await readFile(`public/pages/${page.id}.html`, "utf8");
  const destinations = page.id === "lab" ? `\n\n## Multiverse destinations\n${Object.values(worlds).map(world => `### ${world.title}\n${world.description}\n[${world.action}](${new URL(world.url, "https://microsoftic.github.io/")})`).join("\n\n")}` : "";
  const agent = `${markdown(content)}${destinations}\n\n## Navigation\n${pages.map(item => `- [${item.title}](https://microsoftic.github.io/${item.path}?mode=agent)`).join("\n")}\n\n## Data access\n- Organization: https://github.com/microsoftic\n- Static project snapshot: https://microsoftic.github.io/api/projects.json\n- Machine-readable overview: https://microsoftic.github.io/llms.txt\n- The Universe navigator is a local command guide, not a language model.`;
  const values = { title: escape(page.title), description: escape(page.description), page: page.id, path: page.path, content, agent: escape(agent) };
  await writeFile(`dist/${page.path}`, template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`Unknown template placeholder: ${key}`);
    return values[key];
  }));
}

await mkdir("dist/api", { recursive: true });
await writeFile("dist/api/projects.json", `${JSON.stringify({ schemaVersion: 1, generatedAt: null, projects: [] }, null, 2)}\n`);
await writeFile("dist/llms.txt", `# Microsoftic Universe\n\n> An independent home for projects around the Microsoft ecosystem. Not affiliated with Microsoft. All project data is public GitHub metadata.\n\n## Pages\n${pages.map(page => `- [${page.title}](https://microsoftic.github.io/${page.path}?mode=agent): ${page.description}`).join("\n")}\n\n## Project discovery\nLive browser discovery lists all public repositories with GitHub Pages enabled, excluding this directory. New Pages sites appear without changes here. GitHub API data is rate-limited; the published JSON snapshot is refreshed by an hourly workflow (schedules may be delayed). A Pages flag is not a site health check. Default project URLs are https://microsoftic.github.io/REPOSITORY/; custom-domain exceptions are configurable.\n\n- [Project snapshot](https://microsoftic.github.io/api/projects.json)\n- [Organization](https://github.com/microsoftic)\n\n## Multiverse\nMicrosoftic Universe is the home project constellation, one universe within our creative Multiverse concept. The lab offers Microsoftic (sphere), Workspace (double helix, linking to WSL Desktop), and Design (dimensional grid, linking to Microsoft's Fluent UI System Icons). Use lab.html?world=microsoftic, lab.html?world=workspace, or lab.html?world=fluent. These are navigation worlds, not separate Microsoft products. Fluent design icons use the MIT license at /icons/LICENSE.txt; the four-horizon compass is original Microsoftic artwork.\n\n## Interface\nHuman mode includes scroll-linked 3D scenes and three themes. The global pause control and system reduced-motion preference stop automatic and parallax motion. Agent mode exposes page context, project links, Markdown copying, and JSON export. Explicit mode selection only; no user-agent detection. The Universe navigator is a local command guide, not an AI model. Preferences are stored in the browser; messages are not transmitted. There are no analytics or third-party fonts.\n`);
await writeFile("dist/robots.txt", "User-agent: *\nAllow: /\nSitemap: https://microsoftic.github.io/sitemap.xml\n");
await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(page => `<url><loc>https://microsoftic.github.io/${page.path}</loc></url>`).join("")}</urlset>\n`);
await writeFile("dist/.nojekyll", "");
console.log(`Built ${pages.length} pages, agent context, and static assets in dist/.`);
