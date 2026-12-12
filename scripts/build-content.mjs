// Turns the raw vedabase.cc responses in content/raw/ into the files the app loads,
// and refuses to write anything if the content fails a check.
//
//   public/data/bg/index.json          chapters + every verse: Sanskrit, transliteration, translation
//   public/data/bg/verse/<id>.json     word-for-word synonyms + purport, loaded only when opened
//   public/data/bg/front/<id>.json     Dedication, Foreword, Preface, Introduction
//   public/data/bg/links.json          graph seed: next-verse and Prabhupāda's own cross-references
//   public/data/bg/purport-text.json   purports as plain text, for full-text search in the browser
//
// Every raw file must match its SHA-256 in content/raw/bg/<lang>/manifest.json, so nothing
// edited by hand (or half-downloaded) can reach the site.
//
// The text is copied exactly as the API returned it (only whitespace around blockquote markers
// is left to the renderer), as vedabase.cc's terms ask.
//
// Usage: node scripts/build-content.mjs [--lang en]

import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const BOOK = "bg";
const args = process.argv.slice(2);
const lang = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "en";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = join(root, "content", "raw", BOOK, lang);
// English stays at public/data/bg/ (unchanged paths); other languages go to public/data/bg/<lang>/.
const outDir = lang === "en" ? join(root, "public", "data", BOOK) : join(root, "public", "data", BOOK, lang);

const errors = [];
const fail = (msg) => errors.push(msg);

const readJson = async (p) => JSON.parse(await readFile(p, "utf8"));
const fileFor = (ref) => join(rawDir, `${ref.replace(`${BOOK}/`, "").replaceAll("/", "_")}.json`);

/** "bg/1/16-18" → { chapter: 1, from: 16, to: 18, id: "1.16-18" } */
function parseVerseRef(ref) {
  const m = /^bg\/(\d+)\/(\d+)(?:-(\d+))?$/.exec(ref);
  if (!m) return null;
  const chapter = Number(m[1]);
  const from = Number(m[2]);
  const to = m[3] ? Number(m[3]) : from;
  return { chapter, from, to, id: `${chapter}.${m[2]}${m[3] ? `-${m[3]}` : ""}` };
}

/** Same hash as scripts/fetch-vedabase.mjs: of the parsed content, so file whitespace doesn't matter. */
const hashOf = (data) => createHash("sha256").update(JSON.stringify(data)).digest("hex");

/** Stable canonical id: bg/2/47 → BG_2_47, bg/1/16-18 → BG_1_16-18. */
const canonicalId = (p) => `BG_${p.chapter}_${p.from}${p.to !== p.from ? `-${p.to}` : ""}`;

