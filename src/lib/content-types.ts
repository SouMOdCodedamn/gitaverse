// Shapes of public/data/bg/index.json, shared by build-time and browser code.
export type VerseSummary = {
  id: string;
  /** Canonical id, e.g. BG_2_47 or BG_1_16-18. */
  cid: string;
  from: number;
  to: number;
  devanagari: string | null;
  transliteration: string | null;
  translation: string;
  hasPurport: boolean;
  url: string;
  /** Hindi index only: the English entries this one overlaps. */
  en?: string[];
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

