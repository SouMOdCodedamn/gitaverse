// Lineage: for any point (a verse, teaching, life situation, question, chapter…), what leads to it and what follows from it.
import type { GLink, GNode, Graph, LinkType } from "./graph";
export const linkKey = (l: GLink) => `${l.source}|${l.target}|${l.type}`;

/** links: for each item, the graph link that put it here (absent for computed groups). */
export type LineageGroup = { title: string; items: GNode[]; total: number; links: Record<string, GLink> };
export type Lineage = { left: LineageGroup[]; right: LineageGroup[] };

type Rule = { side: "left" | "right"; title: string; order: number };

// Keyed by `${link type}|${direction seen from the focus}`.
const RULES: Record<string, Rule> = {
  "heart|in": { side: "left", title: "Called the heart of the Gītā", order: 0 },
  "spoke|in": { side: "left", title: "Spoken by", order: 1 },
  "answered-in|in": { side: "left", title: "Answers Arjuna's question", order: 2 },
  "asks|out": { side: "left", title: "Asked in", order: 2 },
  "next-verse|in": { side: "left", title: "Comes after", order: 3 },
  "refers-to|in": { side: "left", title: "Pointed to from", order: 4 },
  "teaches|in": { side: "left", title: "Taught in these verses", order: 5 },
  "helps-with|in": { side: "left", title: "Verses that help", order: 5 },
  "mentions|in": { side: "left", title: "Also touched on in", order: 6 },
  "belongs-to|out": { side: "left", title: "In chapter", order: 7 },
  "part-of|out": { side: "left", title: "In domain", order: 0 },
  "in-section|out": { side: "left", title: "Part of", order: 7 },

  "next-verse|out": { side: "right", title: "Comes next", order: 0 },
  "asks|in": { side: "right", title: "Raises Arjuna's question", order: 1 },
  "answered-in|out": { side: "right", title: "Answered in", order: 1 },
  "teaches|out": { side: "right", title: "Teaches", order: 2 },
  "helps-with|out": { side: "right", title: "Helps with", order: 3 },
  "refers-to|out": { side: "right", title: "Points to", order: 4 },
  "mentions|out": { side: "right", title: "Touches on", order: 5 },
  "spoke|out": { side: "right", title: "Spoke these verses", order: 6 },
  "heart|out": { side: "right", title: "The heart verses", order: 6 },
  "in-section|in": { side: "right", title: "Chapters", order: 6 },
  "belongs-to|in": { side: "right", title: "Verses", order: 9 },
  "part-of|in": { side: "right", title: "Topics in this domain", order: 1 },
};

const TOPIC = new Set(["concept", "situation", "domain"]);
const LIMIT = 24;

export function nodeIndex(graph: Graph) {
  return new Map(graph.nodes.map((n) => [n.id, n]));
}

export function lineageOf(graph: Graph, id: string, byId = nodeIndex(graph)): Lineage {
  const focus = byId.get(id);
  if (!focus) return { left: [], right: [] };
  const groups = new Map<string, { rule: Rule; items: GNode[]; links: Record<string, GLink> }>();
  const push = (key: string, n: GNode, l: GLink) => {
    const rule = RULES[key];
    if (!rule) return;
    if (!groups.has(key)) groups.set(key, { rule, items: [], links: {} });
    const g = groups.get(key)!;
    if (!g.items.includes(n)) {
      g.items.push(n);
      g.links[n.id] = l;
    }
  };
  const links = [...graph.links].sort((a, b) => b.weight - a.weight);
  for (const l of links) {
    if (l.source === id && byId.has(l.target)) push(`${l.type}|out`, byId.get(l.target)!, l);
    else if (l.target === id && byId.has(l.source)) push(`${l.type}|in`, byId.get(l.source)!, l);
  }

  const extra: { rule: Rule; items: GNode[]; links: Record<string, GLink> }[] = [];
  const add = (side: Rule["side"], title: string, order: number, items: GNode[]) => items.length && extra.push({ rule: { side, title, order }, items, links: {} });

  if (TOPIC.has(focus.kind)) {
    const verses = versesOf(links, id);
    add("right", "Related teachings and situations", 7, relatedTopics(graph, byId, id, verses));
    add("right", "Arjuna's questions these verses answer", 8, questionsAnswering(graph, byId, verses));
  }
  if (focus.kind === "domain") {
    const topics = links.filter((l) => l.target === id && l.type === "part-of").map((l) => l.source);
    const score = new Map<string, number>();
    for (const t of topics) for (const v of versesOf(links, t)) score.set(v, (score.get(v) ?? 0) + 1);
    add("left", "Key verses of its topics", 6, ranked(score, byId, 12));
  }
    if (focus.kind === "question") {
    const answers = links.filter((l) => l.source === id && l.type === "answered-in").map((l) => l.target);
    add("right", "What the answer teaches", 7, topicsOfVerses(graph, byId, answers));
  }
  if (focus.kind === "chapter" && focus.n) {
    const prev = byId.get(`chapter:${focus.n - 1}`);
    const next = byId.get(`chapter:${focus.n + 1}`);
    if (prev) add("left", "Previous chapter", 3, [prev]);
    if (next) add("right", "Next chapter", 0, [next]);
    const verseIds = graph.nodes.filter((n) => n.kind === "verse" && n.chapter === focus.n).map((n) => n.id);
    add("right", "Main teachings of this chapter", 2, topicsOfVerses(graph, byId, verseIds));
    add("right", "Arjuna's questions here", 1, graph.nodes.filter((n) => n.kind === "question" && Number(n.asks?.[0]?.split(".")[0]) === focus.n));
  }

  const all = [...groups.values(), ...extra];
  const pick = (side: Rule["side"]) =>
    all
      .filter((g) => g.rule.side === side)
      .sort((a, b) => a.rule.order - b.rule.order)
      .map((g) => ({ title: g.rule.title, items: g.items.slice(0, LIMIT), total: g.items.length, links: g.links }));
  return { left: pick("left"), right: pick("right") };
}

