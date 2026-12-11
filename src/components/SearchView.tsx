"use client";
// Instant search over every translation and transliteration, and optionally every purport, in the browser.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createEngine } from "@/lib/ask";
import { loadPurportSearch, type PurportHit } from "@/lib/purportSearch";
import { useBook, useGraph } from "@/lib/useData";

export function SearchView() {
  const params = useSearchParams();
  const { data: book } = useBook();
  const { data: graph } = useGraph();
  const engine = useMemo(() => (book && graph ? createEngine(book, graph) : null), [book, graph]);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [inPurports, setInPurports] = useState(params.get("in") === "purports");
  const [purportHits, setPurportHits] = useState<PurportHit[] | null>(null);
  const [purportState, setPurportState] = useState<"idle" | "loading" | "error">("idle");
  const hits = useMemo(() => (engine && q.trim().length > 1 ? engine.search(q, 40) : []), [engine, q]);
  const translationOf = useMemo(() => new Map(book?.chapters.flatMap((c) => c.verses.map((v) => [v.id, v.translation] as const)) ?? []), [book]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (q) url.searchParams.set("q", q);
    else url.searchParams.delete("q");
    if (inPurports) url.searchParams.set("in", "purports");
    else url.searchParams.delete("in");
    window.history.replaceState(null, "", url);
  }, [q, inPurports]);

  useEffect(() => {
    if (!inPurports || q.trim().length < 3) {
      setPurportHits(null);
      return;
    }
    let live = true;
    setPurportState("loading");
    const t = setTimeout(() => {
      loadPurportSearch().then(
        (s) => {
          if (!live) return;
          setPurportHits(s.search(q, 40));
          setPurportState("idle");
        },
        () => live && setPurportState("error"),
      );
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, inPurports]);

  return (
    <div>
      <h1>Search</h1>
      <input className="search-input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search translations or Sanskrit, e.g. peace, yoga, 2.47" aria-label="Search" />
      <div className="search-scope" role="radiogroup" aria-label="Search in">
        <button type="button" role="radio" aria-checked={!inPurports} className={`chip${!inPurports ? " chip-on" : ""}`} onClick={() => setInPurports(false)}>Translations</button>
        <button type="button" role="radio" aria-checked={inPurports} className={`chip${inPurports ? " chip-on" : ""}`} onClick={() => setInPurports(true)}>Purports</button>
      </div>

      {!inPurports && (
        <>
          {!engine && <p className="muted">Loading…</p>}
          {engine && q.trim().length > 1 && <p className="muted">{hits.length === 40 ? "Top 40 matches" : `${hits.length} matches`}</p>}
          <ol className="hits">
            {hits.map((h) => (
              <li key={h.verse.id} className="hit">
                <Link href={`/verse/${h.verse.id}/`} className="hit-ref">Bg. {h.verse.id}</Link>
                <p className="hit-translation">{h.verse.translation}</p>
              </li>
            ))}
          </ol>
        </>
      )}

      {inPurports && (
        <>
          {q.trim().length < 3 && <p className="muted">Type at least three letters to search all of Śrīla Prabhupāda&apos;s purports. Every word must appear.</p>}
          {purportState === "loading" && !purportHits && <p className="muted">Loading the purports…</p>}
          {purportState === "error" && <p className="error">Could not load the purports. Check your connection and try again.</p>}
          {purportHits && <p className="muted">{purportHits.length === 40 ? "Top 40 purports" : `${purportHits.length} purports`}</p>}
          <ol className="hits">
            {purportHits?.map((h) => (
              <li key={h.id} className="hit">
                <Link href={`/verse/${h.id}/#purport`} className="hit-ref">Bg. {h.id}</Link>
                <p className="hit-translation">{translationOf.get(h.id)}</p>
                <p className="hit-snippet"><span className="muted">From the purport: </span>{h.snippet}</p>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
