"use client";
import Link from "next/link";
import { useBookmarks } from "@/lib/bookmarks";
import { useBook } from "@/lib/useData";

export function BookmarksView({ compact = false }: { compact?: boolean }) {
  const { list, toggle } = useBookmarks();
  const { data: book } = useBook();
  const verses = book ? book.chapters.flatMap((c) => c.verses) : [];
  return (
    <div>
      {compact ? <h2>Saved verses</h2> : <h1>Saved verses</h1>}
      <p className="muted">Saved on this device only.</p>
      {list.length === 0 && <p>Nothing saved yet. Use “Save verse” on any verse.</p>}
      <ol className="hits">
        {list.map((id) => {
          const v = verses.find((x) => x.id === id);
          return (
            <li key={id} className="hit">
              <Link href={`/verse/${id}/`} className="hit-ref">Bg. {id}</Link>
              {v && <p className="hit-translation">{v.translation}</p>}
              <button type="button" className="link-button" onClick={() => toggle(id)}>Remove</button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
