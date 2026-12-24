import { isWorld, type WorldId } from "./universe.js";

interface Point3D { x: number; y: number; z: number }
interface ProjectedPoint { x: number; y: number; depth: number }

export function makeSphere(count: number): Point3D[] {
  return Array.from({ length: count }, (_, index) => {
    const y = 1 - (index / (count - 1)) * 2;
    const radius = Math.sqrt(1 - y * y);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
  });
}

export function makeWorld(count: number, world: WorldId): Point3D[] {
  if (world === "microsoftic") return makeSphere(count);
  return Array.from({ length: count }, (_, index) => {
    if (world === "workspace") {
      const progress = Math.floor(index / 2) / Math.max(1, Math.ceil(count / 2) - 1);
      const angle = progress * Math.PI * 4 + (index % 2) * Math.PI;
      return { x: Math.cos(angle) * .7, y: progress * 2 - 1, z: Math.sin(angle) * .7 };
    }
    const columns = Math.ceil(Math.sqrt(count));
    const x = ((index % columns) / Math.max(1, columns - 1) - .5) * 1.8;
    const y = (Math.floor(index / columns) / Math.max(1, Math.ceil(count / columns) - 1) - .5) * 1.8;
    return { x, y, z: Math.sin(x * 3) * Math.cos(y * 3) * .35 };
  });
}

export function projectPoint(point: Point3D, yaw: number, pitch: number, size: number): ProjectedPoint {
  const x = point.x * Math.cos(yaw) - point.z * Math.sin(yaw);
  const z = point.x * Math.sin(yaw) + point.z * Math.cos(yaw);
  const y = point.y * Math.cos(pitch) - z * Math.sin(pitch);
  const depth = point.y * Math.sin(pitch) + z * Math.cos(pitch);
  const perspective = 3.8 / (3.8 - depth);
  return { x: x * size * perspective, y: y * size * perspective, depth };
}

