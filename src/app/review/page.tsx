import type { Metadata } from "next";
import { ReviewView } from "@/components/review/ReviewView";

export const metadata: Metadata = { title: "Review links", description: "Every link of the GītāVerse graph with its evidence, for devotee review." };

export default function Page() {
  return <ReviewView />;
}
