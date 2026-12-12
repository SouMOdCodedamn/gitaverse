"use client";
// Lineage: one point in the centre, what leads to it on the left and what follows from it on the right.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { evidenceLabel, KIND_INFO, kindLabel, kindTag, type GNode } from "@/lib/graph";
import { useT } from "@/lib/i18n-client";
import { groupTitle, isTopic, lineageOf, linkKey, nodeIndex, type LineageGroup } from "@/lib/lineage";
import { useBook, useEvidence, useGraph, type EvidenceRecord } from "@/lib/useData";
import { NodePicker, nodeTitle } from "./NodePicker";

const DEFAULT = "2.47";

export function LineageView() {
  const params = useSearchParams();
  const router = useRouter();
  const { lang, t, href } = useT();
  const { data: graph, error } = useGraph();
  const { data: book } = useBook();
  const byId = useMemo(() => (graph ? nodeIndex(graph) : null), [graph]);
  const id = params.get("node") ?? DEFAULT;
  const focus = byId?.get(id) ?? null;
  const lineage = useMemo(() => (graph && byId && focus ? lineageOf(graph, focus.id, byId) : null), [graph, byId, focus]);
  const verse = useMemo(() => (book && focus?.kind === "verse" ? book.chapters.flatMap((c) => c.verses).find((v) => v.id === focus.id) : undefined), [book, focus]);

  const go = useCallback((next: string) => {
    router.push(`${href("/lineage/")}?node=${encodeURIComponent(next)}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- href follows lang
  }, [router, lang]);

  if (error) return <p className="error">{error}</p>;
  if (!graph || !byId) return <p className="muted">{t("opening")}</p>;

  return (
    <div className="lineage">
      <header className="lineage-head">
        <div>
          <h1>{t("lineageTitle")}</h1>
          <p className="muted">
            {t("lineageIntro")}{" "}
            <span className="pending-tag">{t("pendingReview")}</span> {t("lineageIntro2")} <Link href="/review/">{t("reviewLinks")}</Link>
          </p>
        </div>
        <NodePicker graph={graph} onPick={go} placeholder={t("findNode")} />
      </header>

      {!focus || !lineage ? (
        <p>
          {t("nothingFound", { id })} <button type="button" className="link-button" onClick={() => go(DEFAULT)}>{t("startFrom247")}</button>
        </p>
      ) : (
        <Diagram focus={focus} left={lineage.left} right={lineage.right} onPick={go}>
          <FocusCard node={focus} devanagari={verse?.devanagari} transliteration={verse?.transliteration} />
        </Diagram>
      )}

      <section className="lineage-browse" aria-label={t("startTopic")}>
        <h2 className="section-title">{t("startTopic")}</h2>
        {(["domain", "concept", "situation", "question", "chapter", "speaker"] as const).map((k) => (
          <div key={k} className="browse-row">
            <h3 style={{ color: KIND_INFO[k].color }}>{kindLabel(k, lang)}</h3>
            <div className="chip-row">
              {graph.nodes
                .filter((n) => n.kind === k)
                .map((n) => (
                  <button key={n.id} type="button" className={`chip${n.id === focus?.id ? " chip-on" : ""}`} onClick={() => go(n.id)} title={n.sub}>
                    {k === "chapter" ? n.n : k === "question" ? n.label.replace(/^(Arjuna asks|अर्जुन का प्रश्न) /, "") : n.label}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

function FocusCard({ node, devanagari, transliteration }: { node: GNode; devanagari?: string | null; transliteration?: string | null }) {
  const info = KIND_INFO[node.kind];
  const { lang, t, href } = useT();
  return (
    <div className="focus-card" style={{ borderColor: info.color }}>
      <p className="panel-kind" style={{ color: info.color }}>{kindTag(node.kind, lang)}</p>
      <h2>{nodeTitle(node)}</h2>
      {node.kind === "verse" && devanagari && <p className="focus-deva" lang="sa">{devanagari}</p>}
      {node.kind === "verse" && transliteration && <p className="focus-translit">{transliteration}</p>}
      {node.sub && node.kind !== "chapter" && node.kind !== "concept" && <p className={node.kind === "verse" ? "focus-translation" : "muted"}>{node.sub}</p>}
      <div className="focus-actions">
        {node.kind === "verse" && <Link href={href(`/verse/${node.id}/`)}>{t("readWithPurport")}</Link>}
        {node.kind === "chapter" && <Link href={href(`/chapter/${node.n}/`)}>{t("readChapter", { n: node.n ?? "" })}</Link>}
        {node.kind === "question" && node.asks?.[0] && <Link href={href(`/verse/${node.asks[0]}/`)}>{t("readQuestion")}</Link>}
        {isTopic(node) && <Link href={`${href("/ask/")}?q=${encodeURIComponent(node.label)}`}>{t("askAbout")}</Link>}
        <Link href={`${href("/cosmos/")}?focus=${encodeURIComponent(node.id)}`}>{t("seeInExplore")}</Link>
        <Link href={`${href("/reflect/")}?link=${encodeURIComponent(node.id)}`}>{t("reflect")}</Link>
      </div>
    </div>
  );
}

function useEvidenceIndex() {
  const { data } = useEvidence();
  return useMemo(() => (data ? new Map(data.records.map((r) => [`${r.source}|${r.target}|${r.type}`, r])) : null), [data]);
}

function Diagram({ focus, left, right, onPick, children }: { focus: GNode; left: LineageGroup[]; right: LineageGroup[]; onPick: (id: string) => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const evidence = useEvidenceIndex();
  const { t } = useT();
  const [paths, setPaths] = useState<{ d: string; color: string }[]>([]);

  const measure = useCallback(() => {
    const root = box.current;
    if (!root) return;
    const centre = root.querySelector<HTMLElement>(".lineage-focus .focus-card");
    if (!centre || getComputedStyle(root).display !== "grid" || window.innerWidth < 900) return setPaths([]);
    const r0 = root.getBoundingClientRect();
    const c = centre.getBoundingClientRect();
    const out: { d: string; color: string }[] = [];
    const els = [...root.querySelectorAll<HTMLElement>("[data-side]")];
    const count = { left: els.filter((e) => e.dataset.side === "left").length, right: els.filter((e) => e.dataset.side === "right").length };
    const seen = { left: 0, right: 0 };
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      const y1 = r.top + r.height / 2 - r0.top;
      // Spread the ends along the focus card so the wires fan in instead of bunching.
      const side = el.dataset.side as "left" | "right";
      const k = (seen[side]++ + 0.5) / count[side];
      const y2 = c.top - r0.top + 22 + (c.height - 44) * k;
      const color = el.dataset.color ?? "#888";
      if (el.dataset.side === "left") {
        const x1 = r.right - r0.left;
        const x2 = c.left - r0.left;
        const m = (x1 + x2) / 2;
        out.push({ d: `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`, color });
      } else {
        const x1 = c.right - r0.left;
        const x2 = r.left - r0.left;
        const m = (x1 + x2) / 2;
        out.push({ d: `M${x1},${y2} C${m},${y2} ${m},${y1} ${x2},${y1}`, color });
      }
    });
    setPaths(out);
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, focus, left, right]);

  // Fonts can change heights after the first paint.
  useEffect(() => {
    document.fonts?.ready.then(measure);
  }, [measure]);

  return (
    <div className="lineage-diagram" ref={box}>
      <svg className="lineage-wires" aria-hidden="true">
        {paths.map((p, i) => (
          <path key={i} d={p.d} stroke={p.color} />
        ))}
      </svg>
      <Column side="left" groups={left} onPick={onPick} evidence={evidence} empty={t("begins")} />
      <div className="lineage-focus">{children}</div>
      <Column side="right" groups={right} onPick={onPick} evidence={evidence} empty={t("nothingFurther")} />
    </div>
  );
}

function Column({ side, groups, onPick, evidence, empty }: { side: "left" | "right"; groups: LineageGroup[]; onPick: (id: string) => void; evidence: Map<string, EvidenceRecord> | null; empty: string }) {
  const { lang, t } = useT();
  return (
    <div className={`lineage-col lineage-${side}`}>
      <p className="lineage-col-title">{side === "left" ? t("leadsHere") : t("follows")}</p>
      {groups.length === 0 && <p className="muted">{empty}</p>}
      {groups.map((g) => (
        <section key={g.title} className="lineage-group">
          <h3>
            {groupTitle(g.title, lang)} {g.total > 1 && <span className="muted">({g.total})</span>}
          </h3>
          <ul>
            {g.items.map((n, i) => (
              <li key={n.id}>
                <button
                  type="button"
                  className="lineage-item"
                  onClick={() => onPick(n.id)}
                  {...(i < 6 ? { "data-side": side, "data-color": KIND_INFO[n.kind].color } : {})}
                  style={{ borderLeftColor: KIND_INFO[n.kind].color }}
                >
                  <b>{nodeTitle(n)}</b>
                  {n.kind === "verse" && n.sub && <span className="lineage-snippet">{n.sub.length > 120 ? `${n.sub.slice(0, 120)}…` : n.sub}</span>}
                  {n.kind === "question" && n.sub && <span className="lineage-snippet">{n.sub.length > 100 ? `${n.sub.slice(0, 100)}…` : n.sub}</span>}
                  <Evidence link={g.links[n.id]} record={g.links[n.id] ? evidence?.get(linkKey(g.links[n.id])) : undefined} />
                </button>
              </li>
            ))}
          </ul>
          {g.total > g.items.length && <p className="muted lineage-more">{t("andMore", { n: g.total - g.items.length })}</p>}
        </section>
      ))}
    </div>
  );
}

function Evidence({ link, record }: { link?: import("@/lib/graph").GLink; record?: EvidenceRecord }) {
  const { lang, t } = useT();
  if (!link?.ev) return <span className="ev-line muted">{t("sharedVerses")}</span>;
  const pending = link.st === "p";
  return (
    <span className="ev-line" title={record && lang === "en" ? `${record.note}${record.quote ? `\n“${record.quote}”` : ""}` : undefined}>
      <span className="muted">{evidenceLabel(link.ev, lang)}</span>
      {pending && <span className="pending-tag">{t("pendingReview")}</span>}
      {lang === "en" && record?.quote && (record.field === "purport" || record.field === "synonyms") && <span className="ev-quote">“{record.quote}”</span>}
    </span>
  );
}
