"use client";
// Review: every link of the knowledge graph with its evidence, so devotees can approve or reject
// the editorial ones. Decisions are kept in this browser and exported as a file for the repository.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { KIND_INFO } from "@/lib/graph";
import { nodeIndex } from "@/lib/lineage";
import { useEvidence, useGraph, type EvidenceRecord } from "@/lib/useData";

type Decision = "approve" | "reject";
const KEY = "gitaverse.review";
const PAGE = 50;

const EVIDENCE_TEXT: Record<string, string> = {
  DIRECT_TEXTUAL: "In the verse",
  PURPORT_SUPPORTED: "In the purport",
  CROSS_VERSE_REFERENCE: "Cited in the purport",
  SOURCE_STRUCTURE: "Book structure",
  PHILOSOPHICAL_INFERENCE: "Editorial reading",
  MODERN_APPLICATION: "Applied to life",
};
const keyOf = (r: EvidenceRecord) => `${r.source}|${r.target}|${r.type}`;

export function ReviewView() {
  const { data: ev, error } = useEvidence();
  const { data: graph } = useGraph();
  const byId = useMemo(() => (graph ? nodeIndex(graph) : null), [graph]);
  const [status, setStatus] = useState<"pending" | "verified" | "all">("pending");
  const [kind, setKind] = useState("all");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});

  useEffect(() => {
    try {
      setDecisions(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
    } catch {
      setDecisions({});
    }
  }, []);
  const decide = (k: string, d: Decision | null) => {
    const next = { ...decisions };
    if (d) next[k] = d;
    else delete next[k];
    setDecisions(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };

  const name = (id: string) => {
    const n = byId?.get(id);
    if (!n) return id;
    return n.kind === "verse" ? `Bg. ${n.id}` : n.kind === "chapter" ? `${n.label}: ${n.sub}` : n.label;
  };
  const types = useMemo(() => (ev ? [...new Set(ev.records.map((r) => r.evidence))] : []), [ev]);
  const list = useMemo(() => {
    if (!ev) return [];
    const t = q.trim().toLowerCase();
    return ev.records.filter(
      (r) =>
        (status === "all" || r.status === status) &&
        (kind === "all" || r.evidence === kind) &&
        (!t || `${name(r.source)} ${name(r.target)} ${r.quote ?? ""} ${r.note}`.toLowerCase().includes(t)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- name() depends on byId
  }, [ev, status, kind, q, byId]);

  const exportDecisions = () => {
    const rows = Object.entries(decisions).map(([key, decision]) => ({ key, decision }));
    const blob = new Blob([JSON.stringify({ app: "GitaVerse", kind: "link-review", exported: new Date().toISOString(), graphBuilt: ev?.builtAt, decisions: rows }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gitaverse-link-review-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  if (error) return <p className="error">{error}</p>;
  if (!ev) return <p className="muted">Loading the links…</p>;
  const done = Object.keys(decisions).length;

  return (
    <div className="review">
      <h1>Review links</h1>
      <p>
        Every connection in the graph and the evidence for it. Links taken mechanically from the book (its table of contents, the speakers&apos; headings, Śrīla Prabhupāda&apos;s own cross-references) are marked verified. All others are <span className="pending-tag">pending review</span> until devotees approve them. Quotes are exact excerpts of the unaltered vedabase.cc text, checked when the site is built.
      </p>
      <div className="review-stats">
        <span><b>{ev.stats.links}</b> links</span>
        <span><b>{ev.stats.byStatus.verified ?? 0}</b> verified</span>
        <span><b>{ev.stats.byStatus.pending ?? 0}</b> pending</span>
        <span><b>{done}</b> decided on this device</span>
        <button type="button" className="chip" onClick={exportDecisions} disabled={!done}>Export decisions</button>
      </div>

      <div className="review-filters">
        <select value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setShown(PAGE); }} aria-label="Status">
          <option value="pending">Pending review</option>
          <option value="verified">Verified</option>
          <option value="all">All</option>
        </select>
        <select value={kind} onChange={(e) => { setKind(e.target.value); setShown(PAGE); }} aria-label="Evidence">
          <option value="all">All evidence</option>
          {types.map((t) => <option key={t} value={t}>{EVIDENCE_TEXT[t] ?? t} ({ev.stats.byEvidence[t]})</option>)}
        </select>
        <input className="search-input" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} placeholder="Filter by verse, topic or words" aria-label="Filter" />
      </div>
      <p className="muted">{list.length} links</p>

      <ol className="review-list">
        {list.slice(0, shown).map((r) => {
          const k = keyOf(r);
          const d = decisions[k];
          const s = byId?.get(r.source);
          const t = byId?.get(r.target);
          return (
            <li key={k} className={`review-item${d ? ` is-${d}` : ""}`}>
              <div className="review-ends">
                <Link href={`/lineage/?node=${encodeURIComponent(r.source)}`} style={{ borderColor: s ? KIND_INFO[s.kind].color : undefined }}>{name(r.source)}</Link>
                <span className="muted">{r.rel.toLowerCase().replace(/_/g, " ")}</span>
                <Link href={`/lineage/?node=${encodeURIComponent(r.target)}`} style={{ borderColor: t ? KIND_INFO[t.kind].color : undefined }}>{name(r.target)}</Link>
              </div>
              <p className="review-meta">
                <b>{EVIDENCE_TEXT[r.evidence] ?? r.evidence}</b> · confidence {Math.round(r.confidence * 100)}% · {r.note}
                {r.status === "pending" && <> · <span className="pending-tag">pending review</span></>}
              </p>
              {r.quote && (
                <blockquote className="review-quote">
                  “{r.quote}”
                  {r.ref && (
                    <cite> · <Link href={`/verse/${r.ref}/${r.field === "purport" ? "#purport" : ""}`}>Bg. {r.ref}, {r.field === "synonyms" ? "word for word" : r.field}</Link></cite>
                  )}
                </blockquote>
              )}
              {!r.quote && r.ref && r.source !== r.ref && r.target !== r.ref && <p className="muted">See <Link href={`/verse/${r.ref}/`}>Bg. {r.ref}</Link></p>}
              {r.status === "pending" && (
                <div className="review-actions">
                  <button type="button" className={`chip${d === "approve" ? " chip-on" : ""}`} onClick={() => decide(k, d === "approve" ? null : "approve")}>Approve</button>
                  <button type="button" className={`chip${d === "reject" ? " chip-on" : ""}`} onClick={() => decide(k, d === "reject" ? null : "reject")}>Reject</button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {list.length > shown && <button type="button" className="chip" onClick={() => setShown(shown + PAGE)}>Show more</button>}

      <h2 className="section-title">Domains</h2>
      <ul className="domain-list">
        {ev.domains.map((d) => (
          <li key={d.id}>
            {d.shown ? <Link href={`/lineage/?node=domain:${d.id}`}>{d.label}</Link> : <span>{d.label}</span>} <span className="muted">· {d.gloss} · {d.topics.length ? `${d.topics.length} topics` : d.truth ? "anchored to its own verses" : "no topics yet, not shown in the graph"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
