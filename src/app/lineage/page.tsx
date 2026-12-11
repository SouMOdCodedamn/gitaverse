import type { Metadata } from "next";
import { Suspense } from "react";
import { LineageView } from "@/components/lineage/LineageView";

export const metadata: Metadata = { title: "Lineage", description: "For any verse or topic of Bhagavad-gītā As It Is: what leads to it and what follows from it." };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">Opening the lineage…</p>}>
      <LineageView />
    </Suspense>
  );
}
