import type { Metadata } from "next";
import { Suspense } from "react";
import { LineageView } from "@/components/lineage/LineageView";

export const metadata: Metadata = { title: "वंशक्रम" };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">वंशक्रम खुल रहा है…</p>}>
      <LineageView />
    </Suspense>
  );
}
