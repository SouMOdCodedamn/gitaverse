"use client";
// Footer offering, in the page's language. Also keeps <html lang> in step with the page.
import { useEffect } from "react";
import { useT } from "@/lib/i18n-client";

export function SiteFooter() {
  const { lang, t } = useT();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return (
    <footer className="site-footer" lang={lang}>
      <p className="offering">
        <span className="offering-mark" aria-hidden="true">❀</span>
        {t("footerOffering")}
      </p>
      <p>
        {t("footerSourceA")} <i>{t("footerBook")}</i> {t("footerSourceB")}{" "}
        <a href={lang === "hi" ? "https://vedabase.cc/hi/bg/" : "https://vedabase.cc/bg/"} rel="noopener">
          vedabase.cc
        </a>{" "}
        {t("footerSourceC")}
      </p>
    </footer>
  );
}
