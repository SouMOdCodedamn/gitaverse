import type { Metadata } from "next";
import { Suspense } from "react";
import { CosmosPage } from "@/components/cosmos/CosmosPage";

export const metadata: Metadata = { title: "Cosmos", description: "The whole Bhagavad-gītā As It Is as one connected cosmos." };

export default function Page() {
  return (
    <Suspense fallback={<p className="cosmos-loading">Opening the cosmos…</p>}>
      <CosmosPage />
    </Suspense>
  );
}
