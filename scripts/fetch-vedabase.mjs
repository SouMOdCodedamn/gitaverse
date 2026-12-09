// Downloads Bhagavad-gītā As It Is (1972 edition) from the vedabase.cc API into content/raw/.
// Each response is saved as-is, so the text is never altered. Already-saved files are skipped,
// which makes the script resumable and keeps us well inside the API's rate limits.
//
// Usage: node scripts/fetch-vedabase.mjs [--lang en] [--force]
// API docs: https://vedabase.cc/en/api/

import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://vedabase.cc/api/v1";
const BOOK = "bg";
const args = process.argv.slice(2);
const lang = args.includes("--lang") ? args[args.indexOf("--lang") + 1] : "en";
const force = args.includes("--force");

// The API allows 120 verse requests a minute per address. Stay under it.
const MIN_GAP_MS = 600;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const rawDir = join(root, "content", "raw", BOOK, lang);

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

async function main() {
  console.log(`Fetching ${BOOK} (${lang}) from ${API}`);

  const tocFile = join(rawDir, "toc.json");
  let toc;
  if (!force && (await exists(tocFile))) {
    toc = JSON.parse(await readFile(tocFile, "utf8"));
  } else {
    toc = await getJson(`${API}/books/${BOOK}/toc?lang=${lang}`);
    await save(tocFile, toc);
  }

  // Front matter (Dedication, Introduction …) and every verse entry, in book order.
  const refs = [];
  for (const node of toc.children) {
    if (node.children) for (const v of node.children) refs.push(v.ref);
    else refs.push(node.ref);
  }

  let fetched = 0;
  let skipped = 0;
  for (const [i, ref] of refs.entries()) {
    const file = join(rawDir, `${ref.replace(`${BOOK}/`, "").replaceAll("/", "_")}.json`);
    if (!force && (await exists(file))) {
      skipped++;
      continue;
    }
    const data = await getJson(`${API}/verse/${ref}?lang=${lang}`);
    await save(file, data);
    fetched++;
    if (fetched % 25 === 0) console.log(`  ${i + 1}/${refs.length} (${ref})`);
  }

  console.log(`Done: ${fetched} fetched, ${skipped} already saved, ${refs.length} total → ${rawDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
