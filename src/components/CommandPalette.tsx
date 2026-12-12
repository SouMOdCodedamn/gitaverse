"use client";
// Ctrl K: jump to any verse, teaching or life situation, or send the words to Search or Ask.
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createEngine } from "@/lib/ask";
import { KIND_INFO, kindTag } from "@/lib/graph";
import { verseRef } from "@/lib/i18n";
import { useT } from "@/lib/i18n-client";
import { useBook, useGraph } from "@/lib/useData";
import { matchNodes, nodeTitle } from "./lineage/NodePicker";

type Item = { key: string; title: string; hint: string; color?: string; href: string };

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { lang, t: tr, href } = useT();
  const { data: book } = useBook();
  const { data: graph } = useGraph();
  const engine = useMemo(() => (book && graph ? createEngine(book, graph, lang) : null), [book, graph, lang]);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const items = useMemo<Item[]>(() => {
    const t = q.trim();
    if (!t) {
      return [
        { key: "x", title: tr("paletteExplore"), hint: tr("paletteGoTo"), href: href("/cosmos/") },
        { key: "l", title: tr("paletteLineage"), hint: tr("paletteGoTo"), href: href("/lineage/") + "?node=2.47" },
        { key: "r", title: tr("paletteRead"), hint: tr("paletteGoTo"), href: href("/") },
        { key: "f", title: tr("paletteReflect"), hint: tr("paletteGoTo"), href: href("/reflect/") },
        { key: "a", title: tr("paletteAsk"), hint: tr("paletteGoTo"), href: href("/ask/") },
      ];
    }
    const out: Item[] = [];
    if (graph) {
      for (const n of matchNodes(graph, t, 6)) {
        out.push({
          key: n.id,
          title: nodeTitle(n) + (n.kind === "verse" && n.sub ? `  ${n.sub.slice(0, 80)}…` : ""),
          hint: kindTag(n.kind, lang),
          color: KIND_INFO[n.kind].color,
          href: n.kind === "verse" ? href(`/verse/${n.id}/`) : `${href("/lineage/")}?node=${encodeURIComponent(n.id)}`,
        });
      }
    }
    if (engine && t.length > 1) {
      for (const h of engine.search(t, 6)) {
        if (out.some((o) => o.key === h.verse.id)) continue;
        out.push({ key: h.verse.id, title: `${verseRef(h.verse.id, lang)}  ${h.verse.translation.slice(0, 90)}${h.verse.translation.length > 90 ? "…" : ""}`, hint: tr("verse"), color: KIND_INFO.verse.color, href: href(`/verse/${h.verse.id}/`) });
      }
    }
    out.push({ key: "search", title: tr("paletteSearchAll", { q: t }), hint: tr("search"), href: `${href("/search/")}?q=${encodeURIComponent(t)}` });
    out.push({ key: "ask", title: tr("paletteAskQ", { q: t }), hint: tr("ask"), href: `${href("/ask/")}?q=${encodeURIComponent(t)}` });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tr and href follow lang
  }, [q, graph, engine, lang]);

  const go = (it: Item) => {
    onClose();
    router.push(it.href);
  };

  return (
    <div className="palette-backdrop" onMouseDown={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={tr("search")} onMouseDown={(e) => e.stopPropagation()}>
        <input
          ref={input}
          className="palette-input"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
            else if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, items.length - 1));
            else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
            else if (e.key === "Enter" && items[active]) go(items[active]);
            else return;
            e.preventDefault();
          }}
          placeholder={tr("palettePlaceholder")}
          aria-label={tr("search")}
        />
        {q.trim() && !engine && <p className="muted palette-note">{tr("paletteLoading")}</p>}
        <ul className="palette-list" role="listbox">
          {items.map((it, i) => (
            <li key={it.key} role="option" aria-selected={i === active}>
              <button type="button" className={i === active ? "on" : ""} onMouseEnter={() => setActive(i)} onClick={() => go(it)}>
                {it.color && <span className="dot" style={{ background: it.color }} />}
                <span className="palette-title">{it.title}</span>
                <span className="muted palette-hint">{it.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted palette-note">{tr("paletteKeys")}</p>
      </div>
    </div>
  );
}
