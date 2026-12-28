import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { pagePath } from "../dist/assets/site.js";

const root = resolve("dist");
const port = Number(process.env.PORT ?? 8080);
const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".txt": "text/plain", ".xml": "application/xml" };

createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? "/", "http://localhost");
    const route = pagePath(url.pathname);
    if (route && url.pathname !== route) {
      response.writeHead(308, { Location: `${route}${url.search}` }).end();
      return;
    }
    const pathname = route ? `${route}index.html` : decodeURIComponent(url.pathname);
    const file = resolve(root, `.${pathname}`);
    if (!file.startsWith(`${root}${sep}`)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": `${types[extname(file)] ?? "application/octet-stream"}; charset=utf-8` });
    response.end(body);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      response.writeHead(404).end("Not found");
      return;
    }
    console.error(error);
    response.writeHead(500).end("Unable to serve file");
  }
}).listen(port, "127.0.0.1", () => console.log(`Site available at http://127.0.0.1:${port}/`));
