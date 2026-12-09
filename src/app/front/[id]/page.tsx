import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { getBook } from "@/lib/content";

type Front = { id: string; title: string; text: string; url: string };
const read = (id: string): Front | null => {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "public", "data", "bg", "front", `${id}.json`), "utf8"));
  } catch {
    return null;
  }
};

export function generateStaticParams() {
  return getBook().frontMatter.map((f) => ({ id: f.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: read(id)?.title ?? "Bhagavad-gītā As It Is" };
}

export default async function FrontPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = read(id);
  if (!f) notFound();
  return (
    <article className="front">
      <nav className="crumbs">
        <Link href="/">All chapters</Link>
      </nav>
      <h1>{f.title}</h1>
      <div className="purport">
        <Markdown text={f.text} />
      </div>
      <p className="source">
        <a href={f.url} rel="noopener">Read the {f.title} on vedabase.cc</a>
      </p>
    </article>
  );
}
