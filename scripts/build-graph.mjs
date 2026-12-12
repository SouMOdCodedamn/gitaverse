// Builds the GītāVerse knowledge graph and its 3D layout from public/data/bg (made by build-content.mjs)
// and the curated layer in scripts/ontology.mjs. Writes public/data/bg/graph.json.
//
// Node kinds: core, section, chapter, verse, domain, concept, situation, speaker, question
// Link kinds:
//   in-section    chapter → section            belongs-to   verse → chapter
//   spoke         speaker → verse              next-verse   verse → verse
//   refers-to     verse → verse (Prabhupāda's cross-references in the purports)
//   teaches       verse → concept / domain     (curated anchor: strong)
//   part-of       concept / situation → domain (curated placement)
//   mentions      verse → concept / domain     (automatic word match: weak, a suggestion)
//   helps-with    verse → situation            (curated anchor)
//   asks          question → verse             answered-in  question → verse (Kṛṣṇa's reply)
//   heart         core → verse                 (10.8–11, 18.65–66)
//
// Every link also has an evidence record (scripts/evidence.mjs), written to evidence.json, and a
// short evidence code and status on the link itself. Quotes are checked word for word (Stage B).
//
// Positions are precomputed so phones never run a physics simulation.
// Usage: node scripts/build-graph.mjs

import { readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { forceSimulation, forceLink, forceManyBody } from "d3-force-3d";
import { CONCEPTS, CORE_VERSES, DOMAINS, HINDI, PLACEMENT, SECTIONS, SITUATIONS, SPEAKERS, SPEAKER_OVERRIDES, TRUTHS } from "./ontology.mjs";
import { EVIDENCE, RELATIONS, checkQuote, excerpt } from "./evidence.mjs";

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
const evidence = [];
const EV_CODE = { DIRECT_TEXTUAL: "dt", PURPORT_SUPPORTED: "ps", CROSS_VERSE_REFERENCE: "cv", SOURCE_STRUCTURE: "ss", PHILOSOPHICAL_INFERENCE: "pi", MODERN_APPLICATION: "ma" };
/** ev: { rel, evidence, status, confidence, ref?, field?, quote?, note } */
const addLink = (source, target, type, weight, ev) => {
  if (!nodes.has(source) || !nodes.has(target)) return fail(`link ${type} ${source} → ${target} has a missing end`);
  const key = `${source}|${target}|${type}`;
  if (linkKeys.has(key)) return;
  if (!ev || !RELATIONS.includes(ev.rel) || !EVIDENCE.includes(ev.evidence)) return fail(`${key}: missing or unknown evidence`);
  linkKeys.add(key);
  links.push({ source, target, type, weight, ev: EV_CODE[ev.evidence], st: ev.status === "verified" ? "v" : "p" });
  evidence.push({ key, source, target, type, ...ev });
};
const structural = (rel, note, extra = {}) => ({ rel, evidence: "SOURCE_STRUCTURE", status: "verified", confidence: 1, note, ...extra });
const fieldsOf = (id) => {
  const v = verses.find((x) => x.id === id);
  const d = details.get(id);
  return v && d ? { translation: v.translation, transliteration: v.transliteration, synonyms: d.synonyms, purport: d.purport } : null;
};
/** Best evidence that a verse speaks of an idea: its translation, then word-for-word, then purport. */
function ideaEvidence(verseId, item, rel, note) {
  const f = fieldsOf(verseId);
  const en = [...(item.terms ?? []), ...(item.label ? [item.label] : [])];
  const sa = item.sanskrit ?? [];
  let quote = excerpt(f.translation, en);
  if (quote) return { rel, evidence: "DIRECT_TEXTUAL", status: "pending", confidence: 0.8, ref: verseId, field: "translation", quote, note };
  quote = excerpt(f.synonyms, sa);
  if (quote) return { rel, evidence: "DIRECT_TEXTUAL", status: "pending", confidence: 0.75, ref: verseId, field: "synonyms", quote, note };
  quote = excerpt(f.purport, en);
  if (quote) return { rel, evidence: "PURPORT_SUPPORTED", status: "pending", confidence: 0.65, ref: verseId, field: "purport", quote, note };
  return { rel, evidence: "PHILOSOPHICAL_INFERENCE", status: "pending", confidence: 0.5, ref: verseId, note };
}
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
  addLink(`chapter:${c.n}`, `section:${sectionOf(c.n).id}`, "in-section", 1, {
    rel: "PART_OF", evidence: "PHILOSOPHICAL_INFERENCE", status: "pending", confidence: 0.6,
    note: `Chapter ${c.n} in the ${sectionOf(c.n).label} group of six chapters`,
  });
}
for (const v of verses) {
  addNode({ id: v.id, kind: "verse", label: `Bg. ${v.id}`, sub: v.translation, chapter: v.chapter, section: sectionOf(v.chapter).id });
  addLink(v.id, `chapter:${v.chapter}`, "belongs-to", 1, structural("PART_OF", "Listed under this chapter in the table of contents"));
}
for (const l of seed.links) {
  if (l.type === "next-verse") addLink(l.source, l.target, "next-verse", 1, structural("NEXT", "The next verse in the book"));
  else if (l.type === "refers-to" && nodes.has(l.source)) {
    const purport = details.get(l.source)?.purport ?? "";
    const quote = purport.match(/\[\[bg\/[^\]]+\]\]/g)?.find((m) => m.startsWith(`[[bg/${l.target.split(".")[0]}/`)) ?? null;
    addLink(l.source, l.target, "refers-to", 2, {
      rel: "REFERENCES", evidence: "CROSS_VERSE_REFERENCE", status: "verified", confidence: 1, ref: l.source, field: "purport", quote,
      note: "Śrīla Prabhupāda cites this verse in the purport",
    });
  }
}
for (const ref of CORE_VERSES) {
  const id = entryFor(ref);
  if (!id) fail(`core verse ${ref} missing`);
  else addLink("core", id, "heart", 3, { rel: "EXPLAINS", evidence: "PHILOSOPHICAL_INFERENCE", status: "pending", confidence: 0.6, ref: id, note: "Grouped with 10.8–11 and 18.65–66 as the heart of the Gītā" });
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
  for (const s of new Set([...found.slice(0, -1), who])) {
    const heading = (v.transliteration ?? "").match(new RegExp(`\\S+\\s+uvāca`, "g"))?.find((h) => SPEAKERS.find((x) => x.id === s)?.match.includes(h.split(/\s+/)[0]));
    const ev = SPEAKER_OVERRIDES[v.id]
      ? { rel: "SPEAKS", evidence: "PHILOSOPHICAL_INFERENCE", status: "pending", confidence: 0.8, ref: v.id, note: "Speaker set by hand from the narrative (Bg. 1.2)" }
      : structural("SPEAKS", heading ? "Named in the verse's own heading" : "Continues from the last heading", heading ? { ref: v.id, field: "transliteration", quote: heading } : { ref: v.id });
    addLink(`speaker:${s}`, v.id, "spoke", 1, ev);
  }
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
  for (const a of qq.asks) addLink(id, a, "asks", 2, structural("ASKS", "Arjuna speaks this verse", { ref: a }));
  for (const a of qq.answer.slice(0, 12)) addLink(id, a, "answered-in", 2, structural("ANSWERS", "Part of Kṛṣṇa's reply that follows the question", { ref: a }));
});

// ── ideas: truths, concepts, situations ───────────────────────────────────────
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const englishMatcher = (terms) => (terms.length ? new RegExp(`\\b(${terms.map(escape).join("|")})`, "i") : null);
const sanskritWords = (synonyms) =>
  new Set([...(synonyms ?? "").matchAll(/\*([^*]+)\*/g)].map((m) => m[1].toLowerCase().trim()));

