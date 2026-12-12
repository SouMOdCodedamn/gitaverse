"use client";
import { useBookmarks } from "@/lib/bookmarks";
import { useT } from "@/lib/i18n-client";

export function BookmarkButton({ id }: { id: string }) {
  const { has, toggle } = useBookmarks();
  const { t } = useT();
  const on = has(id);
  return (
    <button type="button" className="bookmark" aria-pressed={on} onClick={() => toggle(id)}>
      {on ? `★ ${t("savedVerse")}` : `☆ ${t("saveVerse")}`}
    </button>
  );
}
