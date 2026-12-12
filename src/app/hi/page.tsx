import type { Metadata } from "next";
import { HomeView } from "@/views/BookViews";

export const metadata: Metadata = { title: { absolute: "गीतावर्स · भगवद्गीता यथारूप" } };

export default function Page() {
  return <HomeView lang="hi" />;
}
