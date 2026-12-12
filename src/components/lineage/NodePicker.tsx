"use client";
// A small type-ahead over every point in the graph: verses by number, everything else by name.
import { useId, useMemo, useState } from "react";
import { KIND_INFO, kindTag, type GNode, type Graph } from "@/lib/graph";
import { useT } from "@/lib/i18n-client";

export function nodeTitle(n: GNode) {
  if (n.kind === "chapter") return `${n.label}: ${n.sub}`;
  if (n.kind === "verse") return n.label;
  return n.label;
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function matchNodes(graph: Graph, q: string, limit = 10): GNode[] {
  const t = fold(q.trim());
  if (!t) return [];
  const ref = t.replace(/^(bg\.?\s*|भ\.\s*गी\.\s*)/, "");
  if (/^\d+([.:]\d+)?$/.test(ref)) {
    const [c, v] = ref.split(/[.:]/).map(Number);
    if (!v) return graph.nodes.filter((n) => n.id === `chapter:${c}`);
    const exact = graph.nodes.find((n) => n.kind === "verse" && n.chapter === c && verseCovers(n.id, v));
    return exact ? [exact] : [];
  }
  const scored: [GNode, number][] = [];
  for (const n of graph.nodes) {
    if (n.kind === "verse") continue;
    const hay = fold(`${n.label} ${n.kind === "chapter" ? n.sub : ""} ${(n.words ?? []).join(" ")}`);
    const at = hay.indexOf(t);
    if (at >= 0) scored.push([n, at === 0 ? 0 : fold(n.label).includes(t) ? 1 : 2]);
  }
  return scored.sort((a, b) => a[1] - b[1]).slice(0, limit).map((x) => x[0]);
}

function verseCovers(id: string, v: number) {
  const part = id.split(".")[1] ?? "";
  const [a, b] = part.split("-").map(Number);
  return b ? v >= a && v <= b : v === a;
}

export function NodePicker({ graph, onPick, placeholder }: { graph: Graph; onPick: (id: string) => void; placeholder: string }) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const list = useId();
  const { lang } = useT();
  const hits = useMemo(() => matchNodes(graph, q), [graph, q]);
  const pick = (n: GNode) => {
    onPick(n.id);
    setQ("");
  };
  return (
    <div className="node-picker">
      <input
        className="search-input"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, hits.length - 1));
          else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
          else if (e.key === "Enter" && hits[active]) pick(hits[active]);
          else return;
          e.preventDefault();
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        role="combobox"
        aria-expanded={hits.length > 0}
        aria-controls={list}
      />
      {hits.length > 0 && (
        <ul className="picker-list" id={list} role="listbox">
          {hits.map((n, i) => (
            <li key={n.id} role="option" aria-selected={i === active}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(n)} className={i === active ? "on" : ""}>
                <span className="dot" style={{ background: KIND_INFO[n.kind].color }} />
                <span>{nodeTitle(n)}</span>
                <span className="muted picker-kind">{kindTag(n.kind, lang)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
