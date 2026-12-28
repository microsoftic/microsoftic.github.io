import type { Preferences } from "./preferences.js";

export function travelProgress(offset: number, height: number, viewport: number): number {
  return Math.max(0, Math.min(1, offset / Math.max(1, height - viewport)));
}

export function sectionTravel(top: number, viewport: number): number {
  return Math.max(-1, Math.min(1, (top - viewport * .25) / Math.max(1, viewport * .75)));
}

export function sectionPose(travel: number): { shift: number; depth: number; tilt: number; opacity: number } {
  const position = Math.max(-1, Math.min(1, travel));
  return { shift: position * 72, depth: -320 * position * position, tilt: position * 7, opacity: 1 - Math.abs(position) * .15 };
}

export function initializeMotion(preferences: Preferences): void {
  const root = document.documentElement;
  const control = document.getElementById("motion-toggle");
  if (!(control instanceof HTMLButtonElement)) throw new Error("Motion control is missing.");
  const button = control;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let userPaused = preferences.read("motion") === "paused";
  let pending = 0;

  function prepareSections(): void {
    for (const section of Array.from(document.querySelectorAll<HTMLElement>("#human-view [data-map-label]"))) {
      let layer: HTMLDivElement | undefined;
      for (const child of Array.from(section.children)) {
        if (child.matches(".depth-layer, [data-map-label]") || child.querySelector("[data-map-label]")) {
          layer = undefined;
          continue;
        }
        if (!layer) {
          layer = document.createElement("div");
          layer.className = "depth-layer";
          section.insertBefore(layer, child);
        }
        layer.append(child);
      }
    }
  }

  function update(): void {
    pending = 0;
    const enabled = root.dataset.motion !== "paused" && root.dataset.mode !== "agent";
    const progress = enabled ? travelProgress(scrollY, document.documentElement.scrollHeight, innerHeight) : 0;
    root.style.setProperty("--travel", String(progress));
    document.dispatchEvent(new CustomEvent("scene-travel", { detail: progress }));
    const sections = Array.from(document.querySelectorAll<HTMLElement>("#human-view [data-map-label]"));
    for (const section of sections) {
      const bounds = section.getBoundingClientRect();
      const travel = enabled ? sectionTravel(bounds.top, innerHeight) : 0;
      const pose = sectionPose(travel);
      section.style.setProperty("--section-shift", `${pose.shift.toFixed(2)}px`);
      section.style.setProperty("--section-depth", `${pose.depth.toFixed(2)}px`);
      section.style.setProperty("--section-tilt", `${pose.tilt.toFixed(2)}deg`);
      section.style.setProperty("--section-opacity", String(pose.opacity));
      section.dataset.inView = String(bounds.top < innerHeight * .85 && bounds.bottom > innerHeight * .15);
    }
    const active = sections.filter(section => section.getBoundingClientRect().top <= innerHeight * .45).at(-1) ?? sections[0];
    if (active) {
      const page = document.body.dataset.path;
      document.dispatchEvent(new CustomEvent("section-change", { detail: `${page}#${active.id}` }));
      const label = document.getElementById("active-section");
      if (label) label.textContent = active.dataset.mapLabel ?? "";
    }
    document.querySelectorAll("[data-travel-value]").forEach(output => { output.textContent = `${Math.round(progress * 100)}%`; });
  }
  function schedule(): void {
    if (!pending) pending = requestAnimationFrame(update);
  }
  function apply(): void {
    const paused = userPaused || reduced.matches;
    root.dataset.motion = paused ? "paused" : "running";
    button.disabled = reduced.matches;
    button.setAttribute("aria-pressed", String(paused));
    button.setAttribute("aria-label", reduced.matches ? "Animations paused by reduced-motion preference" : paused ? "Resume animations" : "Pause animations");
    button.title = reduced.matches ? "Controlled by your system's reduced-motion preference" : paused ? "Resume animations" : "Pause animations";
    button.textContent = paused ? "▷" : "Ⅱ";
    const status = document.getElementById("motion-status");
    if (status) status.textContent = paused
      ? reduced.matches ? "Motion paused by your system preference." : "Motion paused. Resume using the header control."
      : "Scroll to bring each section and its point forward.";
    document.dispatchEvent(new Event("motion-change"));
    schedule();
  }
  button.addEventListener("click", () => {
    userPaused = !userPaused;
    preferences.write("motion", userPaused ? "paused" : "running");
    apply();
  });
  reduced.addEventListener("change", apply);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule, { passive: true });
  document.addEventListener("mode-change", schedule);
  document.addEventListener("page-change", () => { prepareSections(); schedule(); });
  const main = document.getElementById("main");
  if (main) new ResizeObserver(schedule).observe(main);
  prepareSections(); apply();
}
