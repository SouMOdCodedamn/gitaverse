// The reading pages (home, chapter, verse, front matter), shared by the English routes
// and the Hindi routes under /hi/. Each edition is shown exactly as vedabase.cc gives it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allVerseIds, coveringEntries, dataDir, findVerse, getBook, getChapter, verseLabel } from "@/lib/content";
import { localize, t, type Lang } from "@/lib/i18n";
import { VerseDetails } from "@/components/VerseDetails";
import { BookmarkButton } from "@/components/BookmarkButton";
import { VerseNotes } from "@/components/reflect/VerseNotes";
import { Markdown } from "@/components/Markdown";

const other = (lang: Lang): Lang => (lang === "en" ? "hi" : "en");

export function HomeView({ lang }: { lang: Lang }) {
  const book = getBook(lang);
  const h = (p: string) => localize(p, lang);
  return (
    <div lang={lang}>
      <section className="hero">
        <h1>{book.title}</h1>
        <p className="muted">
          {book.stats.chapters} {t(lang, "statsChapters")} · {book.stats.verses} {t(lang, "statsVerses")} · {book.source.edition}
        </p>
        <div className="hero-actions">
          <Link href={h("/cosmos/")} className="primary-link">{t(lang, "heroExplore")}</Link>
          <Link href={h("/lineage/")} className="secondary-link">{t(lang, "heroLineage")}</Link>
          <Link href={h("/ask/")} className="secondary-link">{t(lang, "heroAsk")}</Link>
        </div>
      </section>

      <section>
        <h2 className="section-title">{t(lang, "frontMatter")}</h2>
        <ul className="front-list">
          {book.frontMatter.map((f) => (
            <li key={f.id}>
              <Link href={h(`/front/${f.id}/`)}>{f.title}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="section-title">{t(lang, "chapters")}</h2>
        <ol className="chapter-list">
          {book.chapters.map((c) => (
            <li key={c.n}>
              <Link href={h(`/chapter/${c.n}/`)}>
                <span className="chapter-n">{c.n}</span>
                <span className="chapter-title">{c.title}</span>
                <span className="chapter-count">{t(lang, "versesCount", { n: c.verseCount })}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

// ── chapter ───────────────────────────────────────────────────────────────────
export const chapterParams = () => getBook("en").chapters.map((c) => ({ n: String(c.n) }));

export async function chapterMeta(params: Promise<{ n: string }>, lang: Lang) {
  const { n } = await params;
  const c = getChapter(Number(n), lang);
  return { title: c ? t(lang, "chapterTitle", { n: c.n, title: c.title }) : t(lang, "chapterN", { n }) };
}

export async function ChapterView({ params, lang }: { params: Promise<{ n: string }>; lang: Lang }) {
  const { n } = await params;
  const chapter = getChapter(Number(n), lang);
  if (!chapter) notFound();
  const total = getBook(lang).chapters.length;
  const h = (p: string) => localize(p, lang);

  return (
    <div lang={lang}>
      <nav className="crumbs">
        <Link href={h("/")}>{t(lang, "allChapters")}</Link>
      </nav>
      <h1>{t(lang, "chapterTitle", { n: chapter.n, title: chapter.title })}</h1>
      <p className="muted">{t(lang, "versesCount", { n: chapter.verseCount })}</p>

      <ol className="verse-list">
        {chapter.verses.map((v) => (
          <li key={v.id}>
            <Link href={h(`/verse/${v.id}/`)}>
              <span className="verse-id">{v.id}</span>
              <span className="verse-translation">{v.translation}</span>
            </Link>
          </li>
        ))}
      </ol>

      <nav className="pager">
        {chapter.n > 1 ? <Link href={h(`/chapter/${chapter.n - 1}/`)}>← {t(lang, "chapterN", { n: chapter.n - 1 })}</Link> : <span />}
        {chapter.n < total ? <Link href={h(`/chapter/${chapter.n + 1}/`)}>{t(lang, "chapterN", { n: chapter.n + 1 })} →</Link> : <span />}
      </nav>
    </div>
  );
}

// ── verse ─────────────────────────────────────────────────────────────────────
// Both editions get a page for every id either of them uses, so switching language is just a prefix change.
export const verseParams = () => allVerseIds().map((id) => ({ id }));

export async function verseMeta(params: Promise<{ id: string }>, lang: Lang) {
  const { id } = await params;
  const found = findVerse(decodeURIComponent(id), lang);
  return { title: verseLabel(decodeURIComponent(id), lang), description: found?.verse.translation };
}

export async function VerseView({ params, lang }: { params: Promise<{ id: string }>; lang: Lang }) {
  const { id: raw } = await params;
  const id = decodeURIComponent(raw);
  const h = (p: string) => localize(p, lang);
  const found = findVerse(id, lang);
  if (!found) {
    // This id is only used by the other edition: point to the entries of this edition that hold it.
    const holders = coveringEntries(id, lang);
    if (!holders.length || !findVerse(id, other(lang))) notFound();
    return (
      <article className="verse" lang={lang}>
        <nav className="crumbs">
          <Link href={h("/")}>{t(lang, "allChapters")}</Link>
        </nav>
        <h1>{verseLabel(id, lang)}</h1>
        <p>{t(lang, "joinedAs")}</p>
        <ul className="joined-list">
          {holders.map((v) => (
            <li key={v.id}>
              <Link href={h(`/verse/${v.id}/`)}>{verseLabel(v.id, lang)}</Link>
            </li>
          ))}
        </ul>
      </article>
    );
  }
  const { verse, prev, next } = found;
  const chapter = getChapter(Number(verse.id.split(".")[0]), lang)!;
  // Saved verses, notes, lineage and Explore are keyed by the English ids.
  const enId = lang === "en" ? verse.id : (verse.en?.[0] ?? verse.id);

  return (
    <article className="verse" lang={lang}>
      <nav className="crumbs">
        <Link href={h("/")}>{t(lang, "allChapters")}</Link> / <Link href={h(`/chapter/${chapter.n}/`)}>{t(lang, "chapterN", { n: chapter.n })}</Link>
      </nav>
      <h1>{verseLabel(verse.id, lang)}</h1>

      {verse.devanagari && <p className="devanagari" lang="sa">{verse.devanagari}</p>}
      {verse.transliteration && <p className="transliteration">{verse.transliteration}</p>}

      <h2 className="label">{t(lang, "translation")}</h2>
      <p className="translation">{verse.translation}</p>

      <VerseDetails id={verse.id} hasPurport={verse.hasPurport} />

      <div className="verse-tools">
        <BookmarkButton id={enId} />
        <Link href={h(`/lineage/?node=${enId}`)}>{t(lang, "traceLineage")}</Link>
        <Link href={h(`/cosmos/?focus=${enId}`)}>{t(lang, "seeExplore")}</Link>
        <Link href={h(`/reflect/?link=${enId}`)}>{t(lang, "reflectVerse")}</Link>
      </div>

      <VerseNotes id={enId} />

      <p className="source">
        <a href={verse.url} rel="noopener">{t(lang, "readOnVedabase", { ref: verseLabel(verse.id, lang) })}</a>
      </p>
      <p className="attribution">
        {t(lang, "attributionA")} <i>{t(lang, "footerBook")}</i>, {t(lang, "attributionB")}{" "}
        <a href={verse.url} rel="noopener">Vedabase.cc</a> ({verse.cid}).
      </p>

      <nav className="pager">
        {prev ? <Link href={h(`/verse/${prev.id}/`)}>← {verseLabel(prev.id, lang)}</Link> : <span />}
        {next ? <Link href={h(`/verse/${next.id}/`)}>{verseLabel(next.id, lang)} →</Link> : <span />}
      </nav>
    </article>
  );
}

// ── front matter ──────────────────────────────────────────────────────────────
type Front = { id: string; title: string; text: string; url: string };
const readFront = (id: string, lang: Lang): Front | null => {
  try {
    return JSON.parse(readFileSync(join(dataDir(lang), "front", `${id}.json`), "utf8"));
  } catch {
    return null;
  }
};

export const frontParams = () =>
  [...new Set([...getBook("en").frontMatter, ...getBook("hi").frontMatter].map((f) => f.id))].map((id) => ({ id }));

export async function frontMeta(params: Promise<{ id: string }>, lang: Lang) {
  const { id } = await params;
  return { title: readFront(id, lang)?.title ?? getBook(lang).title };
}

export async function FrontView({ params, lang }: { params: Promise<{ id: string }>; lang: Lang }) {
  const { id } = await params;
  const h = (p: string) => localize(p, lang);
  const f = readFront(id, lang);
  if (!f) {
    if (!readFront(id, other(lang))) notFound();
    return (
      <article className="front" lang={lang}>
        <nav className="crumbs">
          <Link href={h("/")}>{t(lang, "allChapters")}</Link>
        </nav>
        <p>{t(lang, "frontNotInEdition")}</p>
      </article>
    );
  }
  return (
    <article className="front" lang={lang}>
      <nav className="crumbs">
        <Link href={h("/")}>{t(lang, "allChapters")}</Link>
      </nav>
      <h1>{f.title}</h1>
      <div className="purport">
        <Markdown text={f.text} />
      </div>
      <p className="source">
        <a href={f.url} rel="noopener">{t(lang, "readFrontOnVedabase", { title: f.title })}</a>
      </p>
    </article>
  );
}
