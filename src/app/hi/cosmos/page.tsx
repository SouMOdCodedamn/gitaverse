import type { Metadata } from "next";
import { Suspense } from "react";
import { CosmosPage } from "@/components/cosmos/CosmosPage";

export const metadata: Metadata = { title: "ब्रह्माण्ड" };

export default function Page() {
  return (
    <Suspense fallback={<p className="cosmos-loading">ब्रह्माण्ड खुल रहा है…</p>}>
      <CosmosPage />
    </Suspense>
  );
}
