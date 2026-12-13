"use client";
// Site header: owner and app marks, the four ways in (Explore, Lineage, Read, Reflect), search (Ctrl K) and Ask.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BASE_PATH } from "@/lib/paths";
import { localize, stripLang } from "@/lib/i18n";
import { useT } from "@/lib/i18n-client";
import { CommandPalette } from "./CommandPalette";

const TABS = [
  { href: "/cosmos/", label: "navExplore" as const, match: (p: string) => p.startsWith("/cosmos") },
  { href: "/lineage/", label: "navLineage" as const, match: (p: string) => p.startsWith("/lineage") },
  { href: "/", label: "navRead" as const, match: (p: string) => p === "/" || /^\/(chapter|verse|front)\//.test(p) },
  { href: "/reflect/", label: "navReflect" as const, match: (p: string) => p.startsWith("/reflect") || p.startsWith("/bookmarks") },
];

export function SiteHeader() {
  const raw = usePathname() ?? "/";
  const full = BASE_PATH && raw.startsWith(BASE_PATH) ? raw.slice(BASE_PATH.length) || "/" : raw;
  const path = stripLang(full);
  const { lang, t, href } = useT();
  const router = useRouter();
  const switchHref = localize(full, lang === "en" ? "hi" : "en");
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
        <span className="owner" title={t("ownerTitle")}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, image is already sized */}
          <img src={`${BASE_PATH}/iskcon-vadodara.png`} alt={t("ownerAlt")} width={396} height={132} />
        </span>
        <Link href={href("/")} className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, image is already sized */}
          <img src={`${BASE_PATH}/gitaverse-mark.png`} alt="" width={132} height={132} className="brand-mark" />
          {t("brand")}
        </Link>
        <span className="demo-tag">{t("demo")}</span>
      </div>

      <nav className="segmented" aria-label="Main">
        {TABS.map((tab) => {
          const on = tab.match(path);
          return (
            <Link key={tab.label} href={href(tab.href)} className={on ? "on" : undefined} aria-current={on ? "page" : undefined}>
              {t(tab.label)}
            </Link>
          );
        })}
      </nav>

      <div className="header-actions">
        <button type="button" className="search-trigger" onClick={() => setOpen(true)} aria-label={`${t("search")} (Ctrl K)`}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span className="search-word">{t("search")}</span>
          <kbd>{mac ? "⌘ K" : "Ctrl K"}</kbd>
        </button>
        <Link href={href("/ask/")} className={`ask-button${path.startsWith("/ask") ? " on" : ""}`}>
          {t("ask")}
        </Link>
        <Link
          href={switchHref}
          onClick={(e) => {
            // keep the verse, topic or question that is open (?node=, ?focus=, ?q=)
            e.preventDefault();
            // Explore switches in place (the 3D scene stays as it is); other pages load their twin.
            if (path.startsWith("/cosmos")) window.history.replaceState(null, "", BASE_PATH + switchHref + window.location.search);
            else router.push(switchHref + window.location.search + window.location.hash);
          }}
          className="lang-switch"
          lang={lang === "en" ? "hi" : "en"}
          aria-label={t("switchLabel")}
          title={t("switchLabel")}
        >
          <span className="lang-long">{t("switchTo")}</span>
          <span className="lang-short" aria-hidden="true">{lang === "en" ? "हि" : "EN"}</span>
        </Link>
      </div>

      {open && <CommandPalette onClose={() => setOpen(false)} />}
    </header>
  );
}
