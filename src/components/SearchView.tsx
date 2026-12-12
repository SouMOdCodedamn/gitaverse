"use client";
// Instant search over every translation and transliteration, and optionally every purport, in the browser.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createEngine } from "@/lib/ask";
import { loadPurportSearch, type PurportHit } from "@/lib/purportSearch";
import { useBook, useGraph } from "@/lib/useData";
import { verseRef } from "@/lib/i18n";
import { useT } from "@/lib/i18n-client";

export function SearchView() {
  const params = useSearchParams();
  const { lang, t, href } = useT();
  const { data: book } = useBook();
  const { data: graph } = useGraph();
  const engine = useMemo(() => (book && graph ? createEngine(book, graph, lang) : null), [book, graph, lang]);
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
      loadPurportSearch(lang).then(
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
  }, [q, inPurports, lang]);

  return (
    <div>
      <h1>{t("searchTitle")}</h1>
      <input className="search-input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} aria-label={t("searchTitle")} />
      <div className="search-scope" role="radiogroup" aria-label="Search in">
        <button type="button" role="radio" aria-checked={!inPurports} className={`chip${!inPurports ? " chip-on" : ""}`} onClick={() => setInPurports(false)}>{t("scopeTranslations")}</button>
        <button type="button" role="radio" aria-checked={inPurports} className={`chip${inPurports ? " chip-on" : ""}`} onClick={() => setInPurports(true)}>{t("scopePurports")}</button>
      </div>

      {!inPurports && (
        <>
          {!engine && <p className="muted">{t("loading")}</p>}
          {engine && q.trim().length > 1 && <p className="muted">{hits.length === 40 ? t("top40") : t("nMatches", { n: hits.length })}</p>}
          <ol className="hits">
            {hits.map((h) => (
              <li key={h.verse.id} className="hit">
                <Link href={href(`/verse/${h.verse.id}/`)} className="hit-ref">{verseRef(h.verse.id, lang)}</Link>
                <p className="hit-translation">{h.verse.translation}</p>
              </li>
            ))}
          </ol>
        </>
      )}

      {inPurports && (
        <>
          {q.trim().length < 3 && <p className="muted">{t("purportHint")}</p>}
          {purportState === "loading" && !purportHits && <p className="muted">{t("loadingPurports")}</p>}
          {purportState === "error" && <p className="error">{t("purportError")}</p>}
          {purportHits && <p className="muted">{purportHits.length === 40 ? t("top40Purports") : t("nPurports", { n: purportHits.length })}</p>}
          <ol className="hits">
            {purportHits?.map((h) => (
              <li key={h.id} className="hit">
                <Link href={href(`/verse/${h.id}/`) + "#purport"} className="hit-ref">{verseRef(h.id, lang)}</Link>
                <p className="hit-translation">{translationOf.get(h.id)}</p>
                <p className="hit-snippet"><span className="muted">{t("fromPurport")} </span>{h.snippet}</p>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
