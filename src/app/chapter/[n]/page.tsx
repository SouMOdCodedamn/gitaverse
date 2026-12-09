import Link from "next/link";
import { notFound } from "next/navigation";
import { getBook, getChapter } from "@/lib/content";

export function generateStaticParams() {
  return getBook().chapters.map((c) => ({ n: String(c.n) }));
}

export async function generateMetadata({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const c = getChapter(Number(n));
  return { title: c ? `Chapter ${c.n}: ${c.title}` : "Chapter" };
}

export default async function ChapterPage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  const chapter = getChapter(Number(n));
  if (!chapter) notFound();
  const total = getBook().chapters.length;

  return (
    <>
      <nav className="crumbs">
        <Link href="/">All chapters</Link>
      </nav>
      <h1>
        Chapter {chapter.n}: {chapter.title}
      </h1>
      <p className="muted">{chapter.verseCount} verses</p>

      <ol className="verse-list">
        {chapter.verses.map((v) => (
          <li key={v.id}>
            <Link href={`/verse/${v.id}/`}>
              <span className="verse-id">{v.id}</span>
              <span className="verse-translation">{v.translation}</span>
            </Link>
          </li>
        ))}
      </ol>

      <nav className="pager">
        {chapter.n > 1 ? <Link href={`/chapter/${chapter.n - 1}/`}>← Chapter {chapter.n - 1}</Link> : <span />}
        {chapter.n < total ? <Link href={`/chapter/${chapter.n + 1}/`}>Chapter {chapter.n + 1} →</Link> : <span />}
      </nav>
    </>
  );
}
