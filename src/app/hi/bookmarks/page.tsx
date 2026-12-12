import type { Metadata } from "next";
import { Suspense } from "react";
import { BookmarksView } from "@/components/BookmarksView";

export const metadata: Metadata = { title: "सहेजे गए श्लोक" };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">लोड हो रहा है…</p>}>
      <BookmarksView />
    </Suspense>
  );
}
