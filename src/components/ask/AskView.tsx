"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { aiContext, citationsAreValid, createEngine, keywordsOf, type AskResult, type VerseHit } from "@/lib/ask";
import { loadPurportSearch } from "@/lib/purportSearch";
import { bestQuotes, loadVerseDetails, matcherFor, type Quote } from "@/lib/purportQuotes";
import { Markdown } from "@/components/Markdown";
import { askAi, loadAi, PROVIDERS, saveAi, type AiSettings } from "@/lib/ai";
import { useBook, useGraph } from "@/lib/useData";
import { KIND_INFO } from "@/lib/graph";

const EXAMPLES = [
  "I feel anxious about my exams",
  "How do I control my mind?",
  "Someone I love has passed away",
  "What is the goal of life?",
  "I keep getting angry",
  "What happens at death?",
];

export function AskView() {
  const params = useSearchParams();
  const { data: book, error: e1 } = useBook();
  const { data: graph, error: e2 } = useGraph();
  const engine = useMemo(() => (book && graph ? createEngine(book, graph) : null), [book, graph]);
  const [q, setQ] = useState(params.get("q") ?? "");
  const [result, setResult] = useState<AskResult | null>(null);
  const [ai, setAi] = useState<AiSettings | null>(null);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const abort = useRef<AbortController | null>(null);
  // verses found through the purports, and the purport sentences that answer the question, per verse
  const [extra, setExtra] = useState<VerseHit[]>([]);
  const [quotes, setQuotes] = useState<Record<string, Quote[]>>({});
  const [purports, setPurports] = useState<Record<string, string | null>>({});
  const [words, setWords] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const runId = useRef(0);
  const verseIndex = useMemo(() => new Map(book?.chapters.flatMap((c) => c.verses.map((v) => [v.id, { ...v, chapter: c.n }] as const)) ?? []), [book]);

  useEffect(() => setAi(loadAi()), []);

  function run(text: string) {
    if (!engine || !text.trim()) return;
    const r = engine.ask(text);
    setResult(r);
    setAiText(null);
    setAiNote(null);
    setExtra([]);
    setQuotes({});
    setPurports({});
    const url = new URL(window.location.href);
    url.searchParams.set("q", text);
    window.history.replaceState(null, "", url);
    void gatherPurports(r, text);
  }

  /** Search the purports too, then pull the most relevant sentences from each verse's purport. */
  async function gatherPurports(r: AskResult, text: string) {
    const id = ++runId.current;
    const own = keywordsOf(text);
    const fromIdeas = r.ideas.slice(0, 2).flatMap(({ node }) => keywordsOf(node.label));
    const all = [...new Set([...own, ...fromIdeas])];
    setWords(all);
    setReading(true);
    let found: VerseHit[] = [];
    try {
      if (!r.crisis && own.length) {
        const search = await loadPurportSearch();
        const have = new Set(r.verses.map((h) => h.verse.id));
        found = search
          .search(own.join(" "), 12, own.length > 1 ? "AND" : "OR")
          .concat(own.length > 1 ? search.search(own.join(" "), 12, "OR") : [])
          .filter((h, i, arr) => !have.has(h.id) && verseIndex.has(h.id) && arr.findIndex((x) => x.id === h.id) === i)
          .slice(0, 3)
          .map((h) => ({ verse: verseIndex.get(h.id)!, score: h.score, reasons: [`The purport speaks of ${own.slice(0, 3).join(", ")}`] }));
      }
    } catch {
      // purport search is a bonus; the verses found already still stand
    }
    if (id !== runId.current) return;
    setExtra(found);
    const shown = [...r.verses, ...found];
    const details = await Promise.all(shown.map((h) => loadVerseDetails(h.verse.id).catch(() => null)));
    if (id !== runId.current) return;
    const q: Record<string, Quote[]> = {};
    const p: Record<string, string | null> = {};
    shown.forEach((h, i) => {
      const purport = details[i]?.purport ?? null;
      p[h.verse.id] = purport;
      let best = bestQuotes(purport, own, 2);
      if (!best.length) best = bestQuotes(purport, all, 1);
      q[h.verse.id] = best;
    });
    setQuotes(q);
    setPurports(p);
    setReading(false);
    if (ai && shown.length && !r.crisis) void runAi({ ...r, verses: shown }, ai, q);
  }

  async function runAi(r: AskResult, settings: AiSettings, q: Record<string, Quote[]>) {
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setAiBusy(true);
    try {
      const text = await askAi(settings, aiContext(r, q), ctl.signal);
      if (citationsAreValid(text, r)) setAiText(text);
      else setAiNote("The AI answer cited verses outside the ones found, so it is not shown. The verses below are the answer.");
    } catch (err) {
      if ((err as Error).name !== "AbortError") setAiNote((err as Error).message);
    } finally {
      setAiBusy(false);
    }
  }

  // run a question passed in the link (?q=…) once the data is ready
  useEffect(() => {
    const initial = params.get("q");
    if (engine && initial) run(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine]);

  if (e1 || e2) return <p className="error">{e1 ?? e2}</p>;

  return (
    <div className="ask">
      <h1>Ask the Gītā</h1>
      <p className="muted">
        Write a question or what is on your heart. The answer is made of Śrīla Prabhupāda&apos;s own translations, found through the
        teachings and life situations in the cosmos, with the sentences of his purports that speak most directly to your words.
      </p>

      <form
        className="ask-form"
        onSubmit={(e) => {
          e.preventDefault();
          run(q);
        }}
      >
        <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={3} placeholder="e.g. How can I stay peaceful when things go wrong?" aria-label="Your question" />
        <div className="ask-actions">
          <button type="submit" className="primary" disabled={!engine || !q.trim()}>
            {engine ? "Ask" : "Loading…"}
          </button>
          <button type="button" className="link-button" onClick={() => setShowSettings((v) => !v)}>
            {ai ? "AI wording: on" : "AI wording: off"}
          </button>
        </div>
      </form>

      {showSettings && <AiSettingsForm current={ai} onSave={(s) => { saveAi(s); setAi(s); setShowSettings(false); }} />}

      {!result && (
        <div className="chip-row">
          {EXAMPLES.map((x) => (
            <button key={x} type="button" className="chip" onClick={() => { setQ(x); run(x); }}>
              {x}
            </button>
          ))}
        </div>
      )}

      {result?.crisis && (
        <div className="notice crisis" role="alert">
          <b>You don&apos;t have to carry this alone.</b> If you are thinking of harming yourself, please talk to someone now. In India call
          Tele-MANAS on <a href="tel:14416">14416</a> (free, 24 hours). Elsewhere, find a helpline at{" "}
          <a href="https://findahelpline.com" rel="noopener">findahelpline.com</a>. Please also reach out to a devotee, friend or family member you trust.
        </div>
      )}

      {result && (
        <section className="ask-result" aria-live="polite">
          {result.ideas.length > 0 && (
            <p className="ask-ideas">
              {result.ideas.map(({ node }) => (
                <Link key={node.id} href={`/lineage/?node=${encodeURIComponent(node.id)}`} className="idea-tag" style={{ borderColor: KIND_INFO[node.kind].color }}>
                  {node.label}
                </Link>
              ))}
            </p>
          )}

          {aiBusy && <p className="muted">Writing a short answer from these verses…</p>}
          {aiText && (
            <div className="ai-answer">
              <p className="ai-label">AI draft from the verses below. Please read Śrīla Prabhupāda&apos;s purports for the real explanation.</p>
              <CitedText text={aiText} />
            </div>
          )}
          {aiNote && <p className="notice">{aiNote}</p>}

          {result.verses.length + extra.length === 0 ? (
            <p>No verse matched those words. Try saying it another way, or browse the <Link href="/cosmos/">cosmos</Link>.</p>
          ) : (
            <ol className="hits">
              {[...result.verses, ...extra].map((h) => (
                <AnswerVerse key={h.verse.id} hit={h} quotes={quotes[h.verse.id]} purport={purports[h.verse.id]} words={words} loading={reading} />
              ))}
            </ol>
          )}

          {result.question && (
            <p className="ask-question">
              Arjuna asked something similar in <Link href={`/verse/${result.question.asks?.[0]}/`}>Bg. {result.question.asks?.[0]}</Link>:{" "}
              <i>“{result.question.sub?.slice(0, 160)}{(result.question.sub?.length ?? 0) > 160 ? "…" : ""}”</i>{" "}
              Kṛṣṇa answers from <Link href={`/verse/${result.question.answer?.[0]}/`}>Bg. {result.question.answer?.[0]}</Link>.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function AnswerVerse({ hit, quotes, purport, words, loading }: { hit: VerseHit; quotes?: Quote[]; purport?: string | null; words: string[]; loading: boolean }) {
  const [open, setOpen] = useState(false);
  const id = hit.verse.id;
  return (
    <li className="hit answer">
      <Link href={`/verse/${id}/`} className="hit-ref">Bg. {id}</Link>
      <p className="hit-translation">{hit.verse.translation}</p>
      {quotes && quotes.length > 0 && (
        <figure className="purport-quote">
          <figcaption>From Śrīla Prabhupāda&apos;s purport</figcaption>
          {quotes.map((q, i) => (
            <blockquote key={i}>
              <Highlighted text={q.text} words={words} />
            </blockquote>
          ))}
          <Link href={`/verse/${id}/#purport`} className="quote-source">Bg. {id}, purport</Link>
        </figure>
      )}
      {loading && quotes === undefined && <p className="muted hit-why">Reading the purport…</p>}
      <p className="hit-why">{hit.reasons.join(" · ")}</p>
      {purport && (
        <>
          <button type="button" className="link-button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? "Hide the full purport" : "Read the full purport"}
          </button>
          {open && (
            <section className="purport answer-purport">
              <Markdown text={purport} />
            </section>
          )}
        </>
      )}
    </li>
  );
}

/** A purport sentence exactly as written; matched words are only highlighted, and italics kept. */
function Highlighted({ text, words }: { text: string; words: string[] }) {
  const clean = text.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1");
  return (
    <>
      {clean.split(/(\*[^*]+\*)/g).map((part, i) => {
        const italic = /^\*[^*]+\*$/.test(part);
        const body = italic ? part.slice(1, -1) : part;
        const re = matcherFor(words);
        const pieces: React.ReactNode[] = [];
        let last = 0;
        if (re) {
          for (const m of body.matchAll(re)) {
            const start = (m.index ?? 0) + m[1].length;
            pieces.push(body.slice(last, start));
            pieces.push(<mark key={start}>{body.slice(start, (m.index ?? 0) + m[0].length)}</mark>);
            last = (m.index ?? 0) + m[0].length;
          }
        }
        pieces.push(body.slice(last));
        return italic ? <i key={i}>{pieces}</i> : <span key={i}>{pieces}</span>;
      })}
    </>
  );
}

function CitedText({ text }: { text: string }) {
  const parts = text.split(/(\[?Bg\.?\s*\d{1,2}\.\d{1,2}(?:-\d{1,2})?\]?)/g);
  return (
    <div>
      {text.split(/\n{2,}/).map((para, pi) => (
        <p key={pi}>
          {para.split(/(\[?Bg\.?\s*\d{1,2}\.\d{1,2}(?:-\d{1,2})?\]?)/g).map((p, i) => {
            const m = /Bg\.?\s*(\d{1,2})\.(\d{1,2}(?:-\d{1,2})?)/.exec(p);
            return m ? (
              <Link key={i} href={`/verse/${m[1]}.${m[2]}/`}>
                Bg. {m[1]}.{m[2]}
              </Link>
            ) : (
              <span key={i}>{p.replace(/\*\*/g, "")}</span>
            );
          })}
        </p>
      ))}
      {parts.length === 0 && null}
    </div>
  );
}

function AiSettingsForm({ current, onSave }: { current: AiSettings | null; onSave: (s: AiSettings | null) => void }) {
  const [provider, setProvider] = useState(current?.provider ?? "gemini");
  const [key, setKey] = useState(current?.key ?? "");
  const [model, setModel] = useState(current?.model ?? "");
  const p = PROVIDERS.find((x) => x.id === provider)!;
  return (
    <form
      className="ai-settings"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(key.trim() ? { provider, key: key.trim(), model: model.trim() } : null);
      }}
    >
      <p className="muted">
        Optional. Ask always works without AI. With your own free API key, an AI writes a short answer using only the verses found, and any
        answer that cites other verses is hidden. Your key stays in this browser and goes only to the service you pick.
      </p>
      <label>
        Service
        <select value={provider} onChange={(e) => setProvider(e.target.value)}>
          {PROVIDERS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name} ({x.note})
            </option>
          ))}
        </select>
      </label>
      <label>
        API key{" "}
        <a href={p.keyUrl} rel="noopener" target="_blank">
          get one
        </a>
        <input type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" placeholder="Paste your key" />
      </label>
      <label>
        Model
        <input value={model} onChange={(e) => setModel(e.target.value)} placeholder={p.defaultModel} />
      </label>
      <div className="ask-actions">
        <button type="submit" className="primary">Save</button>
        {current && (
          <button type="button" className="link-button" onClick={() => onSave(null)}>
            Remove key
          </button>
        )}
      </div>
    </form>
  );
}
