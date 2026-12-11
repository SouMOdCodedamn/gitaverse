// Types and helpers for public/data/bg/graph.json (built by scripts/build-graph.mjs).
export type NodeKind = "core" | "section" | "chapter" | "verse" | "domain" | "concept" | "situation" | "speaker" | "question";
export type LinkType =
  | "in-section" | "belongs-to" | "spoke" | "next-verse" | "refers-to" | "teaches" | "mentions"
  | "helps-with" | "asks" | "answered-in" | "heart" | "part-of";
/** Evidence code (see scripts/evidence.mjs) and review status of a link. */
export type EvidenceCode = "dt" | "ps" | "cv" | "ss" | "pi" | "ma";

export type GNode = {
  id: string;
  kind: NodeKind;
  label: string;
  sub?: string;
  chapter?: number;
  section?: string;
  n?: number;
  words?: string[];
  asks?: string[];
  answer?: [string, string];
  pos: [number, number, number];
};
export type GLink = { source: string; target: string; type: LinkType; weight: number; ev?: EvidenceCode; st?: "v" | "p" };

export const EVIDENCE_LABEL: Record<EvidenceCode, string> = {
  dt: "In the verse",
  ps: "In the purport",
  cv: "Cited in the purport",
  ss: "Book structure",
  pi: "Editorial reading",
  ma: "Applied to life",
};
export type Graph = { version: number; stats: { nodes: number; links: number }; nodes: GNode[]; links: GLink[] };

export const KIND_INFO: Record<NodeKind, { label: string; color: string; size: number }> = {
  core: { label: "Śrī Kṛṣṇa", color: "#f4b942", size: 14 },
  section: { label: "Three sixes", color: "#6f8fd8", size: 9 },
  chapter: { label: "Chapters", color: "#e58f3c", size: 7 },
  verse: { label: "Verses", color: "#cfc6b4", size: 1.4 },
  domain: { label: "Domains (tattvas)", color: "#b48ae0", size: 7 },
  concept: { label: "Teachings", color: "#3fb6a8", size: 4.5 },
  situation: { label: "Life situations", color: "#e2718a", size: 4.5 },
  speaker: { label: "Speakers", color: "#86b85c", size: 5 },
  question: { label: "Arjuna's questions", color: "#f08a5d", size: 3.5 },
};

export const LINK_LABEL: Record<LinkType, string> = {
  "in-section": "part of",
  "belongs-to": "in",
  spoke: "spoke",
  "next-verse": "next",
  "refers-to": "refers to",
  teaches: "teaches",
  mentions: "mentions",
  "helps-with": "helps with",
  asks: "asks in",
  "answered-in": "answered in",
  heart: "heart of the Gītā",
  "part-of": "in domain",
};

/** Neighbours of a node with the relation, strongest first. */
export function neighbours(graph: Graph, id: string) {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const out: { node: GNode; type: LinkType; dir: "out" | "in"; weight: number; pending: boolean }[] = [];
  for (const l of graph.links) {
    if (l.source === id && byId.has(l.target)) out.push({ node: byId.get(l.target)!, type: l.type, dir: "out", weight: l.weight, pending: l.st === "p" });
    else if (l.target === id && byId.has(l.source)) out.push({ node: byId.get(l.source)!, type: l.type, dir: "in", weight: l.weight, pending: l.st === "p" });
  }
  return out.sort((a, b) => b.weight - a.weight);
}

/** Link target ids are strings in the JSON, but the 3D library replaces them with objects. */
export const endId = (e: unknown): string => (typeof e === "object" && e ? (e as { id: string }).id : (e as string));
