import type { Metadata } from "next";
import { Suspense } from "react";
import { AskView } from "@/components/ask/AskView";

export const metadata: Metadata = { title: "गीता से पूछें" };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">लोड हो रहा है…</p>}>
      <AskView />
    </Suspense>
  );
}
