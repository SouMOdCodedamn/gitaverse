// Build-time access to the content produced by scripts/build-content.mjs.
// Pages are generated statically from public/data/bg/index.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export type VerseSummary = {
  id: string;
  from: number;
  to: number;
  devanagari: string | null;
  transliteration: string | null;
  translation: string;
  hasPurport: boolean;
  url: string;
};

export type Chapter = { n: number; title: string; verseCount: number; verses: VerseSummary[] };

export type BookIndex = {
  book: string;
  lang: string;
  title: string;
  source: { name: string; edition: string; url: string; terms: string };
  builtAt: string;
  stats: { chapters: number; entries: number; verses: number; versesPerChapter: Record<string, number> };
  frontMatter: { id: string; title: string; url: string }[];
  chapters: Chapter[];
};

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
