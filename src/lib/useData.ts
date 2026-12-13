"use client";
// Loads the static data files once per page and shares them between components.
import { useEffect, useMemo, useState } from "react";
import { dataUrl } from "./paths";
import type { Graph } from "./graph";
import type { BookIndex } from "./content-types";
import { type Lang } from "./i18n";
import { useLang } from "./i18n-client";

const cache = new Map<string, Promise<unknown>>();
function load<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(
      path,
      fetch(dataUrl(path)).then((r) => {
        if (!r.ok) throw new Error(`${path}: ${r.status}`);
        return r.json();
      }),
    );
  }
  return cache.get(path) as Promise<T>;
}

function useJson<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!path) return;
    let live = true;
    load<T>(path).then(
      (d) => live && setData(d),
      () => live && setError("Could not load the data. Check your connection and reload."),
    );
    return () => {
      live = false;
    };
  }, [path]);
  return { data, error };
}

/**
 * The graph, named in the page's language. On Hindi pages every point carries its Hindi name,
 * verse points show the Hindi translation, and Hindi words are matched before the English ones.
 */
export function useGraph(only?: Lang) {
  const page = useLang();
  const lang = only ?? page;
  const graph = useJson<Graph>("bg/graph.json");
  const hiBook = useJson<BookIndex>(lang === "hi" ? "bg/hi/index.json" : null);
  const data = useMemo(() => {
    if (!graph.data || lang === "en") return graph.data;
    return hiBook.data ? localizeGraph(graph.data, hiBook.data) : null;
  }, [graph.data, hiBook.data, lang]);
  return { data, error: graph.error ?? hiBook.error };
}

function localizeGraph(g: Graph, hi: BookIndex): Graph {
  const tr = new Map(hi.chapters.flatMap((c) => c.verses.map((v) => [v.id, v.translation] as const)));
  const nodes = g.nodes.map((n) => {
    if (n.kind === "verse") return { ...n, label: `भ.गी. ${n.id}`, sub: tr.get(n.id) ?? n.sub };
    const sub = n.kind === "question" ? tr.get(n.asks?.[0] ?? "") : n.subHi;
    return { ...n, label: n.labelHi ?? n.label, sub, words: [...(n.wordsHi ?? []), ...(n.words ?? [])] };
  });
  return { ...g, nodes, links: g.links.map((l) => ({ ...l })) };
}
/** The book index in the page's language (or the one asked for). */
export function useBook(lang?: Lang) {
  const page = useLang();
  const l = lang ?? page;
  return useJson<BookIndex>(l === "en" ? "bg/index.json" : `bg/${l}/index.json`);
}

export type EvidenceRecord = {
  source: string;
  target: string;
  type: string;
  rel: string;
  evidence: string;
  status: "verified" | "pending";
  confidence: number;
  ref?: string;
  field?: "translation" | "synonyms" | "purport" | "transliteration";
  quote?: string | null;
  note: string;
};
export type EvidenceFile = {
  version: number;
  builtAt: string;
  stats: { links: number; byEvidence: Record<string, number>; byStatus: Record<string, number> };
  domains: { id: string; label: string; gloss: string; truth?: string; shown: boolean; topics: string[] }[];
  records: EvidenceRecord[];
};
export const useEvidence = () => useJson<EvidenceFile>("bg/evidence.json");
