// Build-time access to the content produced by scripts/build-content.mjs.
// Pages are generated statically from public/data/bg/index.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { BookIndex, Chapter, VerseSummary } from "./content-types";
export type { BookIndex, Chapter, VerseSummary } from "./content-types";

let cache: BookIndex | null = null;

export function getBook(): BookIndex {
  if (!cache) {
    const file = join(process.cwd(), "public", "data", "bg", "index.json");
    cache = JSON.parse(readFileSync(file, "utf8")) as BookIndex;
  }
  return cache;
}

export function getChapter(n: number): Chapter | undefined {
  return getBook().chapters.find((c) => c.n === n);
}

/** Every verse entry in book order, with its chapter number. */
export function allVerses(): (VerseSummary & { chapter: number })[] {
  return getBook().chapters.flatMap((c) => c.verses.map((v) => ({ ...v, chapter: c.n })));
}

export function findVerse(id: string) {
  const list = allVerses();
  const i = list.findIndex((v) => v.id === id);
  if (i < 0) return undefined;
  return { verse: list[i], prev: list[i - 1], next: list[i + 1] };
}

export const verseLabel = (id: string) => `Bg. ${id}`;
