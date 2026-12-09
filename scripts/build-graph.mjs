// Builds the GītāVerse knowledge graph and its 3D layout from public/data/bg (made by build-content.mjs)
// and the curated layer in scripts/ontology.mjs. Writes public/data/bg/graph.json.
//
// Node kinds: core, section, chapter, verse, truth, concept, situation, speaker, question
// Link kinds:
//   in-section    chapter → section            belongs-to   verse → chapter
//   spoke         speaker → verse              next-verse   verse → verse
//   refers-to     verse → verse (Prabhupāda's cross-references in the purports)
//   teaches       verse → concept / truth      (curated anchor: strong)
//   mentions      verse → concept / truth      (automatic word match: weak, a suggestion)
//   helps-with    verse → situation            (curated anchor)
//   asks          question → verse             answered-in  question → verse (Kṛṣṇa's reply)
//   heart         core → verse                 (10.8–11, 18.65–66)
//
// Positions are precomputed so phones never run a physics simulation.
// Usage: node scripts/build-graph.mjs

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { forceSimulation, forceLink, forceManyBody } from "d3-force-3d";
import { CONCEPTS, CORE_VERSES, SECTIONS, SITUATIONS, SPEAKERS, SPEAKER_OVERRIDES, TRUTHS } from "./ontology.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "public", "data", "bg");
const readJson = async (p) => JSON.parse(await readFile(p, "utf8"));

const errors = [];
const fail = (m) => errors.push(m);

const index = await readJson(join(dataDir, "index.json"));
const seed = await readJson(join(dataDir, "links.json"));

const verses = index.chapters.flatMap((c) => c.verses.map((v) => ({ ...v, chapter: c.n })));
const details = new Map();
for (const v of verses) details.set(v.id, await readJson(join(dataDir, "verse", `${v.id}.json`)));

/** "6.13" → "6.13-14" (the entry that contains it) */
function entryFor(ref) {
  const m = /^(\d+)\.(\d+)$/.exec(ref);
  if (!m) return null;
  const [c, n] = [Number(m[1]), Number(m[2])];
  return verses.find((v) => v.chapter === c && v.from <= n && v.to >= n)?.id ?? null;
}

const nodes = new Map();
const links = [];
const linkKeys = new Set();
const addNode = (n) => {
  if (nodes.has(n.id)) fail(`duplicate node ${n.id}`);
  nodes.set(n.id, n);
};
const addLink = (source, target, type, weight = 1) => {
  if (!nodes.has(source) || !nodes.has(target)) return fail(`link ${type} ${source} → ${target} has a missing end`);
  const key = `${source}|${target}|${type}`;
  if (linkKeys.has(key)) return;
  linkKeys.add(key);
  links.push({ source, target, type, weight });
};
const anchorsOf = (list, owner) =>
  list.map((ref) => {
    const id = entryFor(ref);
    if (!id) fail(`${owner}: anchor ${ref} is not a verse`);
    return id;
  }).filter(Boolean);

// ── structure ─────────────────────────────────────────────────────────────────
addNode({ id: "core", kind: "core", label: "Śrī Kṛṣṇa", sub: "The heart of the Gītā: 10.8–11 and 18.65–66" });
for (const s of SECTIONS) addNode({ id: `section:${s.id}`, kind: "section", label: s.label, sub: s.subtitle });
const sectionOf = (chapter) => SECTIONS.find((s) => s.chapters.includes(chapter));
for (const c of index.chapters) {
  addNode({ id: `chapter:${c.n}`, kind: "chapter", label: `Chapter ${c.n}`, sub: c.title, n: c.n, section: sectionOf(c.n).id });
  addLink(`chapter:${c.n}`, `section:${sectionOf(c.n).id}`, "in-section");
}
for (const v of verses) {
  addNode({ id: v.id, kind: "verse", label: `Bg. ${v.id}`, sub: v.translation, chapter: v.chapter, section: sectionOf(v.chapter).id });
  addLink(v.id, `chapter:${v.chapter}`, "belongs-to");
}
for (const l of seed.links) {
  if (l.type === "next-verse") addLink(l.source, l.target, "next-verse");
  else if (l.type === "refers-to" && nodes.has(l.source)) addLink(l.source, l.target, "refers-to", 2);
}
for (const ref of CORE_VERSES) {
  const id = entryFor(ref);
  if (!id) fail(`core verse ${ref} missing`);
  else addLink("core", id, "heart", 3);
}

