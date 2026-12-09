// A small renderer for the subset of Markdown the vedabase.cc API returns:
// paragraphs, "> " verse quotes, *italic*, **bold**, and [[bg/7/20|(Bg. 7.20)]] verse links.
// Text is rendered as React nodes, never as raw HTML.
import Link from "next/link";
import type { ReactNode } from "react";

function verseHref(ref: string): string | null {
  const m = /^bg\/(\d+)\/(\d+(?:-\d+)?)$/.exec(ref);
  return m ? `/verse/${m[1]}.${m[2]}/` : null;
}

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[\[([^|\]]+)\|([^\]]+)\]\]|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[1]) {
      const href = verseHref(m[1]);
      out.push(
        href ? (
          <Link key={k} href={href} className="xref">
            {m[2]}
          </Link>
        ) : (
          <span key={k}>{m[2]}</span>
        ),
      );
    } else if (m[3]) out.push(<strong key={k}>{inline(m[3], k)}</strong>);
    else if (m[4]) out.push(<em key={k}>{m[4]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  const blocks = text.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <>
      {blocks.map((block, bi) => {
        const lines = block.split("\n");
        if (lines.every((l) => l.startsWith(">"))) {
          return (
            <blockquote key={bi} className="quote">
              {lines.map((l, li) => (
                <span key={li} className="quote-line">
                  {inline(l.replace(/^>\s?/, ""), `${bi}-${li}`)}
                </span>
              ))}
            </blockquote>
          );
        }
        if (lines.every((l) => /^\s*\d+\.\s/.test(l))) {
          return (
            <ol key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*\d+\.\s/, ""), `${bi}-${li}`)}</li>
              ))}
            </ol>
          );
        }
        if (lines.every((l) => /^\s*[-*]\s/.test(l))) {
          return (
            <ul key={bi}>
              {lines.map((l, li) => (
                <li key={li}>{inline(l.replace(/^\s*[-*]\s/, ""), `${bi}-${li}`)}</li>
              ))}
            </ul>
          );
        }
        const heading = /^#{1,6}\s+(.*)$/.exec(lines[0]);
        if (heading && lines.length === 1) return <h3 key={bi}>{inline(heading[1], String(bi))}</h3>;
        return <p key={bi}>{inline(lines.join(" "), String(bi))}</p>;
      })}
    </>
  );
}
