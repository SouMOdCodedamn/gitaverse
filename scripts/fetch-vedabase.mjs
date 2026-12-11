// Downloads Bhagavad-gītā As It Is (1972 edition) from the vedabase.cc API into content/raw/.
// Each response is saved as-is, so the text is never altered. Already-saved files are skipped,
// which makes the script resumable and keeps us well inside the API's rate limits.
//
// Every saved file is recorded in content/raw/<book>/<lang>/manifest.json with a SHA-256 of its
// content and the time it was fetched, so any later change at the source (or by hand) shows up.
//
// Usage:
//   node scripts/fetch-vedabase.mjs [--lang en]          fetch anything not saved yet
//   node scripts/fetch-vedabase.mjs --check [--update]   re-fetch everything and report what changed
//                                                        at the source (--update saves the new copies)
//   node scripts/fetch-vedabase.mjs --manifest           rebuild the manifest from the saved files
// API docs: https://vedabase.cc/en/api/

import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://vedabase.cc/api/v1";
const BOOK = "bg";
const args = process.argv.slice(2);
const lang = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "en";
const force = args.includes("--force");
const check = args.includes("--check");
const update = args.includes("--update");
const manifestOnly = args.includes("--manifest");

// The API allows 120 verse requests a minute per address. Stay under it.
const MIN_GAP_MS = 600;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = join(root, "content", "raw", BOOK, lang);
const manifestFile = join(rawDir, "manifest.json");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let lastRequest = 0;

