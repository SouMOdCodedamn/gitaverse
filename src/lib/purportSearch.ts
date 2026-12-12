"use client";
// Full-text search over Śrīla Prabhupāda's purports, in the browser. The plain-text copy is
// loaded only when someone asks for it (about 300 KB over the wire), so ordinary search stays light.
import MiniSearch from "minisearch";
import { dataUrl } from "./paths";
import type { Lang } from "./i18n";

export type PurportHit = { id: string; score: number; snippet: string };

type Engine = { search: (q: string, limit?: number, combineWith?: "AND" | "OR") => PurportHit[]; texts: Record<string, string> };
const engines = new Map<Lang, Promise<Engine>>();

export function loadPurportSearch(lang: Lang = "en") {
  const cached = engines.get(lang);
  if (cached) return cached;
  const engine: Promise<Engine> = fetch(dataUrl(lang === "en" ? "bg/purport-text.json" : `bg/${lang}/purport-text.json`))
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<Record<string, string>>;
    })
    .then((texts) => {
      const mini = new MiniSearch<{ id: string; text: string }>({
        fields: ["text"],
        searchOptions: { prefix: true, fuzzy: 0.1, combineWith: "AND" },
      });
      mini.addAll(Object.entries(texts).map(([id, text]) => ({ id, text })));
      return {
        texts,
        search(q: string, limit = 40, combineWith: "AND" | "OR" = "AND") {
          return mini.search(q, { combineWith }).slice(0, limit).map((r) => ({ id: String(r.id), score: r.score, snippet: snippet(texts[r.id], r.terms) }));
        },
      };
    })
    .catch((e) => {
      engines.delete(lang);
      throw e;
    });
  engines.set(lang, engine);
  return engine;
}

/** A short excerpt around the first matched word, shown with ellipses and never reworded. */
function snippet(text: string, terms: string[]) {
  const lower = text.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const i = lower.indexOf(t.toLowerCase());
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) at = 0;
  let start = Math.max(0, at - 110);
  let end = Math.min(text.length, at + 170);
  if (start > 0) start = text.indexOf(" ", start) + 1;
  if (end < text.length) end = text.lastIndexOf(" ", end);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}
