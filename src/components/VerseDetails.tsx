"use client";
// Word-for-word and purport are loaded only when the reader asks for them,
// so the first view of a verse stays light: verse + translation.
import { useEffect, useRef, useState } from "react";
import { Markdown } from "./Markdown";
import { dataUrl } from "@/lib/paths";
import { useT } from "@/lib/i18n-client";

type Details = { id: string; synonyms: string | null; purport: string | null; url: string };

export function VerseDetails({ id, hasPurport }: { id: string; hasPurport: boolean }) {
  const [details, setDetails] = useState<Details | null>(null);
  const [open, setOpen] = useState<{ synonyms: boolean; purport: boolean }>({ synonyms: false, purport: false });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { lang, t } = useT();

  async function toggle(part: "synonyms" | "purport") {
    if (!details && !loading) {
      setLoading(true);
      try {
        const res = await fetch(dataUrl(lang === "en" ? `bg/verse/${id}.json` : `bg/${lang}/verse/${id}.json`));
        if (!res.ok) throw new Error(String(res.status));
        setDetails(await res.json());
      } catch {
        setError(t("loadError"));
        setLoading(false);
        return;
      }
      setLoading(false);
    }
    setOpen((o) => ({ ...o, [part]: !o[part] }));
  }

  // Links like /verse/2.47/#purport (from purport search) open the purport straight away.
  const purportRef = useRef<HTMLElement>(null);
  const fromHash = useRef(false);
  useEffect(() => {
    if (hasPurport && window.location.hash === "#purport") {
      fromHash.current = true;
      toggle("purport");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on first load
  }, []);
  useEffect(() => {
    if (open.purport && fromHash.current) {
      fromHash.current = false;
      purportRef.current?.scrollIntoView({ block: "start" });
    }
  }, [open.purport]);

  return (
    <div className="details">
      <div className="details-buttons">
        <button type="button" onClick={() => toggle("synonyms")} aria-expanded={open.synonyms}>
          {open.synonyms ? t("hideWords") : t("showWords")}
        </button>
        {hasPurport && (
          <button type="button" onClick={() => toggle("purport")} aria-expanded={open.purport}>
            {open.purport ? t("hidePurport") : t("showPurport")}
          </button>
        )}
      </div>
      {loading && <p className="muted">{t("loading")}</p>}
      {error && <p className="error">{error}</p>}
      {details && open.synonyms && (
        <section className="synonyms">
          <h2>{t("wordForWord")}</h2>
          <Markdown text={details.synonyms} />
        </section>
      )}
      {details && open.purport && (
        <section className="purport" id="purport" ref={purportRef}>
          <h2>{t("purport")}</h2>
          <Markdown text={details.purport} />
        </section>
      )}
    </div>
  );
}
