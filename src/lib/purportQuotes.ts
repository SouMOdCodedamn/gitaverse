"use client";
// Finds the sentences of Śrīla Prabhupāda's purport that speak most directly to a question,
// and returns them exactly as written: whole sentences, never reworded or joined.
import { dataUrl } from "./paths";

export type VerseDetailsFile = { id: string; synonyms: string | null; purport: string | null; url: string };
export type Quote = { text: string; score: number; hits: string[] };

const cache = new Map<string, Promise<VerseDetailsFile>>();
export function loadVerseDetails(id: string) {
  if (!cache.has(id)) {
    cache.set(
      id,
      fetch(dataUrl(`bg/verse/${id}.json`)).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      }),
    );
  }
  return cache.get(id)!;
}

/** "anxious" and "anxiety" should meet: compare long words by their first five letters. */
export const stemOf = (w: string) => (w.length >= 6 ? w.slice(0, 5) : w);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function matcherFor(words: string[]) {
  const stems = [...new Set(words.map((w) => stemOf(w.toLowerCase())).filter((w) => w.length > 2))];
  return stems.length ? new RegExp(`(^|[^\\p{L}])(${stems.map(escape).join("|")})[\\p{L}-]*`, "giu") : null;
}

/** Sentences of the purport's own prose (verse quotations in blockquotes are left out). */
function sentences(purport: string) {
  const out: string[] = [];
  for (const para of purport.split(/\n{2,}/)) {
    if (/^\s*>/.test(para) || /^\s*#/.test(para)) continue;
    const flat = para.replace(/\s*\n\s*/g, " ").trim();
    if (!flat) continue;
    for (const s of flat.split(/(?<=[.!?][”"’)]?)\s+(?=[“"(‘]?[A-Z])/u)) {
      const t = s.trim();
      if (t.length > 30) out.push(t);
    }
  }
  return out;
}

/** Up to `max` of the purport's sentences that best match the words, in the order they appear. */
export function bestQuotes(purport: string | null, words: string[], max = 2): Quote[] {
  if (!purport) return [];
  const re = matcherFor(words);
  if (!re) return [];
  const all = sentences(purport);
  const scored = all.map((text, i) => {
    const hits = new Set<string>();
    let count = 0;
    for (const m of text.matchAll(re)) {
      hits.add(stemOf(m[2].toLowerCase()));
      count++;
    }
    // distinct words matter most; very short or very long sentences read poorly on their own
    const len = text.length;
    const shape = len < 60 ? 0.6 : len > 420 ? 0.7 : 1;
    return { text, i, hits: [...hits], score: (hits.size * 2 + Math.min(count, 4) * 0.5) * shape };
  });
  return scored
    .filter((s) => s.hits.length > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, max)
    .sort((a, b) => a.i - b.i)
    .map(({ text, score, hits }) => ({ text, score, hits }));
}
