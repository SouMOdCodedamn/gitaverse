"use client";
// Your own reflections linked to this verse, if any.
import Link from "next/link";
import { useNotes } from "@/lib/notes";

export function VerseNotes({ id }: { id: string }) {
  const { notes } = useNotes();
  const mine = notes.filter((n) => n.links.includes(id));
  if (!mine.length) return null;
  return (
    <section className="verse-notes">
      <h2 className="label">Your reflections</h2>
      {mine.map((n) => (
        <p key={n.id} className="note-text">{n.text}</p>
      ))}
      <Link href="/reflect/">All reflections</Link>
    </section>
  );
}
