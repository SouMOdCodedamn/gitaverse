// After `next build`, lists the built JavaScript and CSS in out/sw.js so the service worker
// caches them on install and every view (cosmos, ask, search) works offline after one visit.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const out = fileURLToPath(new URL("../out", import.meta.url));

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])));
  return files.flat();
}

const assets = (await walk(join(out, "_next", "static"))).filter((f) => /\.(js|css|woff2)$/.test(f) && !/(cyrillic|greek|vietnamese)/.test(f)).map((f) => "/" + relative(out, f).split("\\").join("/"));
const sw = join(out, "sw.js");
const src = await readFile(sw, "utf8");
if (!src.includes("const ASSETS = [];")) throw new Error("sw.js has no ASSETS placeholder");
await writeFile(sw, src.replace("const ASSETS = [];", `const ASSETS = ${JSON.stringify(assets)};`));
console.log(`sw.js: precaching ${assets.length} built files`);
