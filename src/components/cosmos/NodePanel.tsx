"use client";
// Details for the selected point in the cosmos, with its connections grouped by relation.
import Link from "next/link";
import { useMemo } from "react";
import { KIND_INFO, LINK_LABEL, neighbours, type GNode, type Graph, type LinkType } from "@/lib/graph";

const ORDER: LinkType[] = ["heart", "part-of", "teaches", "helps-with", "asks", "answered-in", "refers-to", "mentions", "spoke", "belongs-to", "in-section", "next-verse"];

export function NodePanel({ graph, node, onSelect, onClose }: { graph: Graph; node: GNode; onSelect: (id: string) => void; onClose: () => void }) {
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
    <aside className="node-panel" aria-label={`About ${node.label}`}>
      <button type="button" className="panel-close" onClick={onClose} aria-label="Close">
        ×
      </button>
      <p className="panel-kind" style={{ color: KIND_INFO[node.kind].color }}>
        {KIND_INFO[node.kind].label}
      </p>
      <h2>{node.kind === "chapter" ? `${node.label}: ${node.sub}` : node.label}</h2>
      {node.sub && node.kind !== "chapter" && <p className={node.kind === "verse" ? "panel-translation" : "muted"}>{node.sub}</p>}

      <p>
        <Link href={`/lineage/?node=${encodeURIComponent(node.id)}`}>Trace its lineage →</Link>
      </p>
      {node.kind === "verse" && (
        <p>
          <Link href={`/verse/${node.id}/`}>Read {node.label} with word-for-word and purport →</Link>
        </p>
      )}
      {node.kind === "chapter" && (
        <>
          <p>
            <Link href={`/chapter/${node.n}/`}>Read chapter {node.n} →</Link>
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
          <Link href={`/ask/?q=${encodeURIComponent(node.label)}`}>Ask about {node.label} →</Link>
        </p>
      )}

      {groups.map(([key, items]) => {
        const [type, dir] = key.split("|") as [LinkType, "in" | "out"];
        const title = dir === "out" ? LINK_LABEL[type] : reverseLabel(type);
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
                      {pending && <> <span className="pending-tag">pending review</span></>}
                    </span>
                  </button>
                </li>
              ))}
              {items.length > 40 && <li className="muted">and {items.length - 40} more</li>}
            </ul>
          </section>
        );
      })}
    </aside>
  );
}

function reverseLabel(t: LinkType): string {
  switch (t) {
    case "teaches": return "taught in";
    case "mentions": return "mentioned in";
    case "helps-with": return "verses that help";
    case "belongs-to": return "verses";
    case "in-section": return "chapters";
    case "spoke": return "spoken by";
    case "asks": return "asked in question";
    case "answered-in": return "answers the question";
    case "refers-to": return "referred to from";
    case "next-verse": return "previous";
    case "heart": return "heart of the Gītā";
    case "part-of": return "topics in this domain";
    default: return t;
  }
}
