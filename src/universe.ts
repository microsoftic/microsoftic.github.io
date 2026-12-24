export const worlds = {
  microsoftic: {
    title: "Microsoftic Universe",
    label: "01 / OUR HOME UNIVERSE",
    description: "Independent projects, connected by curiosity. Explore a spherical constellation of the tools we build around the Microsoft ecosystem.",
    url: "projects.html",
    action: "Explore our projects ↗"
  },
  workspace: {
    title: "Workspace Universe",
    label: "02 / WINDOWS & WSL WORKFLOWS",
    description: "A double-helix view of connected development workflows. Visit our WSL Desktop project for Windows, containers, WSL distributions, and Kubernetes.",
    url: "https://microsoftic.github.io/com.wslc.desktop/",
    action: "Explore WSL Desktop ↗"
  },
  fluent: {
    title: "Design Universe",
    label: "03 / MICROSOFT FLUENT DESIGN",
    description: "A dimensional field of modular panes. Explore Microsoft's open-source Fluent UI System Icons, used here alongside our original compass identity under the MIT license.",
    url: "https://github.com/microsoft/fluentui-system-icons",
    action: "Explore Fluent UI icons ↗"
  }
} as const;

export type WorldId = keyof typeof worlds;

export function isWorld(value: string | null): value is WorldId {
  return value !== null && Object.hasOwn(worlds, value);
}

export function initializeUniverse(): void {
  const title = document.getElementById("world-title");
  if (!title) return;
  const description = document.getElementById("world-description");
  const label = document.getElementById("world-label");
  const link = document.getElementById("world-link");
  if (!description || !label || !(link instanceof HTMLAnchorElement)) throw new Error("Multiverse detail panel is incomplete.");
  const destination = link;
  const heading = title;
  const body = description;
  const eyebrow = label;

  function select(world: WorldId, updateUrl = true): void {
    const data = worlds[world];
    heading.textContent = data.title;
    body.textContent = data.description;
    eyebrow.textContent = data.label;
    destination.href = data.url;
    destination.textContent = data.action;
    document.documentElement.dataset.world = world;
    document.querySelectorAll<HTMLElement>("[data-world-choice]").forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.worldChoice === world))
    );
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set("world", world);
      history.replaceState(null, "", url);
    }
    document.dispatchEvent(new CustomEvent("world-change", { detail: world }));
  }
  document.querySelectorAll<HTMLElement>("[data-world-choice]").forEach(button => button.addEventListener("click", () => {
    const world = button.dataset.worldChoice ?? null;
    if (isWorld(world)) select(world);
  }));
  const initial = new URLSearchParams(location.search).get("world");
  select(isWorld(initial) ? initial : "microsoftic", false);
}
