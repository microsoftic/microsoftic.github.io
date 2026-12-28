import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { pages } from "../dist/assets/site.js";
import { themes, themeDetails } from "../dist/assets/preferences.js";
import { dirname } from "node:path";

await mkdir("dist", { recursive: true });
for (const entry of await readdir("public")) {
  if (entry !== "template.html" && entry !== "pages") await cp(`public/${entry}`, `dist/${entry}`, { recursive: true });
}

const template = await readFile("public/template.html", "utf8");
const escape = text => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const fragments = new Map(await Promise.all(pages.map(async page => [page.id, await readFile(`public/pages/${page.id}.html`, "utf8")])));
const sections = pages.flatMap(page => Array.from(fragments.get(page.id).matchAll(/<(?:section|article)\b([^>]*\bdata-map-label="([^"]+)"[^>]*)>/g), match => {
  const id = match[1].match(/\bid="([\w-]+)"/)?.[1];
  if (!id) throw new Error(`Mapped section without a valid id: ${page.path} / ${match[2]}`);
  return { id: `section:${page.id}:${id}`, label: match[2], href: `${page.path}#${id}`, kind: "section" };
}));
if (new Set(sections.map(section => section.id)).size !== sections.length) throw new Error("Section map contains duplicate identifiers.");
const sectionLinks = sections.map(section => `<a href="${escape(section.href)}">${escape(section.label)}</a>`).join("\n");
const themeOptions = themes.map(theme => `<option value="${theme}">${themeDetails[theme].name}</option>`).join("\n");
const themeCards = themes.map(theme => `<button type="button" class="theme-card" data-theme-choice="${theme}" aria-pressed="${theme === "midnight"}"><span class="theme-preview" data-theme="${theme}" aria-hidden="true"><i></i><i></i><i></i></span><strong>${themeDetails[theme].name}</strong><span>${themeDetails[theme].description}</span><span class="theme-select">Select theme ↗</span></button>`).join("\n");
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
  const content = fragments.get(page.id).replace("{{sectionLinks}}", sectionLinks).replace("{{themeCards}}", themeCards);
  const agent = `${markdown(content)}\n\n## Navigation\n${pages.map(item => `- [${item.title}](https://microsoftic.github.io${item.path}?mode=agent)`).join("\n")}\n\n## Data access\n- Organization: https://github.com/microsoftic\n- Static project snapshot: https://microsoftic.github.io/api/projects.json\n- Machine-readable overview: https://microsoftic.github.io/llms.txt\n- The Microsoftic navigator is a local command guide, not a language model.`;
  const values = { title: escape(page.title), description: escape(page.description), page: page.id, path: page.path, content, themeOptions, agent: escape(agent), sections: JSON.stringify(sections).replaceAll("<", "\\u003c") };
  const html = template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`Unknown template placeholder: ${key}`);
    return values[key];
  });
  const target = `dist${page.path}index.html`;
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, html);
  if (page.legacy !== "index.html") await writeFile(`dist/${page.legacy}`, html);
}

await mkdir("dist/api", { recursive: true });
await writeFile("dist/api/projects.json", `${JSON.stringify({ schemaVersion: 1, generatedAt: null, projects: [] }, null, 2)}\n`);
await writeFile("dist/llms.txt", `# Microsoftic\n\n> Intelligence, made useful. An independent team building applications, solutions, products, SDKs, and relevant tools for the AI era, with a Microsoft-ecosystem focus. Not affiliated with Microsoft.\n\n## Vision\nClose the distance between what AI makes possible and what people can actually use. Connect purposeful applications with reusable foundations so each useful piece of work helps the next builder go further. These are areas of focus and long-term ambition, not a claim that every category already has a released product. See the project catalog for published work.\n\n## Pages\n${pages.map(page => `- [${page.title}](https://microsoftic.github.io${page.path}?mode=agent): ${page.description}`).join("\n")}\n\n## Connected sections\n${sections.map(section => `- [${section.label}](https://microsoftic.github.io${section.href})`).join("\n")}\n\n## Project discovery\nLive browser discovery lists all public repositories with GitHub Pages enabled, excluding this directory. New Pages sites appear in the directory and shared 3D map without manual entries. The published JSON snapshot is refreshed by an hourly workflow (schedules may be delayed). Failures and fallback timestamps are explicit. A Pages flag is not a site health check. Default project URLs are https://microsoftic.github.io/REPOSITORY/; custom-domain exceptions are configurable.\n\n- [Project snapshot](https://microsoftic.github.io/api/projects.json)\n- [Organization](https://github.com/microsoftic)\n\n## Interface\nOne persistent connected scene accompanies all sections and internal page navigation. Every point represents a real section or discovered project. The Connections page provides all section links without animation or JavaScript. Global pause and system reduced-motion preferences stop automatic and scroll-linked motion. Eight iOS-inspired themes and Human/Agent modes are available. Content zooms through perspective depth on scroll while the network rotates continuously. Page URLs have no file extensions. Agent mode includes Markdown copying and JSON export. The Microsoftic navigator is a local command guide, not an AI model. Preferences stay in the browser; commands are not transmitted. No analytics, third-party fonts, or chat backend.\n`);
await writeFile("dist/robots.txt", "User-agent: *\nAllow: /\nSitemap: https://microsoftic.github.io/sitemap.xml\n");
await writeFile("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.map(page => `<url><loc>https://microsoftic.github.io${page.path}</loc></url>`).join("")}</urlset>\n`);
await writeFile("dist/.nojekyll", "");
console.log(`Built ${pages.length} pages, agent context, and static assets in dist/.`);