/** Purport markdown → plain words for the search index only (the page shows the original). */
const searchText = (md) =>
  (md ?? "")
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^#+\s*/gm, "")
    .replace(/[*_]+/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Strips the markdown blockquote markers the API uses for verse lines. */
const verseLines = (text) =>
  text == null ? null : text.split("\n").map((l) => l.replace(/^>\s?/, "")).join("\n").trim();

/** Translations arrive wrapped in **bold**; the app styles them itself. */
const plainTranslation = (text) => (text ?? "").trim().replace(/^\*\*([\s\S]*)\*\*$/, "$1").trim();

async function main() {
  const toc = await readJson(join(rawDir, "toc.json"));
  const manifest = await readJson(join(rawDir, "manifest.json")).catch(() => null);
  if (!manifest) fail("no manifest.json (run: node scripts/fetch-vedabase.mjs --manifest)");
  const provenance = (ref, raw) => {
    const m = manifest?.entries?.[ref];
    if (!m) fail(`${ref}: not in manifest.json`);
    else if (raw && m.sha256 !== hashOf(raw)) fail(`${ref}: file differs from the copy recorded in manifest.json`);
    return m ? { fetchedAt: m.fetchedAt, sha256: m.sha256 } : null;
  };
  if (manifest && manifest.entries.toc?.sha256 !== hashOf(toc)) fail("toc.json differs from the copy recorded in manifest.json");

  const frontMatter = [];
  const chapters = [];
  const verseEntries = []; // { id, ref, chapter, from, to, raw }

  for (const node of toc.children) {
    if (!node.children) {
      const raw = await readJson(fileFor(node.ref)).catch(() => null);
      if (!raw) fail(`missing raw file for ${node.ref}`);
      provenance(node.ref, raw);
      frontMatter.push({ id: node.label, ref: node.ref, title: node.title, raw });
      continue;
    }
    const n = Number(node.ref.split("/")[1]);
    const title = node.title.replace(/^(Chapter|अध्याय)\s*\d+:\s*/, "");
    const chapter = { n, title, verses: [] };
    for (const v of node.children) {
      const p = parseVerseRef(v.ref);
      if (!p) {
        fail(`unexpected verse ref ${v.ref}`);
        continue;
      }
      if (p.chapter !== n) fail(`${v.ref} listed under chapter ${n}`);
      const raw = await readJson(fileFor(v.ref)).catch(() => null);
      if (!raw) {
        fail(`missing raw file for ${v.ref} (run scripts/fetch-vedabase.mjs)`);
        continue;
      }
      const entry = { ...p, cid: canonicalId(p), ref: v.ref, raw, prov: provenance(v.ref, raw) };
      verseEntries.push(entry);
      chapter.verses.push(entry);
    }
    chapters.push(chapter);
  }

  // ── checks ──────────────────────────────────────────────────────────────────
  if (chapters.length !== 18) fail(`expected 18 chapters, found ${chapters.length}`);
  chapters.forEach((c, i) => c.n !== i + 1 && fail(`chapter order: position ${i + 1} holds chapter ${c.n}`));

  const counts = {};
  for (const c of chapters) {
    let expected = 1;
    for (const v of c.verses) {
      if (v.from !== expected) fail(`chapter ${c.n}: expected verse ${expected}, found ${v.id} (gap or overlap)`);
      if (v.to < v.from) fail(`${v.id}: range runs backwards`);
      expected = v.to + 1;
    }
    counts[c.n] = expected - 1;
  }
  const totalVerses = Object.values(counts).reduce((a, b) => a + b, 0);

  for (const v of verseEntries) {
    const r = v.raw;
    if (r.ref !== v.ref) fail(`${v.ref}: file holds ${r.ref}`);
    if (!plainTranslation(r.translation)) fail(`${v.id}: empty translation`);
    if (!r.devanagari) fail(`${v.id}: no Devanagari`);
    // the Hindi edition has no romanized transliteration (Devanagari only)
    if (lang === "en" && !r.verse_text) fail(`${v.id}: no transliteration`);
    if (!r.synonyms) fail(`${v.id}: no synonyms`);
    if (r.format !== "markdown") fail(`${v.id}: unexpected format ${r.format}`);
  }

  // no duplicate records
  for (const key of ["id", "cid", "ref"]) {
    const seenKeys = new Set();
    for (const v of verseEntries) {
      if (seenKeys.has(v[key])) fail(`duplicate ${key} ${v[key]}`);
      seenKeys.add(v[key]);
    }
  }

  // prev/next must walk the book in the same order as the table of contents
  const order = [...frontMatter.map((f) => f.ref), ...verseEntries.map((v) => v.ref)];
  const all = [...frontMatter.map((f) => f.raw), ...verseEntries.map((v) => v.raw)].filter(Boolean);
  all.forEach((r) => {
    const i = order.indexOf(r.ref);
    const next = order[i + 1] ?? null;
    if ((r.next ?? null) !== next) fail(`${r.ref}: next is ${r.next}, table of contents says ${next}`);
  });

  // ── cross-references → graph links ──────────────────────────────────────────
  // A reference may point inside a joined verse (bg/1/17 → 1.16-18) or span verses
  // (bg/10/12-13 → 10.12-13 … ), so resolve each to every entry it touches.
  const byChapter = new Map(chapters.map((c) => [c.n, c.verses]));
  const resolve = (ref) => {
    const p = parseVerseRef(ref);
    if (!p) return [];
    return (byChapter.get(p.chapter) ?? []).filter((v) => v.from <= p.to && v.to >= p.from).map((v) => v.id);
  };

  const links = [];
  const seen = new Set();
  const unresolved = new Map();
  const addLink = (source, target, type, extra = {}) => {
    if (source === target) return;
    const key = `${type}|${source}|${target}`;
    if (seen.has(key)) return;
    seen.add(key);
    links.push({ source, target, type, ...extra });
  };

  for (const v of verseEntries) {
    for (const ref of v.raw.references ?? []) {
      if (!ref.ref?.startsWith(`${BOOK}/`)) continue; // references to other books stay on the verse page only
      const targets = resolve(ref.ref);
      if (!targets.length) unresolved.set(ref.ref, (unresolved.get(ref.ref) ?? 0) + 1);
      for (const t of targets) addLink(v.id, t, "refers-to", { field: ref.field });
    }
  }
  for (let i = 0; i + 1 < verseEntries.length; i++) addLink(verseEntries[i].id, verseEntries[i + 1].id, "next-verse");

  if (errors.length) {
    console.error(`Content check failed with ${errors.length} problem(s). Nothing was written.\n`);
    for (const e of errors.slice(0, 50)) console.error(`  • ${e}`);
    process.exit(1);
  }

  // ── other editions: map each entry to the English entries it overlaps ───────
  // Joined verses can differ between editions (e.g. 1.16-18 in one, 1.16 and 1.17-18 in another).
  let enOf = null;
  if (lang !== "en") {
    const en = await readJson(join(root, "public", "data", BOOK, "index.json")).catch(() => null);
    if (!en) fail("build the English content first (public/data/bg/index.json)");
    else {
      enOf = new Map();
      let differ = 0;
      for (const v of verseEntries) {
        const ch = en.chapters.find((c) => c.n === v.chapter);
        const ids = (ch?.verses ?? []).filter((e) => e.from <= v.to && e.to >= v.from).map((e) => e.id);
        if (!ids.length) fail(`${v.id}: no English entry covers it`);
        if (ids.length !== 1 || ids[0] !== v.id) differ++;
        enOf.set(v.id, ids);
      }
      console.log(`   ${differ} entries are joined differently from the English edition`);
    }
  }
  if (errors.length) {
    console.error(`Content check failed with ${errors.length} problem(s). Nothing was written.\n`);
    for (const e of errors.slice(0, 50)) console.error(`  • ${e}`);
    process.exit(1);
  }

  // ── write ───────────────────────────────────────────────────────────────────
  // Only this edition's own files are replaced (the English folder also holds the other editions).
  await rm(join(outDir, "verse"), { recursive: true, force: true });
  await rm(join(outDir, "front"), { recursive: true, force: true });
  await mkdir(join(outDir, "verse"), { recursive: true });
  await mkdir(join(outDir, "front"), { recursive: true });

  const source = {
    name: "vedabase.cc",
    edition: lang === "hi" ? "भगवद्गीता यथारूप, हिन्दी संस्करण" : "Bhagavad-gītā As It Is, original 1972 edition",
    url: lang === "en" ? "https://vedabase.cc/bg/" : `https://vedabase.cc/${lang}/bg/`,
    terms: "Educational and devotional use. Text is not altered. Each verse links to its page on vedabase.cc.",
  };

  const index = {
    book: BOOK,
    lang,
    title: toc.title,
    source,
    builtAt: new Date().toISOString(),
    stats: { chapters: chapters.length, entries: verseEntries.length, verses: totalVerses, versesPerChapter: counts },
    frontMatter: frontMatter.map((f) => ({ id: f.id, title: f.title, url: f.raw.url })),
    chapters: chapters.map((c) => ({
      n: c.n,
      title: c.title,
      verseCount: counts[c.n],
      verses: c.verses.map((v) => ({
        id: v.id,
        cid: v.cid,
        from: v.from,
        to: v.to,
        devanagari: verseLines(v.raw.devanagari),
        transliteration: verseLines(v.raw.verse_text),
        translation: plainTranslation(v.raw.translation),
        hasPurport: Boolean(v.raw.purport && v.raw.purport.trim()),
        url: v.raw.url,
        ...(enOf ? { en: enOf.get(v.id) } : {}),
      })),
    })),
  };
  await writeFile(join(outDir, "index.json"), JSON.stringify(index));

  for (const v of verseEntries) {
    const out = {
      id: v.id,
      cid: v.cid,
      ref: v.ref,
      synonyms: v.raw.synonyms,
      purport: v.raw.purport,
      references: (v.raw.references ?? []).map((r) => ({ text: r.text, ref: r.ref, targets: resolve(r.ref) })),
      url: v.raw.url,
      source: v.prov,
    };
    await writeFile(join(outDir, "verse", `${v.id}.json`), JSON.stringify(out));
  }
  const purportText = Object.fromEntries(verseEntries.filter((v) => v.raw.purport?.trim()).map((v) => [v.id, searchText(v.raw.purport)]));
  await writeFile(join(outDir, "purport-text.json"), JSON.stringify(purportText));
  for (const f of frontMatter) {
    await writeFile(join(outDir, "front", `${f.id}.json`), JSON.stringify({ id: f.id, title: f.title, text: f.raw.purport, url: f.raw.url }));
  }

  // Front-matter references (e.g. the Introduction) become links from the section to the verse.
  for (const f of frontMatter) {
    for (const ref of f.raw.references ?? []) for (const t of resolve(ref.ref)) addLink(`front:${f.id}`, t, "refers-to", { field: ref.field });
  }
  await writeFile(join(outDir, "links.json"), JSON.stringify({ count: links.length, links }));

  const refCount = links.filter((l) => l.type === "refers-to").length;
  console.log(
    `OK: ${chapters.length} chapters, ${verseEntries.length} verse entries covering ${totalVerses} verses, ` +
      `${frontMatter.length} front-matter sections, ${refCount} cross-reference links.`,
  );
  console.log(`   verses per chapter: ${Object.values(counts).join(", ")}`);
  if (unresolved.size) console.log(`   ${unresolved.size} cross-reference target(s) not found in the table of contents: ${[...unresolved.keys()].slice(0, 10).join(", ")}`);

  // Size report, so we notice if the first-load file grows too big for phones.
  const kb = async (p) => Math.round((await readFile(p)).length / 1024);
  console.log(`   index.json ${await kb(join(outDir, "index.json"))} KB, links.json ${await kb(join(outDir, "links.json"))} KB, purport-text.json ${await kb(join(outDir, "purport-text.json"))} KB, ${(await readdir(join(outDir, "verse"))).length} verse files`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
