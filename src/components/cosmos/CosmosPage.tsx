"use client";
import { useSearchParams } from "next/navigation";
import { Cosmos } from "./Cosmos";

export function CosmosPage() {
  const focus = useSearchParams().get("focus");
  return <Cosmos initialFocus={focus} />;
}
