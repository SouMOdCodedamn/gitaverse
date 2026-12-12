"use client";
// Reflect: personal notes on verses and topics, kept on this device, with export and import.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { KIND_INFO, type GNode } from "@/lib/graph";
import { useNotes, type Note } from "@/lib/notes";
import { nodeIndex } from "@/lib/lineage";
import { useGraph } from "@/lib/useData";
import { NodePicker, nodeTitle } from "@/components/lineage/NodePicker";
import { BookmarksView } from "@/components/BookmarksView";
import { verseRef } from "@/lib/i18n";
import { useT } from "@/lib/i18n-client";

export function ReflectView() {
  const params = useSearchParams();
  const { notes, ready, save, remove, importNotes } = useNotes();
  const { t: tr } = useT();
  const { data: graph } = useGraph();
  const byId = useMemo(() => (graph ? nodeIndex(graph) : null), [graph]);
  const [editing, setEditing] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const preset = params.get("link");

  const shown = useMemo(() => {
    const t = filter.trim().toLowerCase();
    if (!t) return notes;
    return notes.filter((n) => n.text.toLowerCase().includes(t) || n.links.some((l) => l.toLowerCase().includes(t) || (byId?.get(l)?.label.toLowerCase().includes(t) ?? false)));
  }, [notes, filter, byId]);

  const exportNotes = () => {
    const blob = new Blob([JSON.stringify({ app: "GitaVerse", kind: "reflections", exported: new Date().toISOString(), notes: notes }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `gitaverse-reflections-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const onImport = async (file: File) => {
    try {
      const n = importNotes(JSON.parse(await file.text()));
      setMessage(n ? tr("added", { n }) : tr("nothingNew"));
    } catch {
      setMessage(tr("badFile"));
    }
  };

  return (
    <div className="reflect">
      <h1>{tr("reflectTitle")}</h1>
      <p className="muted">{tr("reflectIntro")}</p>

      {editing === null && (
        <Composer key={preset ?? "new"} initialText="" initialLinks={preset ? [preset] : []} byId={byId} graph={graph} onSave={(t, l) => save(t, l)} autoFocus={!!preset} />
      )}

      <div className="reflect-tools">
        <input className="search-input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={tr("filterReflections")} aria-label={tr("filterReflections")} />
        <button type="button" className="chip" onClick={exportNotes} disabled={!notes.length}>{tr("export")}</button>
        <button type="button" className="chip" onClick={() => fileInput.current?.click()}>{tr("import")}</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImport(f);
            e.target.value = "";
          }}
        />
      </div>
      {message && <p className="muted" role="status">{message}</p>}

      {ready && notes.length === 0 && <p>{tr("noReflections")}</p>}
      <ol className="notes">
        {shown.map((n) =>
          editing === n.id ? (
            <li key={n.id} className="note">
              <Composer
                initialText={n.text}
                initialLinks={n.links}
                byId={byId}
                graph={graph}
                onSave={(t, l) => {
                  save(t, l, n.id);
                  setEditing(null);
                }}
                onCancel={() => setEditing(null)}
                autoFocus
              />
            </li>
          ) : (
            <NoteCard key={n.id} note={n} byId={byId} onEdit={() => setEditing(n.id)} onDelete={() => remove(n.id)} />
          ),
        )}
      </ol>

      <section className="reflect-saved">
        <BookmarksView compact />
      </section>
    </div>
  );
}

function Composer({
  initialText,
  initialLinks,
  byId,
  graph,
  onSave,
  onCancel,
  autoFocus,
}: {
  initialText: string;
  initialLinks: string[];
  byId: Map<string, GNode> | null;
  graph: ReturnType<typeof useGraph>["data"];
  onSave: (text: string, links: string[]) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}) {
  const { t: tr } = useT();
  const [text, setText] = useState(initialText);
  const [links, setLinks] = useState(initialLinks);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (autoFocus) area.current?.focus();
  }, [autoFocus]);
  const submit = () => {
    if (!text.trim()) return;
    onSave(text.trim(), links);
    if (!onCancel) {
      setText("");
      setLinks([]);
    }
  };
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {links.length > 0 && (
        <div className="chip-row">
          {links.map((l) => (
            <span key={l} className="chip chip-static">
              <LinkLabel id={l} byId={byId} />
              <button type="button" className="chip-x" aria-label={`${tr("remove")} ${l}`} onClick={() => setLinks(links.filter((x) => x !== l))}>×</button>
            </span>
          ))}
        </div>
      )}
      <textarea
        ref={area}
        rows={4}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={tr("reflectPlaceholder")}
        aria-label={tr("yourReflection")}
      />
      <div className="composer-row">
        {graph && <NodePicker graph={graph} onPick={(id) => !links.includes(id) && setLinks([...links, id])} placeholder={tr("linkOptional")} />}
        <div className="composer-actions">
          {onCancel && <button type="button" className="link-button" onClick={onCancel}>{tr("cancel")}</button>}
          <button type="submit" className="primary" disabled={!text.trim()}>{onCancel ? tr("saveChanges") : tr("saveReflection")}</button>
        </div>
      </div>
    </form>
  );
}

function LinkLabel({ id, byId }: { id: string; byId: Map<string, GNode> | null }) {
  const n = byId?.get(id);
  const { lang } = useT();
  return (
    <>
      <span className="dot" style={{ background: n ? KIND_INFO[n.kind].color : "#999" }} />
      {n ? nodeTitle(n) : /^\d/.test(id) ? verseRef(id, lang) : id}
    </>
  );
}

function NoteCard({ note, byId, onEdit, onDelete }: { note: Note; byId: Map<string, GNode> | null; onEdit: () => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const { t: tr, href: loc } = useT();
  return (
    <li className="note">
      <p className="note-text">{note.text}</p>
      {note.links.length > 0 && (
        <div className="chip-row">
          {note.links.map((l) => {
            const n = byId?.get(l);
            const href = n?.kind === "verse" || (!n && /^\d/.test(l)) ? loc(`/verse/${l}/`) : `${loc("/lineage/")}?node=${encodeURIComponent(l)}`;
            return (
              <Link key={l} href={href} className="chip">
                <LinkLabel id={l} byId={byId} />
              </Link>
            );
          })}
        </div>
      )}
      <div className="note-meta">
        <span className="muted">{new Date(note.updated).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</span>
        {confirm ? (
          <>
            <span>{tr("deleteConfirm")}</span>
            <button type="button" className="link-button" onClick={onDelete}>{tr("yesDelete")}</button>
            <button type="button" className="link-button" onClick={() => setConfirm(false)}>{tr("keep")}</button>
          </>
        ) : (
          <>
            <button type="button" className="link-button" onClick={onEdit}>{tr("edit")}</button>
            <button type="button" className="link-button" onClick={() => setConfirm(true)}>{tr("delete")}</button>
          </>
        )}
      </div>
    </li>
  );
}