// ── speakers ──────────────────────────────────────────────────────────────────
for (const s of SPEAKERS) addNode({ id: `speaker:${s.id}`, kind: "speaker", label: s.label });
const speakerOf = new Map();
let current = null;
for (const v of verses) {
  const heads = [...(v.transliteration ?? "").matchAll(/(\S+)\s+uvāca/g)].map((m) => m[1]);
  const found = heads.map((h) => SPEAKERS.find((s) => s.match.includes(h))?.id).filter(Boolean);
  if (found.length) current = found[found.length - 1];
  const who = SPEAKER_OVERRIDES[v.id] ?? current;
  if (!who) {
    fail(`no speaker for ${v.id}`);
    continue;
  }
  speakerOf.set(v.id, who);
  // a verse holding two headings (e.g. 13.1-2) is spoken by both
  for (const s of new Set([...found.slice(0, -1), who])) addLink(`speaker:${s}`, v.id, "spoke");
}

// ── Arjuna's questions and Kṛṣṇa's replies ────────────────────────────────────
// Each run of verses Arjuna speaks becomes a question; the run of Kṛṣṇa's verses that follows is the answer.
const QUESTIONS_FROM_CHAPTER = 2; // chapter 1 is Arjuna's lament before the teaching begins
let q = null;
const questions = [];
for (const v of verses) {
  const who = speakerOf.get(v.id);
  const heads = [...(v.transliteration ?? "").matchAll(/(\S+)\s+uvāca/g)].map((m) => m[1]);
  if (who === "krsna" && heads.includes("arjuna")) {
    // one verse holding both the question and the start of the reply (13.1-2)
    q = { asks: [v.id], answer: [v.id] };
    questions.push(q);
    continue;
  }
  if (who === "arjuna" && v.chapter >= QUESTIONS_FROM_CHAPTER) {
    if (!q || q.answer.length) {
      q = { asks: [], answer: [] };
      questions.push(q);
    }
    q.asks.push(v.id);
  } else if (who === "krsna" && q) {
    q.answer.push(v.id);
  } else if (q && q.answer.length) {
    q = null;
  }
}
questions.forEach((qq, i) => {
  if (!qq.answer.length) return;
  const first = qq.asks[0];
  const text = verses
    .find((v) => v.id === first)
    .translation.replace(/^(When Arjuna thus saw Kṛṣṇa in His original form, he said:|Arjuna (said|inquired)[:,])\s*/, "");
  const id = `question:${i + 1}`;
  addNode({ id, kind: "question", label: `Arjuna asks (${first})`, sub: text, asks: qq.asks, answer: [qq.answer[0], qq.answer[qq.answer.length - 1]] });
  for (const a of qq.asks) addLink(id, a, "asks", 2);
  for (const a of qq.answer.slice(0, 12)) addLink(id, a, "answered-in", 2);
});

// ── ideas: truths, concepts, situations ───────────────────────────────────────
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const englishMatcher = (terms) => (terms.length ? new RegExp(`\\b(${terms.map(escape).join("|")})`, "i") : null);
const sanskritWords = (synonyms) =>
  new Set([...(synonyms ?? "").matchAll(/\*([^*]+)\*/g)].map((m) => m[1].toLowerCase().trim()));

function linkIdea(kind, item) {
  const id = `${kind}:${item.id}`;
  const anchors = new Set(anchorsOf(item.anchors, id));
  for (const a of anchors) addLink(a, id, kind === "situation" ? "helps-with" : "teaches", 3);
  if (kind === "situation") return anchors.size;
  const en = englishMatcher(item.terms ?? []);
  const sa = new Set((item.sanskrit ?? []).map((s) => s.toLowerCase()));
  let weak = 0;
  for (const v of verses) {
    if (anchors.has(v.id)) continue;
    const syn = sanskritWords(details.get(v.id).synonyms);
    const bySanskrit = [...sa].some((w) => syn.has(w));
    const byEnglish = en ? en.test(v.translation) : false;
    // both signals → a confident mention; one signal on its own is too noisy for the graph
    if (bySanskrit && byEnglish) {
      addLink(v.id, id, "mentions", 1);
      weak++;
    }
  }
  return anchors.size + weak;
}

for (const t of TRUTHS) addNode({ id: `truth:${t.id}`, kind: "truth", label: t.label, sub: t.gloss, words: [...t.terms, ...t.sanskrit] });
for (const c of CONCEPTS) addNode({ id: `concept:${c.id}`, kind: "concept", label: c.label, sub: c.category, words: [...c.terms, ...c.sanskrit] });
for (const s of SITUATIONS) addNode({ id: `situation:${s.id}`, kind: "situation", label: s.label, words: s.words });
const ideaCounts = {};
for (const t of TRUTHS) ideaCounts[`truth:${t.id}`] = linkIdea("truth", t);
for (const c of CONCEPTS) ideaCounts[`concept:${c.id}`] = linkIdea("concept", c);
for (const s of SITUATIONS) ideaCounts[`situation:${s.id}`] = linkIdea("situation", s);
for (const [id, n] of Object.entries(ideaCounts)) if (n < 3) fail(`${id} links to only ${n} verse(s)`);

