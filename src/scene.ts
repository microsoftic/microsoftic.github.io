import { pointForNode, type MapNode } from "./network.js";

interface Point3D { x: number; y: number; z: number }
interface ProjectedPoint { x: number; y: number; depth: number }

export function focusForPoint(point: Point3D): { yaw: number; pitch: number } {
  return { yaw: Math.atan2(point.x, point.z), pitch: Math.atan2(point.y, Math.hypot(point.x, point.z)) + .35 };
}

export function approachAngle(current: number, target: number, amount: number): number {
  return current + Math.atan2(Math.sin(target - current), Math.cos(target - current)) * amount;
}

export function projectPoint(point: Point3D, yaw: number, pitch: number, size: number): ProjectedPoint {
  const x = point.x * Math.cos(yaw) - point.z * Math.sin(yaw);
  const z = point.x * Math.sin(yaw) + point.z * Math.cos(yaw);
  const y = point.y * Math.cos(pitch) - z * Math.sin(pitch);
  const depth = point.y * Math.sin(pitch) + z * Math.cos(pitch);
  const perspective = 3.8 / (3.8 - depth);
  return { x: x * size * perspective, y: y * size * perspective, depth };
}

export function initializeScene(initialNodes: MapNode[], notify: (message: string) => void): (nodes: MapNode[]) => void {
  const canvas = document.getElementById("connection-canvas");
  const layer = document.getElementById("connection-nodes");
  const stage = document.getElementById("connection-stage");
  const home = document.getElementById("connection-home");
  const dialog = document.getElementById("connection-dialog");
  const openButton = document.getElementById("map-toggle");
  const closeButton = document.getElementById("close-map");
  const core = document.getElementById("connection-core");
  if (!(canvas instanceof HTMLCanvasElement) || !layer || !stage || !home ||
      !(dialog instanceof HTMLDialogElement) || !(openButton instanceof HTMLButtonElement) || !closeButton || !core) {
    throw new Error("Connected map markup is incomplete.");
  }
  const surface = canvas;
  const nodeLayer = layer;
  const scene = stage;
  const sceneHome = home;
  const mapDialog = dialog;
  const opener = openButton;
  const brand = core;
  const ctx = canvas.getContext("2d");
  if (!ctx) notify("3D drawing is unavailable. Use the Connections page's text links to reach every section and project.");
  const compact = matchMedia("(max-width: 900px)");
  let nodes: MapNode[] = [];
  let points: Point3D[] = [];
  let anchors: HTMLAnchorElement[] = [];
  let links: [number, number][] = [];
  let width = 0, height = 0, yaw = 0, pitch = 0, progress = 0, targetProgress = 0;
  let cameraYaw = .3, cameraPitch = -.2, targetYaw = .3, targetPitch = -.2, orbit = 0;
  let frame = 0, lastTime = 0, speed = 1, zoom = 1;
  let hover = false, focus = false, dragging = false, previousX = 0, previousY = 0;
  let accent = "", secondary = "", line = "";
  let activeHref = "";

  function enabled(): boolean {
    return document.documentElement.dataset.motion !== "paused" && document.documentElement.dataset.mode !== "agent";
  }
  function canAnimate(): boolean {
    return enabled() && !document.hidden && !hover && !focus;
  }
  function colors(): void {
    const style = getComputedStyle(document.documentElement);
    accent = style.getPropertyValue("--accent").trim();
    secondary = style.getPropertyValue("--secondary").trim();
    line = style.getPropertyValue("--line").trim();
  }
  function draw(): void {
    if (!width || !height || document.documentElement.dataset.mode === "agent") return;
    ctx?.clearRect(0, 0, width, height);
    const centerX = width * .5, centerY = height * .48;
    const size = Math.min(width * .32, height * .31) * zoom;
    const viewYaw = cameraYaw + yaw + orbit + Math.sin(progress * Math.PI * 2) * .06;
    const viewPitch = cameraPitch + pitch + Math.sin(orbit * .7) * .04;
    const projected = points.map(point => projectPoint(point, viewYaw, viewPitch, size));
    if (ctx) {
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.lineWidth = .7;
      ctx.strokeStyle = line;
      ctx.globalAlpha = .6;
      const step = Math.max(34, size / 5);
      for (let column = -4; column <= 4; column++) {
        ctx.beginPath();
        ctx.moveTo(column * step, size * .85); ctx.lineTo(column * step * .45, size * .2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-size * 1.35, size * (.2 + (column + 4) * .08));
        ctx.lineTo(size * 1.35, size * (.2 + (column + 4) * .08));
        ctx.stroke();
      }
      for (let ring = 0; ring < 3; ring++) {
        ctx.strokeStyle = ring === 1 ? secondary : accent;
        ctx.globalAlpha = .3;
        ctx.beginPath();
        for (let index = 0; index <= 100; index++) {
          const angle = index * Math.PI / 50;
          const point = projectPoint({ x: Math.cos(angle) * 1.28, y: Math.sin(angle) * Math.sin(ring + .3), z: Math.sin(angle) * Math.cos(ring + .3) }, -viewYaw * .4, viewPitch, size);
          if (index === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        }
        ctx.stroke();
      }
      for (const [a, b] of links) {
        ctx.globalAlpha = .14 + (projected[a].depth + projected[b].depth + 2) * .07;
        ctx.strokeStyle = nodes[a].href === activeHref || nodes[b].href === activeHref ? accent : secondary;
        ctx.beginPath();
        ctx.moveTo(projected[a].x, projected[a].y);
        ctx.lineTo(projected[b].x, projected[b].y);
        ctx.stroke();
      }
      ctx.restore();
    }
    projected.forEach((point, index) => {
      const anchor = anchors[index];
      anchor.style.transform = `translate3d(${centerX + point.x}px, ${centerY + point.y}px, 0)`;
      anchor.style.zIndex = String(Math.round((point.depth + 1) * 10) + 1);
      anchor.style.setProperty("--depth-opacity", String(.55 + (point.depth + 1) * .2));
    });
    brand.style.transform = `translate(-50%, -50%) perspective(600px) rotateX(${Math.sin(orbit * .7) * 10}deg) rotateY(${Math.sin(orbit) * 16}deg)`;
  }
  function animate(time: number): void {
    frame = 0;
    const delta = lastTime ? Math.min(time - lastTime, 50) : 0;
    lastTime = time;
    if (!dragging) orbit += delta * .0001 * speed;
    cameraYaw = approachAngle(cameraYaw, targetYaw, .09);
    cameraPitch += (targetPitch - cameraPitch) * .09;
    progress += (targetProgress - progress) * .09;
    draw();
    if (canAnimate()) frame = requestAnimationFrame(animate);
  }
  function playback(): void {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; lastTime = 0;
    if (canAnimate()) frame = requestAnimationFrame(animate);
    else draw();
  }
  function accessibility(): void {
    const reading = document.documentElement.dataset.mode === "agent";
    scene.inert = reading || (compact.matches && !mapDialog.open);
    scene.setAttribute("aria-hidden", String(scene.inert));
    opener.hidden = reading;
  }
  function updateNodes(next: MapNode[]): void {
    const focusedId = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.nodeId : undefined;
    nodes = next;
    points = nodes.map(node => pointForNode(node.id));
    links = [];
    for (let index = 0; index < points.length; index++) {
      const distances = points.map((point, other) => ({ other, distance: Math.hypot(point.x - points[index].x, point.y - points[index].y, point.z - points[index].z) }))
        .filter(item => item.other !== index).sort((a, b) => a.distance - b.distance);
      const neighbors = new Set([...(distances.slice(0, 3).map(item => item.other)), (index + 1) % points.length]);
      for (const other of neighbors) if (index < other || other === 0 && index > 0) links.push([index, other]);
    }
    anchors = nodes.map(node => {
      const anchor = document.createElement("a");
      anchor.href = node.href;
      anchor.className = "network-node";
      anchor.dataset.nodeId = node.id;
      anchor.dataset.kind = node.kind;
      anchor.dataset.featured = String(/#(purpose|team|connections|directory)$/.test(node.href));
      anchor.setAttribute("aria-label", `${node.kind === "project" ? "Project" : "Section"}: ${node.label}`);
      const text = document.createElement("span");
      text.textContent = node.label;
      anchor.append(text);
      if (anchor.dataset.featured === "true") {
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("class", "node-icon");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("aria-hidden", "true");
        const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
        const name = node.href.endsWith("#directory") ? "desktop" : node.href.endsWith("#connections") ? "code" : "grid";
        use.setAttribute("href", `/icons/fluent.svg#${name}`);
        icon.append(use);
        anchor.append(icon);
      }
      return anchor;
    });
    nodeLayer.replaceChildren(...anchors);
    document.querySelectorAll("[data-connection-count]").forEach(output => { output.textContent = String(nodes.length); });
    if (focusedId) anchors.find(anchor => anchor.dataset.nodeId === focusedId)?.focus({ preventScroll: true });
    highlight(activeHref);
    draw();
  }
  function highlight(href: string): void {
    const changed = activeHref !== href;
    activeHref = href;
    anchors.forEach((anchor, index) => {
      if (nodes[index].href === href) anchor.setAttribute("aria-current", "location");
      else anchor.removeAttribute("aria-current");
    });
    if (changed) aimAtSection();
  }
  function aimAtSection(): void {
    if (!enabled()) return;
    const point = points[nodes.findIndex(node => node.href === activeHref)];
    if (!point) return;
    const target = focusForPoint(point);
    cameraYaw += yaw + orbit; cameraPitch += pitch + Math.sin(orbit * .7) * .04;
    yaw = 0; pitch = 0; orbit = 0;
    targetYaw = target.yaw; targetPitch = target.pitch;
    if (!canAnimate()) { cameraYaw = targetYaw; cameraPitch = targetPitch; }
  }
  opener.addEventListener("click", () => {
    mapDialog.append(scene);
    mapDialog.showModal();
    opener.setAttribute("aria-expanded", "true");
    accessibility();
    closeButton.focus();
  });
  closeButton.addEventListener("click", () => mapDialog.close());
  mapDialog.addEventListener("keydown", event => {
    if (event.key === "Escape") { event.preventDefault(); mapDialog.close(); }
  });
  mapDialog.addEventListener("close", () => {
    sceneHome.append(scene);
    opener.setAttribute("aria-expanded", "false");
    hover = false; focus = false;
    accessibility(); playback();
    opener.focus({ preventScroll: true });
  });
  scene.addEventListener("click", event => {
    if (event.target instanceof Element && event.target.closest("a") && mapDialog.open) mapDialog.close();
  });
  scene.addEventListener("pointerenter", () => { hover = true; playback(); });
  scene.addEventListener("pointerleave", () => { hover = false; playback(); });
  scene.addEventListener("focusin", () => { focus = true; playback(); });
  scene.addEventListener("focusout", () => { focus = scene.contains(document.activeElement); playback(); });
  surface.addEventListener("pointerdown", event => {
    dragging = true; previousX = event.clientX; previousY = event.clientY;
    surface.setPointerCapture(event.pointerId);
  });
  surface.addEventListener("pointermove", event => {
    if (!dragging) return;
    yaw += (event.clientX - previousX) * .008;
    pitch = Math.max(-1.2, Math.min(1.2, pitch + (event.clientY - previousY) * .008));
    previousX = event.clientX; previousY = event.clientY;
    draw();
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) surface.addEventListener(event, () => { dragging = false; });
  new ResizeObserver(() => {
    width = surface.clientWidth; height = surface.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    surface.width = width * ratio; surface.height = height * ratio;
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }).observe(surface);
  document.addEventListener("scene-travel", event => {
    if (!(event instanceof CustomEvent) || typeof event.detail !== "number") return;
    if (!enabled()) return;
    targetProgress = event.detail;
    if (!canAnimate()) { progress = targetProgress; draw(); }
  });
  document.addEventListener("section-change", event => {
    if (event instanceof CustomEvent && typeof event.detail === "string") { highlight(event.detail); draw(); }
  });
  document.addEventListener("motion-change", () => {
    if (!enabled()) targetProgress = progress;
    else aimAtSection();
    playback();
  });
  document.addEventListener("theme-change", () => { colors(); draw(); });
  document.addEventListener("mode-change", () => {
    if (document.documentElement.dataset.mode === "agent" && mapDialog.open) mapDialog.close();
    accessibility(); playback();
  });
  document.addEventListener("visibilitychange", playback);
  document.addEventListener("page-change", () => {
    for (const [id, value, outputId] of [["scene-speed", speed, "speed-value"], ["scene-zoom", zoom, "zoom-value"]] as const) {
      const input = document.getElementById(id);
      if (input instanceof HTMLInputElement) input.value = String(value);
      const output = document.getElementById(outputId);
      if (output) output.textContent = `${value.toFixed(1)}×`;
    }
    draw();
  });
  compact.addEventListener("change", accessibility);
  document.addEventListener("input", event => {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.target.id === "scene-speed") speed = Number(event.target.value);
    if (event.target.id === "scene-zoom") zoom = Number(event.target.value);
    const output = document.getElementById(event.target.id === "scene-speed" ? "speed-value" : event.target.id === "scene-zoom" ? "zoom-value" : "");
    if (output) output.textContent = `${Number(event.target.value).toFixed(1)}×`;
    draw();
  });
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element) || !event.target.closest("#scene-reset")) return;
    yaw = 0; pitch = 0; speed = 1; zoom = 1;
    aimAtSection();
    for (const id of ["scene-speed", "scene-zoom"]) {
      const input = document.getElementById(id);
      if (input instanceof HTMLInputElement) { input.value = "1"; input.dispatchEvent(new Event("input", { bubbles: true })); }
    }
    draw();
  });
  colors(); updateNodes(initialNodes); accessibility(); playback();
  return updateNodes;
}
