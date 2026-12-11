import type { Metadata } from "next";
import { Suspense } from "react";
import { ReflectView } from "@/components/reflect/ReflectView";

export const metadata: Metadata = { title: "Reflect", description: "Your own reflections on Bhagavad-gītā As It Is, kept on this device." };

export default function Page() {
  return (
    <Suspense fallback={<p className="muted">Loading…</p>}>
      <ReflectView />
    </Suspense>
  );
}
