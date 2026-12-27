# Quran Assistant — Web App (PWA)

An offline-first, installable web app that renders verse text **directly from
`data/quran.json`**. No AI, no backend, no network needed after first load.

## Run it locally

Any static file server works. From this folder:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly via `file://` will not work — the service worker
and `fetch` need an `http://` origin. Use a local server.)

## Files

| File | Purpose |
|------|---------|
| `index.html` | App shell — tabs, views |
| `styles.css` | Styling, light/dark, Arabic typography |
| `app.js` | Core logic — loads data, search, lookup, surah reader |
| `sw.js` | Service worker — offline caching |
| `manifest.webmanifest` | PWA manifest (installable) |
| `icon-192.png`, `icon-512.png` | App icons |
| `data/quran.json` | The verified dataset (copy of the repo root data) |

## The accuracy rule (read `app.js` top comment)

Verse text is **always** rendered verbatim from `quran.json`. `app.js` only
loads and displays records — it never generates, rewrites, or "fixes" scripture.
A passing manual check: look up `2:255` and compare against the source file.


## The "Ask" feature — find verses by situation

The **Ask** tab lets a user describe what they're going through ("I'm stressed at
work", "I lost someone") and returns the most relevant ayahs.

**How it works today (PWA prototype):** a curated concept index (`concepts.json`)
maps life situations to validated verse references. The user's words are matched
to themes; the app then renders those verses **verbatim from `quran.json`**.

**The accuracy rule still holds:** the matching layer only chooses *which
references* are relevant. It never produces verse text — that always comes from
the data file. A model (or the matcher) can point at a verse; it can never write one.

**On-device AI roadmap (native app):** replace the keyword concept-matcher with a
real on-device RAG pipeline — an embedding model (e.g. EmbeddingGemma 308M) does
semantic retrieval over pre-computed verse embeddings, optionally followed by a
small on-device LLM (e.g. Gemma-3 1B) that writes a short *commentary* on why the
verses fit. Fully offline, private, free. Verse text is still rendered from data,
never generated. This is the end-state: the whole thing running on the phone.

## Features so far

- **Ask** — describe a situation, get relevant ayahs by theme (concept matching)
- **Search** — keyword search across the translation (highlighted matches)
- **Look up** — by `2:255`, `Al-Baqarah 255`, etc.
- **Surahs** — browse all 114, read any surah in full
- **Offline** — service worker caches everything after first load
- **Installable** — "Add to Home Screen" on mobile

## Next (good first PRs — see repo `ISSUES.md`)

- Bookmarks / last-read position (localStorage)
- Real app icons (replace the placeholder PNGs)
- Accessibility pass (screen-reader labels, focus order)
- Automated accuracy test in CI