function linkIdea(kind, item) {
  const id = `${kind}:${item.id}`;
  const anchors = new Set(anchorsOf(item.anchors, id));
  for (const a of anchors) {
    if (kind === "situation") addLink(a, id, "helps-with", 3, { rel: "APPLIES_TO", evidence: "MODERN_APPLICATION", status: "pending", confidence: 0.5, ref: a, note: `Offered for: ${item.label.toLowerCase()}` });
    else addLink(a, id, "teaches", 3, ideaEvidence(a, item, "EXPLAINS", `Curated anchor verse for ${item.label}`));
  }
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
      addLink(v.id, id, "mentions", 1, {
        rel: "SUPPORTS", evidence: "DIRECT_TEXTUAL", status: "pending", confidence: 0.5, ref: v.id, field: "translation", quote: excerpt(v.translation, item.terms ?? []),
        note: "Word match in both the translation and the word-for-word",
      });
      weak++;
    }
  }
  return anchors.size + weak;
}

const placedIn = new Set(Object.values(PLACEMENT));
const truthOf = new Map(TRUTHS.map((t) => [t.id, t]));
const shownDomains = DOMAINS.filter((d) => d.truth || placedIn.has(d.id));
for (const d of shownDomains) {
  const t = d.truth ? truthOf.get(d.truth) : null;
  addNode({ id: `domain:${d.id}`, kind: "domain", label: d.label, sub: d.gloss, words: t ? [...t.terms, ...t.sanskrit, d.label] : [d.label] });
}
for (const c of CONCEPTS) addNode({ id: `concept:${c.id}`, kind: "concept", label: c.label, sub: c.category, words: [...c.terms, ...c.sanskrit] });
for (const s of SITUATIONS) addNode({ id: `situation:${s.id}`, kind: "situation", label: s.label, words: s.words });
const ideaCounts = {};
for (const d of shownDomains) if (d.truth) ideaCounts[`domain:${d.id}`] = linkIdea("domain", { ...truthOf.get(d.truth), id: d.id, label: d.label });
for (const c of CONCEPTS) ideaCounts[`concept:${c.id}`] = linkIdea("concept", c);
for (const s of SITUATIONS) ideaCounts[`situation:${s.id}`] = linkIdea("situation", s);
for (const [id, n] of Object.entries(ideaCounts)) if (n < 3) fail(`${id} links to only ${n} verse(s)`);
for (const [topic, d] of Object.entries(PLACEMENT)) {
  if (!DOMAINS.some((x) => x.id === d)) fail(`${topic}: unknown domain ${d}`);
  addLink(topic, `domain:${d}`, "part-of", 2, { rel: "PART_OF", evidence: "PHILOSOPHICAL_INFERENCE", status: "pending", confidence: 0.6, note: "Placed in this domain by the editors" });
}
for (const id of nodes.keys()) if ((id.startsWith("concept:") || id.startsWith("situation:")) && !PLACEMENT[id]) fail(`${id} is not placed in a domain`);

// ── Stage B: every quote must be in the unaltered text, word for word ─────────
for (const ev of evidence) {
  const err = checkQuote(ev, fieldsOf);
  if (err) fail(err);
}

// ── checks ────────────────────────────────────────────────────────────────────
const degree = new Map();
for (const l of links) for (const e of [l.source, l.target]) degree.set(e, (degree.get(e) ?? 0) + 1);
for (const id of nodes.keys()) if (!degree.get(id)) fail(`isolated node ${id}`);

if (errors.length) {
  console.error(`Graph check failed with ${errors.length} problem(s). Nothing was written.\n`);
  for (const e of errors.slice(0, 50)) console.error(`  • ${e}`);
  process.exit(1);
}