export function initializeScene(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("2d");
  if (!context) {
    const note = document.createElement("p");
    note.className = "notice";
    note.textContent = "The 3D canvas is unavailable in this browser. You can still explore every project and page.";
    canvas.replaceWith(note);
    return;
  }
  const ctx = context;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const scene = canvas.closest("[data-scene]") ?? canvas.parentElement;
  const stage = canvas.closest("[data-scroll-stage]");
  const initialWorld = new URLSearchParams(location.search).get("world");
  let world: WorldId = isWorld(initialWorld) ? initialWorld : "microsoftic";
  let paused = false;
  let visible = false;
  let travel = 0;
  let yaw = .3;
  let pitch = -.25;
  let speed = 1;
  let zoom = 1;
  let points = makeWorld(100, world);
  let links: [number, number][] = [];
  let width = 0;
  let height = 0;
  let accent = "";
  let secondary = "";
  let line = "";
  let background = "";
  let dragging = false;
  let previousX = 0;
  let previousY = 0;
  let frame = 0;
  let lastTime = 0;
  const pauseButton = scene?.querySelector<HTMLButtonElement>("[data-scene-pause]");
  const speedInput = document.getElementById("scene-speed");
  const densityInput = document.getElementById("scene-density");
  const zoomInput = document.getElementById("scene-zoom");

  function updateLinks(): void {
    links = [];
    for (let a = 0; a < points.length; a++) {
      for (let b = a + 1; b < points.length; b++) {
        const distance = Math.hypot(points[a].x - points[b].x, points[a].y - points[b].y, points[a].z - points[b].z);
        if (distance < 3.7 / Math.sqrt(points.length)) links.push([a, b]);
      }
    }
  }

  function readColors(): void {
    const style = getComputedStyle(document.documentElement);
    accent = style.getPropertyValue("--accent").trim();
    secondary = style.getPropertyValue("--secondary").trim();
    line = style.getPropertyValue("--line").trim();
    background = style.getPropertyValue("--scene-bg").trim();
  }

  function draw(): void {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const size = Math.min(width, height) * .31 * zoom * (1 + travel * .22);
    const cameraYaw = yaw + travel * Math.PI * 1.4;
    const cameraPitch = pitch + Math.sin(travel * Math.PI) * .35;
    const centerX = width / 2;
    const centerY = height / 2;
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.strokeStyle = line;
    ctx.lineWidth = .65;
    ctx.beginPath();
    ctx.moveTo(-width / 2, 0); ctx.lineTo(width / 2, 0);
    ctx.moveTo(0, -height / 2); ctx.lineTo(0, height / 2);
    ctx.stroke();
    ctx.setLineDash([2, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const projected = points.map(point => projectPoint(point, cameraYaw, cameraPitch, size));
    for (const [a, b] of links) {
      const start = projected[a];
      const end = projected[b];
      ctx.globalAlpha = .12 + ((start.depth + end.depth + 2) / 4) * .44;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    }

    const sorted = [...projected].sort((a, b) => a.depth - b.depth);
    for (const point of sorted) {
      ctx.globalAlpha = Math.min(1, .35 + (point.depth + 1) * .3);
      ctx.fillStyle = point.depth > .35 ? accent : secondary;
      ctx.beginPath();
      ctx.arc(point.x, point.y, 1 + (point.depth + 1) * .85, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let ring = 0; ring < 3; ring++) {
      ctx.globalAlpha = .35;
      ctx.strokeStyle = ring === 1 ? secondary : accent;
      ctx.beginPath();
      for (let step = 0; step <= 100; step++) {
        const angle = step / 100 * Math.PI * 2;
        const point = projectPoint({
          x: Math.cos(angle) * 1.2,
          y: Math.sin(angle) * Math.sin(ring * 1.1 + .3) * 1.2,
          z: Math.sin(angle) * Math.cos(ring * 1.1 + .3) * 1.2
        }, -cameraYaw * .45, cameraPitch, size);
        if (step === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * .2);
    gradient.addColorStop(0, secondary);
    gradient.addColorStop(.15, accent);
    gradient.addColorStop(1, background);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, size * .17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function animate(time: number): void {
    frame = 0;
    const delta = lastTime ? Math.min(time - lastTime, 50) : 0;
    lastTime = time;
    if (!dragging) yaw += delta * .00012 * speed;
    draw();
    if (canAnimate()) frame = requestAnimationFrame(animate);
  }

  function canAnimate(): boolean {
    return !paused && visible && !document.hidden &&
      document.documentElement.dataset.mode !== "agent" && document.documentElement.dataset.motion !== "paused";
  }

  function updatePlayback(): void {
    const globallyPaused = document.documentElement.dataset.motion === "paused";
    pauseButton?.setAttribute("aria-pressed", String(paused || globallyPaused));
    pauseButton?.setAttribute("aria-label", globallyPaused ? "Scene motion paused globally" : paused ? "Resume scene animation" : "Pause scene animation");
    if (pauseButton) {
      pauseButton.disabled = globallyPaused;
      pauseButton.textContent = globallyPaused ? "Motion paused" : paused ? "▷ Resume" : "Ⅱ Pause";
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    if (canAnimate()) frame = requestAnimationFrame(animate);
    else draw();
  }

  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    updatePlayback();
  }).observe(canvas);

  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }).observe(canvas);

  canvas.addEventListener("pointerdown", event => {
    dragging = true;
    previousX = event.clientX;
    previousY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", event => {
    if (!dragging) return;
    yaw += (event.clientX - previousX) * .008;
    pitch = Math.max(-1.3, Math.min(1.3, pitch + (event.clientY - previousY) * .008));
    previousX = event.clientX;
    previousY = event.clientY;
    draw();
  });
  const stopDrag = () => { dragging = false; };
  canvas.addEventListener("pointerup", stopDrag);
  canvas.addEventListener("pointercancel", stopDrag);
  canvas.addEventListener("lostpointercapture", stopDrag);
  pauseButton?.addEventListener("click", () => { paused = !paused; updatePlayback(); });
  motion.addEventListener("change", updatePlayback);
  document.addEventListener("visibilitychange", updatePlayback);
  document.addEventListener("motion-change", () => {
    if (document.documentElement.dataset.motion === "paused") travel = 0;
    updatePlayback();
  });
  stage?.addEventListener("universe-travel", event => {
    if (!(event instanceof CustomEvent) || typeof event.detail !== "number") return;
    travel = paused || document.documentElement.dataset.motion === "paused" ? 0 : event.detail;
    if (visible && document.documentElement.dataset.mode !== "agent") draw();
  });
  document.addEventListener("world-change", event => {
    if (!(event instanceof CustomEvent) || !isWorld(event.detail)) return;
    world = event.detail;
    points = makeWorld(points.length, world);
    updateLinks();
    draw();
  });
  document.addEventListener("theme-change", () => { readColors(); draw(); });
  document.addEventListener("mode-change", () => {
    if (document.documentElement.dataset.mode === "agent") {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
    } else updatePlayback();
  });

  function updateOutput(id: string, value: string): void {
    const output = document.getElementById(id);
    if (output) output.textContent = value;
  }
  if (speedInput instanceof HTMLInputElement) speedInput.addEventListener("input", () => {
    speed = Number(speedInput.value);
    updateOutput("speed-value", `${speed.toFixed(1)}×`);
  });
  if (densityInput instanceof HTMLInputElement) densityInput.addEventListener("input", () => {
    points = makeWorld(Number(densityInput.value), world);
    updateLinks();
    updateOutput("density-value", `${points.length} nodes`);
    draw();
  });
  if (zoomInput instanceof HTMLInputElement) zoomInput.addEventListener("input", () => {
    zoom = Number(zoomInput.value);
    updateOutput("zoom-value", `${zoom.toFixed(1)}×`);
    draw();
  });
  document.getElementById("scene-reset")?.addEventListener("click", () => {
    yaw = .3; pitch = -.25; speed = 1; zoom = 1;
    points = makeWorld(100, world);
    updateLinks();
    if (speedInput instanceof HTMLInputElement) speedInput.value = "1";
    if (densityInput instanceof HTMLInputElement) densityInput.value = "100";
    if (zoomInput instanceof HTMLInputElement) zoomInput.value = "1";
    updateOutput("speed-value", "1.0×");
    updateOutput("density-value", "100 nodes");
    updateOutput("zoom-value", "1.0×");
    draw();
  });
  readColors();
  updateLinks();
  updatePlayback();
}
