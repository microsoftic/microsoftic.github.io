import type { Preferences } from "./preferences.js";

export function travelProgress(top: number, height: number, viewport: number): number {
  return Math.max(0, Math.min(1, -top / Math.max(1, height - viewport)));
}

export function initializeMotion(preferences: Preferences): void {
  const root = document.documentElement;
  const control = document.getElementById("motion-toggle");
  if (!(control instanceof HTMLButtonElement)) throw new Error("Motion control is missing.");
  const button = control;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let userPaused = preferences.read("motion") === "paused";
  let pending = 0;
  const stages = Array.from(document.querySelectorAll<HTMLElement>("[data-scroll-stage]"));

  function updateStages(): void {
    pending = 0;
    const enabled = root.dataset.motion !== "paused" && root.dataset.mode !== "agent";
    for (const stage of stages) {
      const rect = stage.getBoundingClientRect();
      const progress = enabled ? travelProgress(rect.top, rect.height, innerHeight) : 0;
      stage.style.setProperty("--travel", String(progress));
      stage.dispatchEvent(new CustomEvent("universe-travel", { detail: progress }));
      const output = stage.querySelector("[data-travel-value]");
      if (output) output.textContent = `${String(Math.round(progress * 100)).padStart(2, "0")}%`;
    }
  }

  function schedule(): void {
    if (!pending) pending = requestAnimationFrame(updateStages);
  }

  function apply(): void {
    const paused = userPaused || reduced.matches;
    root.dataset.motion = paused ? "paused" : "running";
    button.disabled = reduced.matches;
    button.setAttribute("aria-pressed", String(paused));
    button.setAttribute("aria-label", reduced.matches ? "Animations paused by reduced-motion preference" : paused ? "Resume animations" : "Pause animations");
    button.title = reduced.matches ? "Controlled by your system's reduced-motion preference" : paused ? "Resume animations" : "Pause animations";
    button.textContent = paused ? "▷" : "Ⅱ";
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
  apply();
}