async function getJson(url, attempt = 1) {
  const wait = lastRequest + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastRequest = Date.now();

  let res;
  try {
    res = await fetch(url, { headers: { Accept: "application/json", "User-Agent": "gitaverse-build/0.1" } });
  } catch (err) {
    if (attempt >= 5) throw err;
    await sleep(2000 * attempt);
    return getJson(url, attempt + 1);
  }
  if (res.status === 429 || res.status >= 500) {
    if (attempt >= 5) throw new Error(`${url} → HTTP ${res.status} after ${attempt} tries`);
    const retryAfter = Number(res.headers.get("retry-after")) || 5 * attempt;
    console.warn(`  ${res.status} on ${url}, waiting ${retryAfter}s`);
    await sleep(retryAfter * 1000);
    return getJson(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

const exists = (p) => access(p).then(() => true, () => false);

async function save(file, data) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(data, null, 2) + "\n");
}

/** Hash of the parsed content, so whitespace in the saved file doesn't matter. */
export const hashOf = (data) => createHash("sha256").update(JSON.stringify(data)).digest("hex");

const fileFor = (ref) => join(rawDir, `${ref.replace(`${BOOK}/`, "").replaceAll("/", "_")}.json`);
const relative = (file) => file.slice(root.length + 1);

async function loadManifest() {
  if (!(await exists(manifestFile))) return { source: API, book: BOOK, lang, entries: {} };
  return JSON.parse(await readFile(manifestFile, "utf8"));
}

async function saveManifest(manifest) {
  manifest.updated = new Date().toISOString();
  manifest.entries = Object.fromEntries(Object.entries(manifest.entries).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
  await save(manifestFile, manifest);
}

/** When each saved file was last committed, for files fetched before the manifest existed. */
function commitDates() {
  const dates = new Map();
  try {
    const out = execFileSync("git", ["log", "--format=@%cI", "--name-only", "--", relative(rawDir)], { cwd: root, encoding: "utf8" });
    let date = null;
    for (const line of out.split("\n")) {
      if (line.startsWith("@")) date = line.slice(1);
      else if (line && !dates.has(line)) dates.set(line, date);
    }
  } catch {
    // Not a git checkout: fall back to "now".
  }
  return dates;
}

function refsOf(toc) {
  // Front matter (Dedication, Introduction …) and every verse entry, in book order.
  const refs = [];
  for (const node of toc.children) {
    if (node.children) for (const v of node.children) refs.push(v.ref);
    else refs.push(node.ref);
  }
  return refs;
}

async function confirmBook() {
  const books = await getJson(`${API}/books?lang=${lang}`);
  const list = Array.isArray(books) ? books : books.books ?? books.data ?? [];
  const found = list.find((b) => (b.code ?? b.id ?? b.slug) === BOOK);
  if (!found) throw new Error(`/books does not list "${BOOK}". Got: ${list.map((b) => b.code ?? b.id ?? b.slug).join(", ")}`);
  console.log(`  /books lists ${BOOK}: ${found.title ?? found.name ?? ""}`);
}

async function rebuildManifest() {
  const toc = JSON.parse(await readFile(join(rawDir, "toc.json"), "utf8"));
  const dates = commitDates();
  const manifest = await loadManifest();
  const now = new Date().toISOString();
  for (const ref of ["toc", ...refsOf(toc)]) {
    const file = ref === "toc" ? join(rawDir, "toc.json") : fileFor(ref);
    if (!(await exists(file))) continue;
    const data = JSON.parse(await readFile(file, "utf8"));
    const prev = manifest.entries[ref];
    manifest.entries[ref] = { file: relative(file), sha256: hashOf(data), fetchedAt: prev?.fetchedAt ?? dates.get(relative(file)) ?? now };
  }
  await saveManifest(manifest);
  console.log(`Manifest: ${Object.keys(manifest.entries).length} entries → ${relative(manifestFile)}`);
}

async function checkSource() {
  const manifest = await loadManifest();
  await confirmBook();
  const toc = await getJson(`${API}/books/${BOOK}/toc?lang=${lang}`);
  const changed = [];
  const added = [];
  const now = new Date().toISOString();
  const record = async (ref, file, data) => {
    const h = hashOf(data);
    const prev = manifest.entries[ref];
    if (!prev) added.push(ref);
    else if (prev.sha256 !== h) changed.push(ref);
    else return;
    if (update) {
      await save(file, data);
      manifest.entries[ref] = { file: relative(file), sha256: h, fetchedAt: now };
    }
  };
  await record("toc", join(rawDir, "toc.json"), toc);
  const refs = refsOf(toc);
  const missing = Object.keys(manifest.entries).filter((r) => r !== "toc" && !refs.includes(r));
  for (const [i, ref] of refs.entries()) {
    await record(ref, fileFor(ref), await getJson(`${API}/verse/${ref}?lang=${lang}`));
    if ((i + 1) % 50 === 0) console.log(`  checked ${i + 1}/${refs.length}`);
  }
  if (update) await saveManifest(manifest);
  const report = { checkedAt: now, total: refs.length + 1, changed, added, missingAtSource: missing, saved: update };
  await save(join(rawDir, "check-report.json"), report);
  console.log(`Check: ${changed.length} changed, ${added.length} new, ${missing.length} gone from the source, of ${report.total}.${update ? " Saved." : ""}`);
  if (changed.length || added.length || missing.length) {
    console.log({ changed, added, missingAtSource: missing });
    process.exitCode = update ? 0 : 2;
  }
}

async function main() {
  if (manifestOnly) return rebuildManifest();
  console.log(`Fetching ${BOOK} (${lang}) from ${API}`);
  if (check) return checkSource();

  const manifest = await loadManifest();
  const now = () => new Date().toISOString();
  const tocFile = join(rawDir, "toc.json");
  let toc;
  if (!force && (await exists(tocFile))) {
    toc = JSON.parse(await readFile(tocFile, "utf8"));
  } else {
    await confirmBook();
    toc = await getJson(`${API}/books/${BOOK}/toc?lang=${lang}`);
    await save(tocFile, toc);
    manifest.entries.toc = { file: relative(tocFile), sha256: hashOf(toc), fetchedAt: now() };
  }

  const refs = refsOf(toc);
  let fetched = 0;
  let skipped = 0;
  for (const [i, ref] of refs.entries()) {
    const file = fileFor(ref);
    if (!force && (await exists(file))) {
      skipped++;
      continue;
    }
    const data = await getJson(`${API}/verse/${ref}?lang=${lang}`);
    await save(file, data);
    manifest.entries[ref] = { file: relative(file), sha256: hashOf(data), fetchedAt: now() };
    fetched++;
    if (fetched % 25 === 0) console.log(`  ${i + 1}/${refs.length} (${ref})`);
  }
  await saveManifest(manifest);
  console.log(`Done: ${fetched} fetched, ${skipped} already saved, ${refs.length} total → ${rawDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
