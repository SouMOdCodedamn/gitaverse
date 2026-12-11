import Link from "next/link";
import { notFound } from "next/navigation";
import { allVerses, findVerse, getChapter, verseLabel } from "@/lib/content";
import { VerseDetails } from "@/components/VerseDetails";
import { BookmarkButton } from "@/components/BookmarkButton";
import { VerseNotes } from "@/components/reflect/VerseNotes";

export function generateStaticParams() {
  return allVerses().map((v) => ({ id: v.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = findVerse(decodeURIComponent(id));
  return { title: found ? verseLabel(found.verse.id) : "Verse", description: found?.verse.translation };
}

export default async function VersePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const found = findVerse(decodeURIComponent(id));
  if (!found) notFound();
  const { verse, prev, next } = found;
  const chapter = getChapter(verse.chapter)!;

  return (
    <article className="verse">
      <nav className="crumbs">
        <Link href="/">All chapters</Link> / <Link href={`/chapter/${chapter.n}/`}>Chapter {chapter.n}</Link>
      </nav>
      <h1>{verseLabel(verse.id)}</h1>

      {verse.devanagari && <p className="devanagari" lang="sa">{verse.devanagari}</p>}
      {verse.transliteration && <p className="transliteration">{verse.transliteration}</p>}

      <h2 className="label">Translation</h2>
      <p className="translation">{verse.translation}</p>

      <VerseDetails id={verse.id} hasPurport={verse.hasPurport} />

      <div className="verse-tools">
        <BookmarkButton id={verse.id} />
        <Link href={`/lineage/?node=${verse.id}`}>Trace its lineage</Link>
        <Link href={`/cosmos/?focus=${verse.id}`}>See it in Explore</Link>
        <Link href={`/reflect/?link=${verse.id}`}>Reflect on this verse</Link>
      </div>

      <VerseNotes id={verse.id} />

      <p className="source">
        <a href={verse.url} rel="noopener">
          Read {verseLabel(verse.id)} on vedabase.cc
        </a>
      </p>
      <p className="attribution">
        Textual source: <i>Bhagavad-gītā As It Is</i>, His Divine Grace A.C. Bhaktivedanta Swami Śrīla Prabhupāda. Source:{" "}
        <a href={verse.url} rel="noopener">Vedabase.cc</a> ({verse.cid}).
      </p>

      <nav className="pager">
        {prev ? <Link href={`/verse/${prev.id}/`}>← {verseLabel(prev.id)}</Link> : <span />}
        {next ? <Link href={`/verse/${next.id}/`}>{verseLabel(next.id)} →</Link> : <span />}
      </nav>
    </article>
  );
}
