# GītāVerse

Bhagavad-gītā As It Is by His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda, as an interactive website and app. **This is a demo** that will be proposed to the BBT.

Text: original 1972 edition from [vedabase.cc](https://vedabase.cc/en/api/), used with permission for this demo. The text is shown exactly as the API returns it, every verse links back to its page on vedabase.cc, and use is educational and devotional only.

## Status

| Phase | What | State |
| --- | --- | --- |
| 1 | Content pipeline: fetch every verse, check it, build the app's data files, plus a simple reader to review it | Done |
| 2 | Knowledge graph: concepts, Arjuna's questions, the three sixes, the five truths, cross-references | Next |
| 3 | 3D cosmos view, search | |
| 4 | "Ask" with verse citations | |
| 5 | Installable app (PWA), then Android | |
| 6 | User accounts, more languages, audio | Later |

## How the content works

```
vedabase.cc API ──► scripts/fetch-vedabase.mjs ──► content/raw/bg/en/*.json   (committed, unaltered API responses)
                                                        │
                     scripts/build-content.mjs  ◄───────┘   checks, then writes:
                                                        ├─ public/data/bg/index.json       chapters + verse, transliteration, translation
                                                        ├─ public/data/bg/verse/<id>.json  word-for-word + purport (loaded on demand)
                                                        ├─ public/data/bg/front/<id>.json  Dedication, Foreword, Preface, Introduction
                                                        └─ public/data/bg/links.json       next-verse + Prabhupāda's cross-references
```

- **Fetching** (`npm run content:fetch`) stays under the API's limit of 120 requests a minute, retries on errors, and skips files already saved, so it can be stopped and resumed. A full download is 657 requests (653 verse entries + 4 front-matter sections) and takes about 10 minutes. The raw files are committed so builds never call the API.
- **Checking** (`npm run content:build`) writes nothing unless: there are 18 chapters in order; verse numbers in each chapter run 1, 2, 3 … with no gaps or overlaps (joined verses such as 1.16-18 count as a range); every verse has Devanagari, transliteration, word-for-word and a translation; and every `next` link follows the table of contents.
- Current result: 18 chapters, 653 entries covering **700 verses** (46, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78).

## Run it

```bash
npm install
npm run content:build   # uses the committed raw files
npm run dev             # http://localhost:3000
```

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` builds and publishes on every push to `main`. One-time setup: in the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**. The site then appears at `https://<user>.github.io/gitaverse/`.

To re-download missing verses in CI, run the workflow by hand from the **Actions** tab with **refetch** ticked.
