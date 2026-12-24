import { filterProjects } from "./catalog.js";
import { isTheme, type Theme, type Mode } from "./preferences.js";
import type { Project } from "./discovery.js";

interface GuideActions {
  setTheme: (theme: Theme) => void;
  setMode: (mode: Mode) => void;
  projects: () => Project[];
  discoveryStatus: () => string;
}

export type Command =
  | { kind: "theme"; theme: Theme }
  | { kind: "mode"; mode: Mode }
  | { kind: "find"; query: string }
  | { kind: "page"; path: string }
  | { kind: "help" };

export function parseCommand(input: string): Command {
  const text = input.trim().toLowerCase();
  const theme = text.replace(/^(theme|set theme)\s+/, "");
  if (isTheme(theme)) return { kind: "theme", theme };
  if (text === "agent" || text === "agent mode") return { kind: "mode", mode: "agent" };
  if (text === "human" || text === "human mode") return { kind: "mode", mode: "human" };
  const query = input.trim().replace(/^(find|search)\s+/i, "");
  if (/^(find|search)\s+\S/i.test(input.trim())) return { kind: "find", query };
  const pages: Record<string, string> = { projects: "projects.html", lab: "lab.html", universe: "lab.html", multiverse: "lab.html", about: "about.html", home: "index.html" };
  if (Object.hasOwn(pages, text)) return { kind: "page", path: pages[text] };
  return { kind: "help" };
}

export function initializeGuide(actions: GuideActions): void {
  const dialog = document.getElementById("guide");
  const messages = document.getElementById("guide-messages");
  const form = document.getElementById("guide-form");
  const input = document.getElementById("guide-input");
  if (!(dialog instanceof HTMLDialogElement) || !messages || !(form instanceof HTMLFormElement) || !(input instanceof HTMLInputElement)) {
    throw new Error("Universe navigator markup is incomplete.");
  }
  const guideDialog = dialog;
  const log = messages;
  const commandInput = input;

  function open(): void {
    if (!guideDialog.open) guideDialog.showModal();
    commandInput.focus();
  }
  document.querySelectorAll("[data-open-guide]").forEach(button => button.addEventListener("click", open));
  document.getElementById("close-guide")?.addEventListener("click", () => guideDialog.close());
  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (guideDialog.open) guideDialog.close();
      else open();
    }
  });

  function message(text: string, user = false): HTMLParagraphElement {
    const result = document.createElement("p");
    result.className = user ? "guide-user" : "guide-reply";
    result.textContent = text;
    log.append(result);
    while (log.children.length > 30) log.firstElementChild?.remove();
    log.scrollTop = log.scrollHeight;
    return result;
  }

  function run(text: string): void {
    if (!text.trim()) return;
    message(text, true);
    commandInput.value = "";
    const command = parseCommand(text);
    if (command.kind === "theme") {
      actions.setTheme(command.theme);
      message(`Atmosphere set to ${command.theme}. Your constellation has a new perspective.`);
    } else if (command.kind === "mode") {
      actions.setMode(command.mode);
      guideDialog.close();
    } else if (command.kind === "find") {
      const matches = filterProjects(actions.projects(), command.query, "name");
      const reply = message(matches.length
        ? `Found ${matches.length} matching ${matches.length === 1 ? "project" : "projects"}.`
        : `No matching projects in the current collection. ${actions.discoveryStatus()}`);
      for (const project of matches.slice(0, 5)) {
        const link = document.createElement("a");
        link.href = project.siteUrl;
        link.textContent = `${project.name} ↗`;
        reply.append(link);
      }
      log.scrollTop = log.scrollHeight;
    } else if (command.kind === "page") {
      const reply = message("Your next destination:");
      const link = document.createElement("a");
      link.href = command.path;
      link.textContent = `Open ${text.trim().toLowerCase()} ↗`;
      reply.append(link);
    } else {
      message("These are local shortcuts, not an AI model. Try:\n• find wsl\n• theme midnight / porcelain / aurora\n• agent mode / human mode\n• projects / multiverse / about / home");
    }
  }
  form.addEventListener("submit", event => { event.preventDefault(); run(commandInput.value); });
  document.querySelectorAll<HTMLElement>("[data-command]").forEach(button =>
    button.addEventListener("click", () => run(button.dataset.command ?? "help"))
  );
}
