export const pages = [
  { id: "home", path: "/", legacy: "index.html", title: "Intelligence, made useful", description: "Microsoftic is an independent team building AI applications, practical solutions, thoughtful products, SDKs, and developer tools around the Microsoft ecosystem." },
  { id: "projects", path: "/projects/", legacy: "projects.html", title: "Our projects", description: "Explore real Microsoftic projects. Public GitHub Pages websites join the collection and connected map automatically." },
  { id: "lab", path: "/connections/", legacy: "lab.html", title: "Connections", description: "Explore the connections between Microsoftic's ideas, capabilities, team, and live projects. Every point leads somewhere real." },
  { id: "about", path: "/about/", legacy: "about.html", title: "Our team & vision", description: "Our ambition: close the distance between what AI makes possible and what people can actually use. Meet the independent Microsoftic team." }
] as const;

export function pagePath(pathname: string): string | undefined {
  return pages.find(page => pathname === page.path || page.path !== "/" && pathname === page.path.slice(0, -1) ||
    pathname === `/${page.legacy}` || pathname === `${page.path}index.html`)?.path;
}