function versesOf(links: GLink[], topic: string) {
  return links.filter((l) => l.target === topic && (l.type === "teaches" || l.type === "helps-with")).map((l) => l.source);
}

function topicsOfVerses(graph: Graph, byId: Map<string, GNode>, verses: string[]) {
  const set = new Set(verses);
  const score = new Map<string, number>();
  for (const l of graph.links) {
    if ((l.type === "teaches" || l.type === "helps-with") && set.has(l.source)) score.set(l.target, (score.get(l.target) ?? 0) + 1);
  }
  return ranked(score, byId, 10);
}

function relatedTopics(graph: Graph, byId: Map<string, GNode>, id: string, verses: string[]) {
  const set = new Set(verses);
  const score = new Map<string, number>();
  for (const l of graph.links) {
    if ((l.type === "teaches" || l.type === "helps-with") && set.has(l.source) && l.target !== id) score.set(l.target, (score.get(l.target) ?? 0) + 1);
  }
  return ranked(score, byId, 8);
}

function questionsAnswering(graph: Graph, byId: Map<string, GNode>, verses: string[]) {
  const set = new Set(verses);
  const score = new Map<string, number>();
  for (const l of graph.links) if (l.type === "answered-in" && set.has(l.target)) score.set(l.source, (score.get(l.source) ?? 0) + 1);
  return ranked(score, byId, 6);
}

function ranked(score: Map<string, number>, byId: Map<string, GNode>, n: number) {
  return [...score.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([k]) => byId.get(k))
    .filter((x): x is GNode => !!x);
}

export const isTopic = (n: GNode) => TOPIC.has(n.kind);
export type { LinkType };

// Hindi names of the groups above (the English titles stay the keys).
const TITLE_HI: Record<string, string> = {
  "Called the heart of the Gītā": "गीता का हृदय कहा गया",
  "Spoken by": "वक्ता",
  "Answers Arjuna's question": "अर्जुन के प्रश्न का उत्तर",
  "Asked in": "प्रश्न इन श्लोकों में",
  "Comes after": "इससे पहले",
  "Pointed to from": "यहाँ से संकेत किया गया",
  "Taught in these verses": "इन श्लोकों में शिक्षा",
  "Verses that help": "सहायक श्लोक",
  "Also touched on in": "इनमें भी उल्लेख",
  "In chapter": "अध्याय",
  "In domain": "तत्त्व",
  "Part of": "भाग",
  "Comes next": "इसके बाद",
  "Raises Arjuna's question": "अर्जुन का प्रश्न उठाता है",
  "Answered in": "उत्तर इनमें",
  "Teaches": "शिक्षा",
  "Helps with": "सहायक",
  "Points to": "संकेत करता है",
  "Touches on": "उल्लेख करता है",
  "Spoke these verses": "ये श्लोक कहे",
  "The heart verses": "हृदय-श्लोक",
  "Chapters": "अध्याय",
  "Verses": "श्लोक",
  "Topics in this domain": "इस तत्त्व के विषय",
  "Related teachings and situations": "सम्बन्धित शिक्षाएँ और परिस्थितियाँ",
  "Arjuna's questions these verses answer": "अर्जुन के प्रश्न जिनका उत्तर ये श्लोक देते हैं",
  "Key verses of its topics": "इसके विषयों के मुख्य श्लोक",
  "What the answer teaches": "उत्तर की शिक्षा",
  "Previous chapter": "पिछला अध्याय",
  "Next chapter": "अगला अध्याय",
  "Main teachings of this chapter": "इस अध्याय की मुख्य शिक्षाएँ",
  "Arjuna's questions here": "यहाँ अर्जुन के प्रश्न",
};
export const groupTitle = (title: string, lang: "en" | "hi") => (lang === "hi" ? (TITLE_HI[title] ?? title) : title);
