"use client";
// Site header: owner and app marks, the four ways in (Explore, Lineage, Read, Reflect), search (Ctrl K) and Ask.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/paths";
import { CommandPalette } from "./CommandPalette";

const TABS = [
  { href: "/cosmos/", label: "Explore", match: (p: string) => p.startsWith("/cosmos") },
  { href: "/lineage/", label: "Lineage", match: (p: string) => p.startsWith("/lineage") },
  { href: "/", label: "Read", match: (p: string) => p === "/" || /^\/(chapter|verse|front)\//.test(p) },
  { href: "/reflect/", label: "Reflect", match: (p: string) => p.startsWith("/reflect") || p.startsWith("/bookmarks") },
];

export function SiteHeader() {
  const raw = usePathname() ?? "/";
  const path = BASE_PATH && raw.startsWith(BASE_PATH) ? raw.slice(BASE_PATH.length) || "/" : raw;
  const [open, setOpen] = useState(false);
  const [mac, setMac] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Full-height views (Explore) size themselves from the header height.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header className="site-header" ref={ref}>
      <div className="header-brand">
        <span className="owner" title="Product owner: Srila Prabhupada's ISKCON Vadodara">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, image is already sized */}
          <img src={`${BASE_PATH}/iskcon-vadodara.png`} alt="Srila Prabhupada's ISKCON Vadodara" width={396} height={132} />
        </span>
        <Link href="/" className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, image is already sized */}
          <img src={`${BASE_PATH}/gitaverse-mark.png`} alt="" width={132} height={132} className="brand-mark" />
          GītāVerse
        </Link>
        <span className="demo-tag">demo</span>
      </div>

      <nav className="segmented" aria-label="Main">
        {TABS.map((t) => {
          const on = t.match(path);
          return (
            <Link key={t.label} href={t.href} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
              {t.label}
            </Link>
          );
        })}
      </nav>

      <div className="header-actions">
        <button type="button" className="search-trigger" onClick={() => setOpen(true)} aria-label="Search (Ctrl K)">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="search-word">Search</span>
          <kbd>{mac ? "⌘ K" : "Ctrl K"}</kbd>
        </button>
        <Link href="/ask/" className={`ask-button${path.startsWith("/ask") ? " on" : ""}`}>
          Ask
        </Link>
      </div>

      {open && <CommandPalette onClose={() => setOpen(false)} />}
    </header>
  );
}