// ── Hindi names (Devanagari) ──────────────────────────────────────────────────
// Chapter titles come from the Hindi edition; the editorial layer from HINDI in ontology.mjs.
const hiIndex = await readJson(join(dataDir, "hi", "index.json")).catch(() => null);
if (!hiIndex) fail("no Hindi content (run: node scripts/build-content.mjs --lang hi)");
for (const n of nodes.values()) {
  if (n.kind === "verse") continue;
  if (n.kind === "chapter") {
    const c = hiIndex?.chapters.find((x) => x.n === n.n);
    if (c) Object.assign(n, { labelHi: `अध्याय ${n.n}`, subHi: c.title });
    else fail(`no Hindi title for ${n.id}`);
    continue;
  }
  if (n.kind === "question") {
    Object.assign(n, { labelHi: n.label.replace("Arjuna asks", "अर्जुन का प्रश्न") });
    continue;
  }
  const h = HINDI[n.id];
  if (!h) {
    fail(`no Hindi name for ${n.id}`);
    continue;
  }
  Object.assign(n, { labelHi: h.label, ...(h.sub ? { subHi: h.sub } : {}), ...(h.words ? { wordsHi: h.words } : {}) });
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
shownDomains.forEach((d, i) => {
  const a = (i / shownDomains.length) * Math.PI * 2 - Math.PI / 2;
  fixed.set(`domain:${d.id}`, [150 * Math.cos(a), 0, 150 * Math.sin(a)]);
});

const simNodes = [...nodes.values()].map((n) => {
  const f = fixed.get(n.id);
  if (f) return { id: n.id, kind: n.kind, x: f[0], y: f[1], z: f[2], fx: f[0], fy: f[1], fz: f[2] };
  // start verses next to their chapter so the simulation settles quickly
  const ch = n.kind === "verse" ? fixed.get(`chapter:${n.chapter}`) : [0, 0, 0];
  const j = () => (Math.random() - 0.5) * 60;
  return { id: n.id, kind: n.kind, x: ch[0] + j(), y: ch[1] + j(), z: ch[2] + j() };
});
const distance = { "belongs-to": 55, "next-verse": 18, teaches: 150, mentions: 220, "helps-with": 170, spoke: 400, asks: 80, "answered-in": 120, heart: 200, "refers-to": 160, "in-section": 300, "part-of": 140 };
const strength = { "belongs-to": 0.9, "next-verse": 0.25, teaches: 0.08, mentions: 0.01, "helps-with": 0.05, spoke: 0.0, asks: 0.3, "answered-in": 0.05, heart: 0.05, "refers-to": 0.01, "in-section": 0, "part-of": 0.05 };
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
  version: 2,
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

const count = (k) => evidence.reduce((a, e) => ((a[e[k]] = (a[e[k]] ?? 0) + 1), a), {});
const evOut = {
  version: 1,
  builtAt: out.builtAt,
  note: "Evidence for every link of graph.json. Quotes are exact excerpts of the unaltered vedabase.cc text, checked at build time.",
  stats: { links: evidence.length, byEvidence: count("evidence"), byStatus: count("status") },
  domains: DOMAINS.map((d) => ({ ...d, shown: shownDomains.includes(d), topics: Object.entries(PLACEMENT).filter(([, x]) => x === d.id).map(([t]) => t) })),
  records: evidence.map(({ key, ...e }) => e),
};
await writeFile(join(dataDir, "evidence.json"), JSON.stringify(evOut));
console.log("   evidence:", JSON.stringify(evOut.stats.byEvidence), JSON.stringify(evOut.stats.byStatus), `evidence.json ${Math.round(JSON.stringify(evOut).length / 1024)} KB`);
console.log(`OK: graph with ${out.stats.nodes} nodes and ${out.stats.links} links`);
console.log("   nodes:", JSON.stringify(out.stats.byKind));
console.log("   links:", JSON.stringify(out.stats.byLink));
console.log(`   ${questions.filter((x) => x.answer.length).length} questions from Arjuna, graph.json ${Math.round(JSON.stringify(out).length / 1024)} KB`);
