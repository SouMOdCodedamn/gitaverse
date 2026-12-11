import Link from "next/link";
import { getBook } from "@/lib/content";

export default function Home() {
  const book = getBook();
  return (
    <>
      <section className="hero">
        <h1>{book.title}</h1>
        <p className="muted">
          {book.stats.chapters} chapters · {book.stats.verses} verses · {book.source.edition}
        </p>
        <div className="hero-actions">
          <Link href="/cosmos/" className="primary-link">Explore the cosmos</Link>
          <Link href="/lineage/" className="secondary-link">Trace a lineage</Link>
          <Link href="/ask/" className="secondary-link">Ask a question</Link>
        </div>
      </section>

      <section>
        <h2 className="section-title">Front matter</h2>
        <ul className="front-list">
          {book.frontMatter.map((f) => (
            <li key={f.id}>
              <Link href={`/front/${f.id}/`}>{f.title}</Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="section-title">Chapters</h2>
        <ol className="chapter-list">
          {book.chapters.map((c) => (
            <li key={c.n}>
              <Link href={`/chapter/${c.n}/`}>
                <span className="chapter-n">{c.n}</span>
                <span className="chapter-title">{c.title}</span>
                <span className="chapter-count">{c.verseCount} verses</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
