"use client";
import Link from "next/link";
import { useBookmarks } from "@/lib/bookmarks";
import { useBook } from "@/lib/useData";
import { verseRef } from "@/lib/i18n";
import { useT } from "@/lib/i18n-client";

export function BookmarksView({ compact = false }: { compact?: boolean }) {
  const { list, toggle } = useBookmarks();
  const { data: book } = useBook();
  const { lang, t, href } = useT();
  const verses = book ? book.chapters.flatMap((c) => c.verses) : [];
  return (
    <div>
      {compact ? <h2>{t("savedVerses")}</h2> : <h1>{t("savedVerses")}</h1>}
      <p className="muted">{t("savedOnDevice")}</p>
      {list.length === 0 && <p>{t("nothingSaved")}</p>}
      <ol className="hits">
        {list.map((id) => {
          const v = verses.find((x) => x.id === id);
          return (
            <li key={id} className="hit">
              <Link href={href(`/verse/${id}/`)} className="hit-ref">{verseRef(id, lang)}</Link>
              {v && <p className="hit-translation">{v.translation}</p>}
              <button type="button" className="link-button" onClick={() => toggle(id)}>{t("remove")}</button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
