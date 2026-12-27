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

## Features so far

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
