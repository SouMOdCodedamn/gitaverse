"use client";
// Loads the static data files once per page and shares them between components.
import { useEffect, useState } from "react";
import { dataUrl } from "./paths";
import type { Graph } from "./graph";
import type { BookIndex } from "./content-types";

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

function useJson<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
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

export const useGraph = () => useJson<Graph>("bg/graph.json");
export const useBook = () => useJson<BookIndex>("bg/index.json");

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
