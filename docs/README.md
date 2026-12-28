# Quran Assistant — Web App (PWA)

An offline-first, installable web app that renders verse text **directly from
`data/quran.json`**. The "Ask" tab uses an on-device AI model (embeddings) to find
verses by meaning — but no backend, and no network after first load. The AI picks
*which* verses are relevant; it never writes scripture.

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
| `app.js` | Core logic — data, search, lookup, surah reader, "Ask" matching + re-ranking + context |
| `semantic.js` | On-device semantic engine (Transformers.js + MiniLM); loads the pre-computed index |
| `concepts.json` | Curated life-theme → verse map (boosted in ranking) |
| `context-flags.json` | Narrative/warning verses down-ranked for comfort questions |
| `famous.json` | Famous passages/du'as matched by story (pinned in Ask results) |
| `famous-collection.json` | The curated "Famous" reading collection (grouped) |
| `sw.js` | Service worker — offline caching |
| `manifest.webmanifest` | PWA manifest (installable) |
| `icon-192.png`, `icon-512.png` | App icons |
| `vendor/` | **Self-hosted AI engine** — library, ONNX/WASM runtime, pre-computed embeddings, model (do not delete) |
| `data/quran.json` | The verified dataset (copy of the repo root data) |

## The accuracy rule (read `app.js` top comment)

Verse text is **always** rendered verbatim from `quran.json`. `app.js` only
loads and displays records — it never generates, rewrites, or "fixes" scripture.
A passing manual check: look up `2:255` and compare against the source file.


## The "Ask" feature — find verses by meaning

The **Ask** tab lets a user ask anything in their own words and returns the **top 5
relevant ayahs**, explaining why each was chosen and showing the verses before & after
for context.

**How it works (live):** a small sentence-embedding model (`all-MiniLM-L6-v2`, ONNX,
self-hosted in `vendor/`) runs **entirely in the browser** via Transformers.js. It turns
the question and every verse into vectors and ranks them by meaning. The verse index is
**pre-computed** (`vendor/verse-embeddings.json`) so there's no slow on-device indexing.
Results are then re-ranked: curated verses (`concepts.json`) are boosted, and
context-unfit verses (`context-flags.json`) are down-ranked for comfort questions. An
instant keyword concept-matcher is the fallback while the model loads (and when Smart
search is off).

**The accuracy rule still holds:** the model and matcher only choose *which references*
are relevant and explain the match. They never produce verse text — that always comes
from the data file, verbatim.

**Native app:** the same on-device approach carries over to the React Native / Expo build.
A future optional step is a small on-device LLM that writes short, clearly-labelled
*commentary* only — never scripture.

## Features so far

- **Ask** — ask anything, get the top ayahs by meaning (on-device AI), each explained and
  shown in sequence (verse before → matched → after), with a "show more" for further matches
- **Famous** — a curated reading collection: Ayat al-Kursi, the 4 Quls, the 40 Rabbana,
  surahs to read often, prayers of the prophets, and comfort verses
- **Search** — keyword search across the translation (highlighted matches)
- **Look up** — by `2:255`, `Al-Baqarah 255`, etc.
- **Surahs** — browse all 114, read any surah in full
- **Private & offline** — nothing leaves the device; everything cached after first load
- **Installable** — "Add to Home Screen" on mobile

## Next (good first PRs — see repo `ISSUES.md`)

- Bookmarks / last-read position (localStorage)
- Real app icons (replace the placeholder PNGs)
- Accessibility pass (screen-reader labels, focus order)
- Automated accuracy test in CI
