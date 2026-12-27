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

|      Tab      | What it does |
|:-------------:|--------------|
|   **Ask**     | Ask anything in your own words — *"How can I be a good parent?"*, *"Dealing with a difficult boss"*, *"I feel anxious about the future"* — and it finds relevant ayahs **by meaning**, using an AI model that runs entirely on your device. |
|  **Search**   | Find any word in the English translation (e.g. *mercy*, *patience*). |
| **Look&nbsp;up** | Jump to a verse by reference — `2:255`, `Al-Baqarah 153`, `1:1`. |
|  **Surahs**   | Browse all 114 surahs and read any one in full. |

Every verse shown is marked *"Rendered verbatim"* — the Arabic and the translation are
pulled straight from the data file, exactly as the source has them.

---

## What's inside

- **6,236 ayahs** — the complete canonical Hafs count, verified against source
- **Saheeh International** English translation
- **Arabic text** (Uthmani) for every ayah
- **Semantic "Ask anything"** — an on-device AI model finds verses by *meaning*, fully private, offline after a one-time setup
- **Offline-first** — the entire dataset is a single ~4.3 MB JSON file
- **Free forever** — no ads, no tracking, no monetization

### Smart search — how "Ask anything" works

The **Ask** tab understands the *meaning* of a question, not just keywords. A small
sentence-embedding model (`all-MiniLM-L6-v2`, ~23 MB, ONNX) runs **entirely on your
device**, in the browser, via [Transformers.js](https://github.com/huggingface/transformers.js):

- **Private by design** — your question is turned into numbers and matched *locally*. It
  **never leaves your device**. No server, no API, no account, no tracking. No one can see
  what you ask.
- **Self-contained** — the AI engine (library + runtime + model) is served from the app
  itself (`docs/vendor/`), not a third-party CDN. There are no cross-origin requests, so it
  works on strict/privacy-hardened browsers and locked-down networks.
- **Offline after first use** — everything downloads once and is cached; the verse index is
  built once (all 6,236 verses) and stored on your device (IndexedDB). Every search after
  that is instant and works with no connection.
- **First run** — the first time you turn Smart search on, a progress panel shows a one-time
  setup (loading the model, then preparing all 6,236 verses). Keyword results show immediately
  in the meantime, then upgrade to meaning-based results.
- **Toggle** — a **Smart search** switch (on by default) lets you fall back to instant
  keyword-theme matching any time.

**The model only ranks *which* verses are relevant — it never writes verse text.** Arabic
and translation are always rendered verbatim from `data/quran.json`.

### What installs on your device, and your privacy

When you add the app to your home screen (or just use it in a browser), everything lives
**on your device**:

- the app itself (a few small files) and the complete verse dataset,
- and — once you use Smart search — the embedding model and runtime, cached locally.

There is **no backend**. Nothing you type, search, or read is ever sent anywhere. There are
no accounts, no ads, no analytics, no tracking of any kind. The app works fully offline. The
only network activity is downloading the app's own files from this site the first time; after
that it can run with no connection at all. Built with privacy and security as a first
principle, by a cybersecurity professional.

> Built as *sadaqah jariyah* (ongoing charity). Contributions are welcome.

---

## Why "accuracy is the whole product"

Large language models, asked to produce a well-known verse, will often recite it
from memory — subtly altered. For scripture, a single wrong word is a failure.

This project's design rule is simple: **the model never touches verse text.** Verse
text is always rendered verbatim from `data/quran.json`. This holds even now that a
real AI model powers the "Ask" tab: the on-device embedding model only ranks *which
verse references* best match the meaning of a question — it outputs references and a
relevance score, nothing else. The app then renders those verses straight from the
data. Any future AI layer may produce *commentary* only, never the translation itself.
This makes accuracy **structural**, not a matter of hoping the model behaves.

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
│   ├── app.js              # search, lookup, surah reader, "Ask" (semantic + concept)
│   ├── semantic.js         # on-device semantic engine (Transformers.js + MiniLM)
│   ├── concepts.json       # keyword theme → verse-reference map (instant fallback)
│   ├── sw.js               # service worker (offline)
│   ├── manifest.webmanifest
│   ├── vendor/             # SELF-HOSTED AI engine — do not delete
│   │   ├── transformers.web.min.js        # Transformers.js library
│   │   ├── ort-wasm-*.wasm/.mjs           # ONNX runtime (WASM)
│   │   └── models/Xenova/all-MiniLM-L6-v2 # the embedding model (config, tokenizer, ONNX)
│   └── data/quran.json     # app's copy of the dataset
├── scripts/
│   ├── build_json.py       # Rebuilds quran.json from the source chunks
│   ├── fetch_model.ps1     # One-time: download the model files into docs/vendor/models
│   ├── gen_embeddings.py   # (optional) precompute verse embeddings offline
│   └── verify_counts.py    # Verifies ayah counts against the canonical Hafs structure
├── quran-tool.py           # Reference lookup tool (loads from quran.json)
├── CONTRIBUTING.md
├── SECURITY.md             # How to report a security issue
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
- [x] **Phase 4 — On-device semantic search:** an embedding model finds verses by *meaning* in the browser (private, offline after first load); verse text still rendered from data, never generated
- [ ] **Phase 5 — Optional commentary:** a small on-device LLM writes short, clearly-labelled *commentary* only — never the translation itself; semantic search carries over to the native apps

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
