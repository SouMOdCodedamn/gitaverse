import type { Metadata } from "next";
import { BookmarksView } from "@/components/BookmarksView";

export const metadata: Metadata = { title: "Saved verses" };

export default function Page() {
  return <BookmarksView />;
}
