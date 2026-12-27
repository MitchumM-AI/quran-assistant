# Quran AI Assistant

A free, open-source Quran reference app with **exact Saheeh International translations**
and a strict accuracy guarantee: verse text is served **directly from a verified data
file** — no AI model ever generates, rewrites, or "autocompletes" scripture.

## ▶ Use it now (free, works offline)

### **https://mitchumm-ai.github.io/quran-assistant/**

Open the link on your phone or computer. To install it as an app that works with no
internet:

- **iPhone / iPad (Safari):** tap **Share** → **Add to Home Screen**
- **Android (Chrome):** tap **⋮** → **Install app** (or **Add to Home Screen**)

Once installed it opens like any app, fully offline. No account, no ads, no tracking.

## How to use it

| Tab | What it does |
|-----|--------------|
| **Ask** | Describe what you're going through in plain words — *"I feel stressed at work"*, *"I lost someone"*, *"I want to be grateful"* — and it finds relevant ayahs by theme. |
| **Search** | Find any word in the English translation (e.g. *mercy*, *patience*). |
| **Look up** | Jump to a verse by reference — `2:255`, `Al-Baqarah 153`, `1:1`. |
| **Surahs** | Browse all 114 surahs and read any one in full. |

Every verse shown is marked *"Rendered verbatim"* — the Arabic and the translation are
pulled straight from the data file, exactly as the source has them.

---

## What's inside

- **6,236 ayahs** — the complete canonical Hafs count, verified against source
- **Saheeh International** English translation
- **Arabic text** (Uthmani) for every ayah
- **Offline-first** — the entire dataset is a single ~4.3 MB JSON file
- **Free forever** — no ads, no tracking, no monetization

> Built as *sadaqah jariyah* (ongoing charity). Contributions are welcome.

---

## Why "accuracy is the whole product"

Large language models, asked to produce a well-known verse, will often recite it
from memory — subtly altered. For scripture, a single wrong word is a failure.

This project's design rule is simple: **the model never touches verse text.** Verse
text is always rendered verbatim from `data/quran.json`. The "Ask" feature's matching
layer only chooses *which verse references* are relevant — it never writes a verse.
Any future AI layer (on-device, see roadmap) may produce *commentary* only, never the
translation itself. This makes accuracy **structural**, not a matter of hoping the
model behaves.

---

## Repository structure

```
quran-assistant/
├── data/
│   ├── quran.json          # The verified dataset — 6,236 ayahs (source of truth)
│   └── quran_chunks.zip    # Per-ayah source chunks the JSON was built from
├── docs/                   # The live web app (PWA) — served by GitHub Pages
│   ├── index.html
│   ├── styles.css
│   ├── app.js              # search, lookup, surah reader, "Ask" concept matching
│   ├── concepts.json       # life-situation → verse-reference map (the "Ask" index)
│   ├── sw.js               # service worker (offline)
│   ├── manifest.webmanifest
│   └── data/quran.json     # app's copy of the dataset
├── scripts/
│   ├── build_json.py       # Rebuilds quran.json from the source chunks
│   └── verify_counts.py    # Verifies ayah counts against the canonical Hafs structure
├── quran-tool.py           # Reference lookup tool (loads from quran.json)
├── CONTRIBUTING.md
├── ISSUES.md               # Starter tasks for contributors
├── LICENSE                 # MIT
└── README.md
```

## The data format

Each ayah is one record:

```json
{
  "reference": "Al-Fatihah (1:1)",
  "surah_number": 1,
  "ayah_number": 1,
  "surah": "Al-Fatihah",
  "surah_arabic": "الفاتحة",
  "surah_meaning": "The Opener",
  "revelation_type": "meccan",
  "arabic": "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ",
  "translation": "In the name of Allah, the Entirely Merciful, the Especially Merciful",
  "lookup_keys": ["Surah 1, Ayah 1", "1:1", "Al-Fatihah 1:1"]
}
```

## Run the web app locally

```bash
cd docs
python -m http.server 8000
# open http://localhost:8000
```

(Open it over `http://`, not `file://` — the service worker and data fetch need an origin.)

## Verify the data

```bash
python scripts/verify_counts.py
```

Checks the dataset against the canonical per-surah ayah counts (Hafs). A passing run
confirms all 6,236 ayahs are present and correctly numbered.

---

## Roadmap

- [x] **Phase 1 — Verified core:** complete, audited dataset + reference tooling
- [x] **Phase 2 — Web app (PWA):** live, offline-first, installable; Ask / Search / Look up / Surahs
- [ ] **Phase 3 — Native iOS & Android:** cross-platform app (React Native / Expo), both app stores
- [ ] **Phase 4 — On-device AI:** an embedding model finds verses by meaning on the phone (semantic RAG); an optional small LLM writes short commentary — all offline, verse text still rendered from data, never generated

---

## Contributing

Contributors welcome — especially mobile (React Native / Expo), front-end / PWA,
UI/UX, and QA. See **[CONTRIBUTING.md](CONTRIBUTING.md)** and **[ISSUES.md](ISSUES.md)**
for starter tasks, then open an issue to introduce yourself.

**Non-negotiable for any contribution:** verse text must always be rendered from
`data/quran.json`, never generated or edited by a model. Accuracy comes first.

## Source & attribution

English translation: **Saheeh International**. Arabic: Uthmani script, Hafs narration.
Please preserve translation attribution in any derivative work.

## License

[MIT](LICENSE) © 2026 Mitchum Mohamed
