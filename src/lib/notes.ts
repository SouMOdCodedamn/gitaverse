"use client";
// Personal reflections, kept on this device only (no accounts yet).
import { useEffect, useState } from "react";

export type Note = { id: string; text: string; links: string[]; created: number; updated: number };

const KEY = "gitaverse.notes";
const EVENT = "gitaverse-notes";

export function readNotes(): Note[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(isNote) : [];
  } catch {
    return [];
  }
}

function isNote(x: unknown): x is Note {
  const n = x as Note;
  return !!n && typeof n.id === "string" && typeof n.text === "string" && Array.isArray(n.links) && typeof n.created === "number";
}

function write(list: Note[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => {
      setNotes(readNotes().sort((a, b) => b.updated - a.updated));
      setReady(true);
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    notes,
    ready,
    save(text: string, links: string[], id?: string) {
      const list = readNotes();
      const now = Date.now();
      const found = id ? list.find((n) => n.id === id) : undefined;
      if (found) Object.assign(found, { text, links, updated: now });
      else list.push({ id: newId(), text, links, created: now, updated: now });
      write(list);
    },
    remove(id: string) {
      write(readNotes().filter((n) => n.id !== id));
    },
    /** Adds notes from an exported file. A note that is already here (same id) keeps the newer copy. */
    importNotes(incoming: unknown): number {
      const items = (Array.isArray(incoming) ? incoming : (incoming as { notes?: unknown[] })?.notes ?? []).filter(isNote);
      const list = readNotes();
      let added = 0;
      for (const n of items) {
        const i = list.findIndex((x) => x.id === n.id);
        const clean: Note = { id: n.id, text: n.text, links: n.links.filter((l) => typeof l === "string"), created: n.created, updated: n.updated ?? n.created };
        if (i < 0) {
          list.push(clean);
          added++;
        } else if (clean.updated > list[i].updated) {
          list[i] = clean;
          added++;
        }
      }
      write(list);
      return added;
    },
  };
}
