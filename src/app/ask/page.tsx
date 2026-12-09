import type { Metadata } from "next";
import { Suspense } from "react";
import { AskView } from "@/components/ask/AskView";

export const metadata: Metadata = { title: "Ask", description: "Ask a question and find the verses of Bhagavad-gītā As It Is that answer it." };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <AskView />
    </Suspense>
  );
}
