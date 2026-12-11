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

export function ReflectView() {
  const params = useSearchParams();
  const { notes, ready, save, remove, importNotes } = useNotes();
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
      setMessage(n ? `Added ${n} reflection${n === 1 ? "" : "s"}.` : "Nothing new in that file.");
    } catch {
      setMessage("That file could not be read. Choose a file exported from Reflect.");
    }
  };

  return (
    <div className="reflect">
      <h1>Reflect</h1>
      <p className="muted">Write down what a verse or teaching means to you. Your reflections stay on this device; export them to keep a copy or move them to another device.</p>

      {editing === null && (
        <Composer key={preset ?? "new"} initialText="" initialLinks={preset ? [preset] : []} byId={byId} graph={graph} onSave={(t, l) => save(t, l)} autoFocus={!!preset} />
      )}

      <div className="reflect-tools">
        <input className="search-input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter your reflections" aria-label="Filter your reflections" />
        <button type="button" className="chip" onClick={exportNotes} disabled={!notes.length}>Export</button>
        <button type="button" className="chip" onClick={() => fileInput.current?.click()}>Import</button>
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

      {ready && notes.length === 0 && <p>No reflections yet. Write your first one above, or use “Reflect” on any verse.</p>}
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
              <button type="button" className="chip-x" aria-label={`Remove ${l}`} onClick={() => setLinks(links.filter((x) => x !== l))}>×</button>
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
        placeholder="What does this verse or teaching say to you today?"
        aria-label="Your reflection"
      />
      <div className="composer-row">
        {graph && <NodePicker graph={graph} onPick={(id) => !links.includes(id) && setLinks([...links, id])} placeholder="Link a verse or topic (optional)" />}
        <div className="composer-actions">
          {onCancel && <button type="button" className="link-button" onClick={onCancel}>Cancel</button>}
          <button type="submit" className="primary" disabled={!text.trim()}>{onCancel ? "Save changes" : "Save reflection"}</button>
        </div>
      </div>
    </form>
  );
}

function LinkLabel({ id, byId }: { id: string; byId: Map<string, GNode> | null }) {
  const n = byId?.get(id);
  return (
    <>
      <span className="dot" style={{ background: n ? KIND_INFO[n.kind].color : "#999" }} />
      {n ? nodeTitle(n) : /^\d/.test(id) ? `Bg. ${id}` : id}
    </>
  );
}

function NoteCard({ note, byId, onEdit, onDelete }: { note: Note; byId: Map<string, GNode> | null; onEdit: () => void; onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <li className="note">
      <p className="note-text">{note.text}</p>
      {note.links.length > 0 && (
        <div className="chip-row">
          {note.links.map((l) => {
            const n = byId?.get(l);
            const href = n?.kind === "verse" || (!n && /^\d/.test(l)) ? `/verse/${l}/` : `/lineage/?node=${encodeURIComponent(l)}`;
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
            <span>Delete this reflection?</span>
            <button type="button" className="link-button" onClick={onDelete}>Yes, delete</button>
            <button type="button" className="link-button" onClick={() => setConfirm(false)}>Keep</button>
          </>
        ) : (
          <>
            <button type="button" className="link-button" onClick={onEdit}>Edit</button>
            <button type="button" className="link-button" onClick={() => setConfirm(true)}>Delete</button>
          </>
        )}
      </div>
    </li>
  );
}
