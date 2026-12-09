"use client";
// Instant search over every translation and transliteration, in the browser.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createEngine } from "@/lib/ask";
import { useBook, useGraph } from "@/lib/useData";

export function SearchView() {
  const params = useSearchParams();
  const { data: book } = useBook();
  const { data: graph } = useGraph();
  const engine = useMemo(() => (book && graph ? createEngine(book, graph) : null), [book, graph]);
  const [q, setQ] = useState(params.get("q") ?? "");
  const hits = useMemo(() => (engine && q.trim().length > 1 ? engine.search(q, 40) : []), [engine, q]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (q) url.searchParams.set("q", q);
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }, [q]);

  return (
    <div>
      <h1>Search</h1>
      <input className="search-input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search translations or Sanskrit, e.g. peace, yoga, 2.47" aria-label="Search" />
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
    </div>
  );
}