// ── checks ────────────────────────────────────────────────────────────────────
const degree = new Map();
for (const l of links) for (const e of [l.source, l.target]) degree.set(e, (degree.get(e) ?? 0) + 1);
for (const id of nodes.keys()) if (!degree.get(id)) fail(`isolated node ${id}`);

if (errors.length) {
  console.error(`Graph check failed with ${errors.length} problem(s). Nothing was written.\n`);
  for (const e of errors.slice(0, 50)) console.error(`  • ${e}`);
  process.exit(1);
}

// ── layout: three orbits around the heart ─────────────────────────────────────
// Karma (1–6) above, bhakti (7–12) in the middle, jñāna (13–18) below; the five truths circle the core.
const R = 420;
const ringY = { karma: 190, bhakti: 0, jnana: -190 };
const fixed = new Map();
fixed.set("core", [0, 0, 0]);
SECTIONS.forEach((s, i) => fixed.set(`section:${s.id}`, [0, ringY[s.id], 0]));
for (const c of index.chapters) {
  const s = sectionOf(c.n);
  const k = s.chapters.indexOf(c.n);
  const a = (k / 6) * Math.PI * 2 + (s.id === "bhakti" ? Math.PI / 6 : 0);
  fixed.set(`chapter:${c.n}`, [R * Math.cos(a), ringY[s.id], R * Math.sin(a)]);
}
TRUTHS.forEach((t, i) => {
  const a = (i / TRUTHS.length) * Math.PI * 2 - Math.PI / 2;
  fixed.set(`truth:${t.id}`, [130 * Math.cos(a), 0, 130 * Math.sin(a)]);
});

const simNodes = [...nodes.values()].map((n) => {
  const f = fixed.get(n.id);
  if (f) return { id: n.id, kind: n.kind, x: f[0], y: f[1], z: f[2], fx: f[0], fy: f[1], fz: f[2] };
  // start verses next to their chapter so the simulation settles quickly
  const ch = n.kind === "verse" ? fixed.get(`chapter:${n.chapter}`) : [0, 0, 0];
  const j = () => (Math.random() - 0.5) * 60;
  return { id: n.id, kind: n.kind, x: ch[0] + j(), y: ch[1] + j(), z: ch[2] + j() };
});
const distance = { "belongs-to": 55, "next-verse": 18, teaches: 150, mentions: 220, "helps-with": 170, spoke: 400, asks: 80, "answered-in": 120, heart: 200, "refers-to": 160, "in-section": 300 };
const strength = { "belongs-to": 0.9, "next-verse": 0.25, teaches: 0.08, mentions: 0.01, "helps-with": 0.05, spoke: 0.0, asks: 0.3, "answered-in": 0.05, heart: 0.05, "refers-to": 0.01, "in-section": 0 };
const simLinks = links.map((l) => ({ source: l.source, target: l.target, type: l.type }));

// deterministic randomness so the layout is the same on every build
let seedN = 42;
Math.random = () => ((seedN = (seedN * 16807) % 2147483647) - 1) / 2147483646;

const sim = forceSimulation(simNodes, 3)
  .force("link", forceLink(simLinks).id((d) => d.id).distance((l) => distance[l.type] ?? 100).strength((l) => strength[l.type] ?? 0.05))
  .force("charge", forceManyBody().strength((d) => (d.kind === "verse" ? -14 : -120)).distanceMax(500))
  .stop();
for (let i = 0; i < 400; i++) sim.tick();

const round = (x) => Math.round(x * 10) / 10;
const pos = Object.fromEntries(simNodes.map((n) => [n.id, [round(n.x), round(n.y), round(n.z)]]));

const out = {
  version: 1,
  builtAt: new Date().toISOString(),
  stats: {
    nodes: nodes.size,
    links: links.length,
    byKind: [...nodes.values()].reduce((a, n) => ((a[n.kind] = (a[n.kind] ?? 0) + 1), a), {}),
    byLink: links.reduce((a, l) => ((a[l.type] = (a[l.type] ?? 0) + 1), a), {}),
  },
  nodes: [...nodes.values()].map((n) => ({ ...n, pos: pos[n.id] })),
  links,
};
await writeFile(join(dataDir, "graph.json"), JSON.stringify(out));
console.log(`OK: graph with ${out.stats.nodes} nodes and ${out.stats.links} links`);
console.log("   nodes:", JSON.stringify(out.stats.byKind));
console.log("   links:", JSON.stringify(out.stats.byLink));
console.log(`   ${questions.filter((x) => x.answer.length).length} questions from Arjuna, graph.json ${Math.round(JSON.stringify(out).length / 1024)} KB`);
