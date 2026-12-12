// "Ask": finds the verses of Bhagavad-gītā As It Is that speak to a question, using the
// curated graph (teachings, life situations, Arjuna's questions) plus word search over the
// translations. Runs entirely in the browser and needs no AI. The answer is made only of
// Śrīla Prabhupāda's own translations, each linked to its verse.
import MiniSearch from "minisearch";
import type { BookIndex, VerseSummary } from "./content-types";
import type { GNode, Graph } from "./graph";
import { t, type Lang } from "./i18n";

export type VerseHit = { verse: VerseSummary & { chapter: number }; score: number; reasons: string[] };
export type AskResult = {
  query: string;
  crisis: boolean;
  ideas: { node: GNode; strength: number }[];
  verses: VerseHit[];
  question: GNode | null;
};

const CRISIS_HI = /(आत्महत्या|ख़ुदकुशी|खुदकुशी|जान दे|मर जाना चाहत|मरना चाहत|जीना नहीं चाहत|जीने की (कोई )?वजह नहीं|ख़ुद को (नुकसान|चोट)|खुद को (नुकसान|चोट))/;
const CRISIS = /\b(suicid\w*|kill (myself|me)|end (my|it all|my life)|self[- ]?harm|want to die|don'?t want to live|cut myself|no reason to live)\b/i;

// Everyday words that would otherwise match hundreds of translations.
const STOP = new Set(
  "a an and are as at be but by can do does did for from had has have how i i'm im if in into is it its me my of on or our say says said should so that the their them then there these they this to too us was we what when where which who why will with would you your am been being feel feeling get getting keep know want tell".split(" "),
);

// Hindi everyday words (postpositions, pronouns, auxiliaries).
const STOP_HI = new Set(
  "और का की के को में से है हैं था थी थे हो होता होती होते होगा हूँ हूं मैं मेरा मेरी मेरे मुझे मुझको मुझसे हम हमें हमारा हमारी तुम तुम्हें आप आपको यह वह ये वे इस उस इसे उसे इन उन कि क्या क्यों कैसे कब कहाँ कहां कौन जो तो भी ही पर लिए साथ एक कर करना करता करती करते करूँ करूं करें रहा रही रहे ना नहीं न बहुत कुछ अपने अपना अपनी लगता लगती लगते चाहिए सकता सकती सकते सकूँ जब तब अब बारे बार गया गई गए जाता जाती जाते लेकर वाला वाली वाले जैसे द्वारा किसी कोई इतना इतनी बाद पहले हुआ हुई हुए".split(" "),
);
const isStop = (w: string) => STOP.has(w) || STOP_HI.has(w);
const DEVA = /[\u0900-\u097F]/;

/** The meaningful words of a question (everyday words dropped). Hindi words are shorter, so two letters count. */
export function keywordsOf(q: string) {
  return [...new Set((q.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []).filter((w) => (DEVA.test(w) ? w.length > 1 : w.length > 2) && !isStop(w)))];
}

export type Engine = { ask: (q: string) => AskResult; search: (q: string, limit?: number) => VerseHit[] };

export function createEngine(book: BookIndex, graph: Graph, lang: Lang = "en"): Engine {
  const verses = book.chapters.flatMap((c) => c.verses.map((v) => ({ ...v, chapter: c.n })));
  const byId = new Map(verses.map((v) => [v.id, v]));
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]));

  const mini = new MiniSearch<{ id: string; translation: string; transliteration: string }>({
    fields: ["translation", "transliteration"],
    storeFields: [],
    searchOptions: { boost: { translation: 2 }, prefix: true, fuzzy: 0.15, combineWith: "OR" },
    processTerm: (term) => {
      const t = term.toLowerCase();
      return isStop(t) || t.length < 2 ? null : t;
    },
  });
  mini.addAll(verses.map((v) => ({ id: v.id, translation: v.translation, transliteration: v.transliteration ?? "" })));

  // idea → [verse id, weight]
  const ideaVerses = new Map<string, { id: string; weight: number; type: string }[]>();
  for (const l of graph.links) {
    if (!["teaches", "mentions", "helps-with"].includes(l.type)) continue;
    if (!ideaVerses.has(l.target)) ideaVerses.set(l.target, []);
    ideaVerses.get(l.target)!.push({ id: l.source, weight: l.type === "mentions" ? 1 : 3, type: l.type });
  }
  const ideas = graph.nodes.filter((n) => n.kind === "situation" || n.kind === "concept" || n.kind === "domain");
  const questions = graph.nodes.filter((n) => n.kind === "question");

  /** "6.13" or "6:13" → the entry holding it */
  function refToId(c: number, n: number) {
    return verses.find((v) => v.chapter === c && v.from <= n && v.to >= n)?.id;
  }

  function matchIdeas(q: string) {
    const text = ` ${q.toLowerCase()} `;
    const found: { node: GNode; strength: number }[] = [];
    for (const n of ideas) {
      const words = [...(n.words ?? []), n.label];
      let strength = 0;
      for (const w of words) {
        const lw = w.toLowerCase().trim();
        if (lw.length < (DEVA.test(lw) ? 2 : 3)) continue;
        const re = new RegExp(`(^|[^\\p{L}\\p{M}])${lw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "iu");
        if (re.test(text)) strength += lw.includes(" ") ? 2 : 1;
      }
      // situations are written in everyday words, so they count more than doctrinal terms
      if (strength) found.push({ node: n, strength: n.kind === "situation" ? strength * 1.5 : strength });
    }
    return found.sort((a, b) => b.strength - a.strength).slice(0, 4);
  }

  function search(q: string, limit = 20): VerseHit[] {
    const res = mini.search(q).slice(0, limit);
    const max = res[0]?.score ?? 1;
    return res.map((r) => ({ verse: byId.get(r.id as string)!, score: r.score / max, reasons: [t(lang, "reasonWords")] }));
  }

  function ask(query: string): AskResult {
    const q = query.trim();
    const scores = new Map<string, { score: number; reasons: Set<string> }>();
    const add = (id: string, s: number, reason: string) => {
      if (!byId.has(id)) return;
      const e = scores.get(id) ?? { score: 0, reasons: new Set() };
      e.score += s;
      e.reasons.add(reason);
      scores.set(id, e);
    };

    let named = 0;
    for (const m of q.matchAll(/\b(\d{1,2})[.:](\d{1,2})\b/g)) {
      const id = refToId(Number(m[1]), Number(m[2]));
      if (id) {
        add(id, 20, t(lang, "reasonNamed"));
        named++;
      }
    }

    const crisis = CRISIS.test(q) || CRISIS_HI.test(q);
    // In a crisis, lead only with verses of shelter and hope, not with word matches.
    const matched = crisis
      ? ["situation:alone", "situation:peace"].map((id) => ({ node: nodes.get(id)!, strength: 3 })).filter((m) => m.node)
      : matchIdeas(q);
    for (const { node, strength } of matched) {
      for (const v of ideaVerses.get(node.id) ?? []) {
        const verb = t(lang, v.type === "helps-with" ? "reasonHelps" : v.type === "teaches" ? "reasonTeaches" : "reasonMentions");
        add(v.id, v.weight * Math.min(strength, 3), `${verb}: ${node.label}`);
      }
    }

    if (!crisis) {
      // word matches fill in around the curated links; after a named verse they only add strong matches
      for (const hit of search(q, 25)) if (!named || hit.score > 0.6) add(hit.verse.id, hit.score * 2.5, t(lang, "reasonWords"));
    }

    const ranked = [...scores.entries()]
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 6)
      .map(([id, e]) => ({ verse: byId.get(id)!, score: e.score, reasons: [...e.reasons].slice(0, 3) }));

    const top = new Set(ranked.map((r) => r.verse.id));
    const question =
      questions.find((qn) => qn.asks?.some((a) => top.has(a))) ??
      questions.find((qn) => {
        if (!qn.answer) return false;
        const [a, b] = qn.answer.map((x) => verses.findIndex((v) => v.id === x));
        return ranked.some((r) => {
          const i = verses.findIndex((v) => v.id === r.verse.id);
          return i >= a && i <= b && b - a < 40;
        });
      }) ??
      null;

    return { query: q, crisis, ideas: matched, verses: ranked, question: crisis ? null : question };
  }

  return { ask, search };
}

/** Context handed to an optional AI model: only these verses may be cited. */
export function aiContext(result: AskResult, quotes: Record<string, { text: string }[]> = {}) {
  const lines = result.verses.map((h) => {
    const q = (quotes[h.verse.id] ?? []).map((x) => x.text).join(" ");
    return `[Bg. ${h.verse.id}] ${h.verse.translation}${q ? `\n   Purport excerpt: ${q}` : ""}`;
  });
  const ideas = result.ideas.map((i) => i.node.label).join(", ");
  return `Question: ${result.query}\n${ideas ? `Related themes: ${ideas}\n` : ""}\nVerses (Bhagavad-gītā As It Is, translations and purport excerpts by Śrīla Prabhupāda):\n${lines.join("\n")}`;
}

/** Every "Bg. x.y" an AI answer cites must be one of the verses we gave it. */
export function citationsAreValid(answer: string, result: AskResult) {
  const allowed = result.verses.map((h) => h.verse);
  const cited = [...answer.matchAll(/Bg\.?\s*(\d{1,2})\.(\d{1,2})/g)].map((m) => [Number(m[1]), Number(m[2])]);
  if (!cited.length) return false;
  return cited.every(([c, n]) => allowed.some((v) => v.chapter === c && v.from <= n && v.to >= n));
}
