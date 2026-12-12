import type { Metadata } from "next";
import { Suspense } from "react";
import { ReflectView } from "@/components/reflect/ReflectView";

export const metadata: Metadata = { title: "चिन्तन" };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">लोड हो रहा है…</p>}>
      <ReflectView />
    </Suspense>
  );
}
