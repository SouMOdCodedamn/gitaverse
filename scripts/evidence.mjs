// Evidence for the links of the knowledge graph, following the master brief.
//
// Every link carries:
//   rel         the brief's relation type (DEFINES, EXPLAINS, … PART_OF), or a structural one
//               (SPEAKS, ASKS, ANSWERS, NEXT) where the brief's list has no match
//   evidence    DIRECT_TEXTUAL       the words are in the verse or its word-for-word
//               PURPORT_SUPPORTED    the words are in Śrīla Prabhupāda's purport
//               CROSS_VERSE_REFERENCE  the purport itself links the two verses
//               SOURCE_STRUCTURE     the book's own structure (table of contents, "X uvāca")
//               PHILOSOPHICAL_INFERENCE  an editorial reading, not stated in these words
//               MODERN_APPLICATION   applying the verse to a present-day situation
//   status      verified (taken mechanically from the source) or pending (awaits devotee review)
//   confidence  0–1
//   ref         the verse the evidence is in, field (translation / synonyms / purport) and quote:
//               an exact excerpt, checked word for word against the unaltered vedabase.cc text.

export const EVIDENCE = ["DIRECT_TEXTUAL", "PURPORT_SUPPORTED", "CROSS_VERSE_REFERENCE", "SOURCE_STRUCTURE", "PHILOSOPHICAL_INFERENCE", "MODERN_APPLICATION"];
export const RELATIONS = [
  "DEFINES", "EXPLAINS", "SUPPORTS", "CONTRASTS_WITH", "CAUSES", "LEADS_TO", "EXEMPLIFIES", "DEEPENS", "REFERENCES",
  "PRACTICES", "APPLIES_TO", "IS_A", "PART_OF", "TRANSCENDS", "SPEAKS", "ASKS", "ANSWERS", "NEXT",
];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** An exact excerpt of `text` around the first match of any term: whole words, at most ~90 characters. */
export function excerpt(text, terms) {
  if (!text) return null;
  for (const term of terms) {
    if (!term || term.length < 3) continue;
    const m = new RegExp(`(^|[^\\p{L}])(${escape(term)})`, "iu").exec(text);
    if (!m) continue;
    const at = m.index + m[1].length;
    let start = Math.max(0, at - 40);
    let end = Math.min(text.length, at + m[2].length + 40);
    // widen to word boundaries, never across a paragraph break
    while (start > 0 && /\S/.test(text[start - 1]) && text[start - 1] !== "\n") start--;
    while (end < text.length && /\S/.test(text[end])) end++;
    const para = text.lastIndexOf("\n", at);
    if (para >= start) start = para + 1;
    const nl = text.indexOf("\n", at);
    if (nl >= 0 && nl < end) end = nl;
    return text.slice(start, end).trim();
  }
  return null;
}

/** Stage B: the quote must appear, exactly, in that field of that verse. Returns an error or null. */
export function checkQuote(ev, fields) {
  if (!ev.quote) return ev.evidence === "DIRECT_TEXTUAL" || ev.evidence === "PURPORT_SUPPORTED" ? `${ev.key}: ${ev.evidence} without a quote` : null;
  const text = fields(ev.ref)?.[ev.field];
  if (text == null) return `${ev.key}: no ${ev.field} for ${ev.ref}`;
  return text.includes(ev.quote) ? null : `${ev.key}: quote not found in ${ev.ref} ${ev.field}: “${ev.quote.slice(0, 60)}”`;
}
