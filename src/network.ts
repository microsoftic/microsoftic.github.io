import type { Project } from "./discovery.js";
import { pages } from "./site.js";

export interface MapNode {
  id: string;
  label: string;
  href: string;
  kind: "section" | "project";
}

export function isSectionNode(value: unknown): value is MapNode {
  if (!value || typeof value !== "object") return false;
  const node = value as Record<string, unknown>;
  return typeof node.id === "string" && typeof node.label === "string" &&
    typeof node.href === "string" && /^\/(?:[\w-]+\/)?#[\w-]+$/.test(node.href) &&
    pages.some(page => typeof node.href === "string" && node.href.startsWith(`${page.path}#`)) &&
    node.kind === "section";
}

export function buildNetwork(sections: readonly MapNode[], projects: readonly Project[]): MapNode[] {
  const nodes: MapNode[] = [...sections, ...projects.map(project => ({
    id: `project:${project.name}`,
    label: project.name,
    href: project.siteUrl,
    kind: "project" as const
  }))];
  return Array.from(new Map(nodes.map(node => [node.id, node])).values());
}

export function pointForNode(id: string): { x: number; y: number; z: number } {
  function hash(text: string): number {
    let value = 2166136261;
    for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index), 16777619);
    return (value >>> 0) / 4294967296;
  }
  const y = hash(`${id}:latitude`) * 1.8 - .9;
  const angle = hash(`${id}:longitude`) * Math.PI * 2;
  const radius = Math.sqrt(1 - y * y);
  return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
}
