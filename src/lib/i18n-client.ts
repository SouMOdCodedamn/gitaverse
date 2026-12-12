"use client";
// Hooks for the interface language, read from the page's path (/hi/… is Hindi).
import { usePathname } from "next/navigation";
import { localize, t, type Lang, type TKey } from "./i18n";

export function useLang(): Lang {
  const p = usePathname() ?? "/";
  return /^\/hi(\/|$)/.test(p) ? "hi" : "en";
}

/** A translator bound to the page's language, for client components. */
export function useT() {
  const lang = useLang();
  return { lang, t: (key: TKey, vars?: Record<string, string | number>) => t(lang, key, vars), href: (p: string) => localize(p, lang) };
}
