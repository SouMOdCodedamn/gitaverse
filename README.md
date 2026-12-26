# GītāVerse

Bhagavad-gītā As It Is by His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, as an interactive website and app. **This is a demo** that will be proposed to the BBT.

**[Open the live demo](https://soumodcodedamn.github.io/gitaverse/)** · [3D cosmos](https://soumodcodedamn.github.io/gitaverse/cosmos/) · [हिन्दी](https://soumodcodedamn.github.io/gitaverse/hi/) · [Run it yourself](#run-it)

![The 3D cosmos, the lineage of verse 2.47, the verse page, and an answer built from verses](docs/demo.gif)

**Built with** Next.js, React, TypeScript, Three.js and MiniSearch, exported as a static site.

Text: original 1972 edition from [vedabase.cc](https://vedabase.cc/en/api/), used with permission for this demo. The text is shown exactly as the API returns it, every verse links back to its page on vedabase.cc, and use is educational and devotional only.

## Status

| Phase | What | State |
| --- | --- | --- |
| 1 | Content pipeline: fetch every verse, check it, build the app's data files, plus a reader | Done |
| 2 | Knowledge graph: teachings, Arjuna's questions, the three sixes, the five truths, life situations, cross-references | Done, **needs devotee review** |
| 3 | 3D cosmos view, search | Done |
| 4 | "Ask" with verse citations (free from the graph; optional AI with the reader's own key) | Done |
| 5 | Installable app (PWA, offline), Android packaging guide in [docs/ANDROID.md](docs/ANDROID.md) | Done |
| 6 | Hindi edition with an English ⇄ हिन्दी switch | Done, **Hindi topic names need review** |
| 7 | User accounts, more languages, audio | Later |

## What the app does

- **Read** (`/`): chapters, verses with Sanskrit, transliteration and translation; word-for-word and the full purport load on request; save verses on the device.
- **Explore** (`/cosmos/`): the whole Gītā in 3D. Three orbits of chapters (karma-yoga 1–6 above, bhakti-yoga 7–12 in the middle, jñāna-yoga 13–18 below) around Śrī Kṛṣṇa at the centre, with the five truths of the Introduction (īśvara, jīva, prakṛti, kāla, karma) circling Him. Teachings, life situations and Arjuna's questions are drawn in by the verses that teach them. Tap any point to see its connections; links like `/cosmos/?focus=2.47` open on a point.
- **Lineage** (`/lineage/`): any verse, teaching, life situation, question, chapter or speaker in the centre, with what leads to it on the left (who spoke it, the question it answers, the verse before, the verses that teach it) and what follows on the right (the next verse, what it teaches, what it helps with, related teachings). Links like `/lineage/?node=2.47` or `/lineage/?node=concept:surrender` open on a point. On phones it becomes one list.
- **Reflect** (`/reflect/`): personal reflections, optionally linked to verses and topics, kept in this browser only, with export and import as a JSON file. Saved verses are listed here too.
- **Search (Ctrl K)**: from any page, jump to a verse by number, a teaching or life situation by name, or send the words to Search or Ask.
- **Ask** (`/ask/`): write a question; the answer is the verses that speak to it, found through the curated graph and word search, each with Śrīla Prabhupāda's translation and the reason it was chosen. Crisis words show a helpline first. Optional: paste a free Gemini, Groq or OpenRouter key to get a short AI-written answer; it may cite only the verses found, or it is hidden.
- **Search** (`/search/`): instant search of every translation and transliteration.
- **Offline**: after one visit the app shell, all verses and the cosmos work without a connection.

## Hindi (हिन्दी)

Every page has a Hindi twin under `/hi/` (for example `/hi/verse/2.47/`, `/hi/cosmos/`, `/hi/ask/`), and the header button switches between the two while keeping the same verse, topic or question open.

- **Text**: the Hindi edition *भगवद्गीता यथारूप* from vedabase.cc (`?lang=hi`), fetched with `npm run content:fetch -- --lang hi` into `content/raw/bg/hi/` with its own manifest, and built by `node scripts/build-content.mjs --lang hi` into `public/data/bg/hi/`. Nothing is machine-translated. The Hindi edition gives Devanagari, Hindi word-for-word, translation and purport, but **no romanized transliteration**, so Hindi pages are Devanagari only. It has one more front-matter section than the English one (गुरु-परम्परा). Its verse grouping matches the English edition exactly (653 entries), which the build checks.
- **Interface**: all labels are in `src/lib/i18n.ts` (English and Hindi side by side).
- **Graph names**: Hindi names of the teachings, truths, life situations and speakers, and the Hindi words Ask matches, are in `HINDI` in `scripts/ontology.mjs`. They were written editorially and **need devotee review**, like the English ones. Chapter names come from the Hindi edition.
- **Ask in Hindi** searches the Hindi translations and purports and quotes whole sentences of the Hindi purports. The optional AI answer is asked to write in Hindi.
- Saved verses and reflections are shared between the two languages. The review page (`/review/`) and the evidence quotes stay in English, because the evidence is checked against the English text.

## The knowledge graph

`scripts/ontology.mjs` holds the curated layer: 29 teachings, 5 truths, 15 life situations, speakers and the verses at the heart of the book (10.8–11, 18.65–66). Each item lists *anchor* verses (strong "teaches" / "helps with" links) and words for automatic matching ("mentions", only when both an English term in the translation and a Sanskrit word in the synonyms match). Arjuna's 19 questions and Kṛṣṇa's replies come from the speaker headings (*uvāca*). `scripts/build-graph.mjs` checks every anchor exists, no point is isolated and every idea has at least 3 verses, then precomputes the 3D positions.

**Review needed:** every anchor verse and word list in `scripts/ontology.mjs` was chosen editorially and should be checked by devotees before any public launch. Edit the file and run `npm run graph`.

### Evidence and review (master brief, Phase 2)

Every link has an evidence record in `public/data/bg/evidence.json` (built by `scripts/build-graph.mjs` with `scripts/evidence.mjs`): the brief's relation type, an evidence class (in the verse, in the purport, cited in the purport, book structure, editorial reading, applied to life), a status (verified or pending), a confidence, and where possible an exact quote with its verse and field. The build fails if any quote is not found word for word in the unaltered text (Stage B). Links taken mechanically from the book are verified; everything editorial is pending until devotees approve it on `/review/`, whose decisions export as a JSON file. Lineage and the Explore panel mark pending links.

The 19 domains of the brief are in `scripts/ontology.mjs` (`DOMAINS`, `PLACEMENT`). The five truths of the Introduction are the first five tattvas; a domain with no topic placed in it yet (Relationships, Social responsibility) is listed but kept out of the graph rather than filled with arbitrary links.

## How the content works

```
vedabase.cc API ──► scripts/fetch-vedabase.mjs ──► content/raw/bg/<en|hi>/*.json   (committed, unaltered API responses)
                                                        │
                     scripts/build-content.mjs  ◄───────┘   checks, then writes:
                                                        ├─ public/data/bg/index.json       chapters + verse, transliteration, translation
                                                        ├─ public/data/bg/verse/<id>.json  word-for-word + purport (loaded on demand)
                                                        ├─ public/data/bg/front/<id>.json  Dedication, Foreword, Preface, Introduction
                                                        └─ public/data/bg/links.json       next-verse + Prabhupāda's cross-references
```

- **Fetching** (`npm run content:fetch`) stays under the API's limit of 120 requests a minute, retries on errors, and skips files already saved, so it can be stopped and resumed. A full download is 657 requests (653 verse entries + 4 front-matter sections) and takes about 10 minutes. The raw files are committed so builds never call the API.
- **Provenance**: `content/raw/bg/en/manifest.json` records a SHA-256 and fetch time for every raw file. The build refuses to run if any file differs from its recorded hash, so hand edits or half downloads can't reach the site. `npm run content:check` re-fetches everything (`/books`, the TOC and every verse) and writes `check-report.json` listing what changed, appeared or disappeared at the source; add `--update` to save the new copies. Each verse also has a canonical id such as `BG_2_47` or `BG_1_16-18`.
- **Purport search**: the build writes `public/data/bg/purport-text.json`, a plain-text copy used only for the search index (about 300 KB gzipped, loaded only when someone searches purports). Results show a short unaltered excerpt and link to the verse with the purport open.
- **Ask with purport quotes**: Ask also searches the purports (adding up to three verses whose purports speak of the question's words) and, for every verse it shows, picks the one or two sentences of Śrīla Prabhupāda's purport that best match the question (`src/lib/purportQuotes.ts`). Quotes are whole sentences exactly as written, with matched words only highlighted, a link to the purport, and the full purport one tap away. Verse quotations inside purports are never picked. The optional AI draft also receives these excerpts.
- **Checking** (`npm run content:build`) writes nothing unless: there are 18 chapters in order; verse numbers in each chapter run 1, 2, 3 … with no gaps or overlaps (joined verses such as 1.16-18 count as a range); every verse has Devanagari, transliteration, word-for-word and a translation; and every `next` link follows the table of contents.
- Current result: 18 chapters, 653 entries covering **700 verses** (46, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78).

## Run it

```bash
npm install
npm run content:build   # uses the committed raw files; builds the content and the graph
npm run dev             # http://localhost:3000
```

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` builds and publishes on every push to `main`. One-time setup: in the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**. The site then appears at `https://<user>.github.io/gitaverse/`.

To re-download missing verses in CI, run the workflow by hand from the **Actions** tab with **refetch** ticked.
