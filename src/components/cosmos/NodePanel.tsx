"use client";
// Details for the selected point in the cosmos, with its connections grouped by relation.
import Link from "next/link";
import { useMemo } from "react";
import { KIND_INFO, kindLabel, linkLabel, neighbours, type GNode, type Graph, type LinkType } from "@/lib/graph";
import { useT } from "@/lib/i18n-client";

const ORDER: LinkType[] = ["heart", "part-of", "teaches", "helps-with", "asks", "answered-in", "refers-to", "mentions", "spoke", "belongs-to", "in-section", "next-verse"];

export function NodePanel({ graph, node, onSelect, onClose }: { graph: Graph; node: GNode; onSelect: (id: string) => void; onClose: () => void }) {
  const { lang, t, href } = useT();
  const groups = useMemo(() => {
    const ns = neighbours(graph, node.id).filter((x) => !(node.kind === "chapter" && x.type === "belongs-to"));
    const by = new Map<string, typeof ns>();
    for (const x of ns) {
      const key = `${x.type}|${x.dir}`;
      if (!by.has(key)) by.set(key, []);
      by.get(key)!.push(x);
    }
    return [...by.entries()].sort((a, b) => ORDER.indexOf(a[0].split("|")[0] as LinkType) - ORDER.indexOf(b[0].split("|")[0] as LinkType));
  }, [graph, node]);

  const chapterVerses = node.kind === "chapter" ? graph.nodes.filter((n) => n.kind === "verse" && n.chapter === node.n) : [];

  return (
    <aside className="node-panel" aria-label={node.label}>
      <button type="button" className="panel-close" onClick={onClose} aria-label={t("close")}>
        ×
      </button>
      <p className="panel-kind" style={{ color: KIND_INFO[node.kind].color }}>
        {kindLabel(node.kind, lang)}
      </p>
      <h2>{node.kind === "chapter" ? `${node.label}: ${node.sub}` : node.label}</h2>
      {node.sub && node.kind !== "chapter" && <p className={node.kind === "verse" ? "panel-translation" : "muted"}>{node.sub}</p>}

      <p>
        <Link href={`${href("/lineage/")}?node=${encodeURIComponent(node.id)}`}>{t("traceIt")}</Link>
      </p>
      {node.kind === "verse" && (
        <p>
          <Link href={href(`/verse/${node.id}/`)}>{t("readVerseFull", { ref: node.label })}</Link>
        </p>
      )}
      {node.kind === "chapter" && (
        <>
          <p>
            <Link href={href(`/chapter/${node.n}/`)}>{t("readChapterArrow", { n: node.n ?? "" })}</Link>
          </p>
          <div className="chip-row">
            {chapterVerses.map((v) => (
              <button key={v.id} type="button" className="chip" onClick={() => onSelect(v.id)}>
                {v.id}
              </button>
            ))}
          </div>
        </>
      )}
      {(node.kind === "concept" || node.kind === "situation" || node.kind === "domain") && (
        <p>
          <Link href={`${href("/ask/")}?q=${encodeURIComponent(node.label)}`}>{t("askAboutArrow", { x: node.label })}</Link>
        </p>
      )}

      {groups.map(([key, items]) => {
        const [type, dir] = key.split("|") as [LinkType, "in" | "out"];
        const title = linkLabel(type, dir, lang);
        return (
          <section key={key} className="panel-group">
            <h3>
              {title} <span className="muted">({items.length})</span>
            </h3>
            <ul>
              {items.slice(0, 40).map(({ node: n, pending }) => (
                <li key={n.id}>
                  <button type="button" className="panel-link" onClick={() => onSelect(n.id)}>
                    <span className="dot" style={{ background: KIND_INFO[n.kind].color }} />
                    <span>
                      <b>{n.kind === "chapter" ? `${n.label}: ${n.sub}` : n.label}</b>
                      {n.kind === "verse" && n.sub && <span className="panel-snippet"> {n.sub.slice(0, 110)}{n.sub.length > 110 ? "…" : ""}</span>}
                      {pending && <> <span className="pending-tag">{t("pendingReview")}</span></>}
                    </span>
                  </button>
                </li>
              ))}
              {items.length > 40 && <li className="muted">{t("andMore", { n: items.length - 40 })}</li>}
            </ul>
          </section>
        );
      })}
    </aside>
  );
}

