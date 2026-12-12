import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchView } from "@/components/SearchView";

export const metadata: Metadata = { title: "खोजें" };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">लोड हो रहा है…</p>}>
      <SearchView />
    </Suspense>
  );
}
