"use client";
import { useBookmarks } from "@/lib/bookmarks";

export function BookmarkButton({ id }: { id: string }) {
  const { has, toggle } = useBookmarks();
  const on = has(id);
  return (
    <button type="button" className="bookmark" aria-pressed={on} onClick={() => toggle(id)}>
      {on ? "★ Saved" : "☆ Save verse"}
    </button>
  );
}
