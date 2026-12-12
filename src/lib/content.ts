// Build-time access to the content produced by scripts/build-content.mjs.
// English pages read public/data/bg/index.json; Hindi pages read public/data/bg/hi/index.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { BookIndex, Chapter, VerseSummary } from "./content-types";
import type { Lang } from "./i18n";
export type { BookIndex, Chapter, VerseSummary } from "./content-types";

const cache = new Map<Lang, BookIndex>();
export const dataDir = (lang: Lang) =>
  lang === "en" ? join(process.cwd(), "public", "data", "bg") : join(process.cwd(), "public", "data", "bg", lang);

export function getBook(lang: Lang = "en"): BookIndex {
  if (!cache.has(lang)) cache.set(lang, JSON.parse(readFileSync(join(dataDir(lang), "index.json"), "utf8")) as BookIndex);
  return cache.get(lang)!;
}

export function getChapter(n: number, lang: Lang = "en"): Chapter | undefined {
  return getBook(lang).chapters.find((c) => c.n === n);
}

/** Every verse entry in book order, with its chapter number. */
export function allVerses(lang: Lang = "en"): (VerseSummary & { chapter: number })[] {
  return getBook(lang).chapters.flatMap((c) => c.verses.map((v) => ({ ...v, chapter: c.n })));
}

export function findVerse(id: string, lang: Lang = "en") {
  const list = allVerses(lang);
  const i = list.findIndex((v) => v.id === id);
  if (i < 0) return undefined;
  return { verse: list[i], prev: list[i - 1], next: list[i + 1] };
}

/** Entries of `lang` that overlap verse `id` of the other edition (verses can be joined differently). */
export function coveringEntries(id: string, lang: Lang) {
  const m = id.match(/^(\d+)\.(\d+)(?:-(\d+))?$/);
  if (!m) return [];
  const [ch, from, to] = [Number(m[1]), Number(m[2]), Number(m[3] ?? m[2])];
  return (getChapter(ch, lang)?.verses ?? []).filter((v) => v.from <= to && v.to >= from);
}

/** Ids that have a page in either edition, so the language switch can always just change the prefix. */
export function allVerseIds() {
  return [...new Set([...allVerses("en"), ...allVerses("hi")].map((v) => v.id))];
}

export const verseLabel = (id: string, lang: Lang = "en") => (lang === "hi" ? `भ.गी. ${id}` : `Bg. ${id}`);
