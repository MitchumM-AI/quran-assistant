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

### 📱 Or download the Android app (APK)

Prefer a direct install? **[⬇ Download the latest Android app](https://github.com/MitchumM-AI/quran-assistant/releases/latest)**

Download the `.apk`, open it on your phone, allow installing from this source if asked,
and tap Install. Works fully offline. *(An iOS app and app-store versions are on the roadmap.)*

## How to use it

|      Tab      | What it does |
|:-------------:|--------------|
|   **Ask**     | Ask anything in your own words — *"Why were we created?"*, *"What does the Quran say about the sun, moon and stars?"*, *"How do I find peace when I feel anxious?"* — and it returns the **top ayahs by meaning**, using an AI model that runs entirely on your device. Each result explains **why** the verse matches and shows the matched verse **boxed and highlighted in its real place** — the verse before it, the matched verse, and the verse after, in sequence. A **show more** button reveals further matches. Famous passages (e.g. *Ayat al-Kursi*, *Musa's du'a*) are pinned to the top when searched by their story. |
|  **Famous**   | A curated reading collection of beloved verses, surahs and prayers — Ayat al-Kursi, the Light verse, the 4 Quls, Al-Fatihah / Ya-Sin / Al-Mulk / Ar-Rahman, the **40 Rabbana** du'as, the prayers of the prophets, and verses of comfort. Tap any to read in full. |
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
- **Explained matches** — each result says *why* it was chosen, highlights the matched verse, and shows it in sequence (the verse before & after)
- **Famous verses** — a curated reading collection (Ayat al-Kursi, the 4 Quls, the 40 Rabbana, prayers of the prophets, and more)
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
- **Fast start** — the verse "index" is **pre-computed** and shipped with the app
  (`docs/vendor/verse-embeddings.json`, ~3 MB), so there is no slow on-device indexing. The
  language model is downloaded once (only when you first run a Smart search) to understand
  your *question*, then cached and works offline.
- **Offline after first use** — everything is cached locally; every search after the first is
  instant and works with no connection.
- **Toggle** — a **Smart search** switch (on by default) lets you fall back to instant
  keyword-theme matching any time.

#### How results are chosen and explained

The AI's only job is to pick **which** verse references are most relevant. Beyond raw
meaning-matching, the app re-ranks for quality — never touching verse text, only the order:

- **Famous passages pinned** — some verses are searched for by their *story*, not their
  wording (e.g. *"the verse where Moses asked Allah for help"* → 28:24, whose text never
  says "Moses"). A curated map (`docs/famous.json`) matches these by description and pins
  them to the top.
- **Curated-first** — a set of hand-validated verses per life-theme
  (`docs/concepts.json`) is boosted so vetted answers lead.
- **Context-aware** — for comfort/guidance questions, verses whose *context* makes them a
  poor fit (e.g. narrative/dialogue inside a story, or warning/punishment passages) are
  down-ranked via `docs/context-flags.json`, so a story-quote isn't served as comfort.
- **Explained** — each result shows a short, honest note on *why* it matched (the theme and
  the words you used, or a meaning-match strength) — this describes the match only; it is
  **never** AI-written scripture.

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
│   ├── app.js              # search, lookup, surah reader, "Ask" (semantic + concept + re-rank)
│   ├── semantic.js         # on-device semantic engine (Transformers.js + MiniLM)
│   ├── concepts.json       # curated life-theme → verse-reference map (boosted in ranking)
│   ├── context-flags.json  # narrative/warning verses to down-rank for comfort questions
│   ├── famous.json         # famous passages/du'as, matched by story (pinned in Ask)
│   ├── famous-collection.json # the curated "Famous" reading collection (grouped)
│   ├── sw.js               # service worker (offline)
│   ├── manifest.webmanifest
│   ├── vendor/             # SELF-HOSTED AI engine — do not delete
│   │   ├── transformers.web.min.js        # Transformers.js library
│   │   ├── ort-wasm-*.wasm/.mjs           # ONNX runtime (WASM)
│   │   ├── verse-embeddings.json          # PRE-COMPUTED verse vectors (fast start)
│   │   └── models/Xenova/all-MiniLM-L6-v2 # the embedding model (config, tokenizer, ONNX)
│   └── data/quran.json     # app's copy of the dataset
├── android-app/            # Capacitor project → build a fully-offline Android APK
│   ├── capacitor.config.json  # wraps ../docs; app id + name
│   ├── package.json           # Capacitor 6 + build scripts
│   └── README.md              # how to build the APK and sideload it
├── scripts/
│   ├── build_json.py           # Rebuilds quran.json from the source chunks
│   ├── fetch_model.ps1         # One-time: download the model files into docs/vendor/models
│   ├── precompute_embeddings.py # Regenerates docs/vendor/verse-embeddings.json offline (onnxruntime)
│   └── verify_counts.py        # Verifies ayah counts against the canonical Hafs structure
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

## Updating & releasing (for the maintainer)

**Content and feature changes reach everyone automatically.** The Android app loads the
live site, so pushing to `main` updates every installed app on next open — no new APK, no
reinstall. The service worker checks for updates on launch and on focus.

**Only "shell" changes need a new APK** (app icon, splash/background colour, name, Android
config). To release one:

1. Rebuild the APK (via PWABuilder or the Capacitor project in [`android-app/`](android-app/)).
   **Sign it with the same keystore every time** — a different signature forces users to
   uninstall first. Keep `signing.keystore` and its password backed up safely; losing it
   means you can never update the app again.
2. Bump the version (e.g. `1.0.1`) and version code when building.
3. Publish it on the [Releases](https://github.com/MitchumM-AI/quran-assistant/releases) page
   (tag it, attach the APK).
4. Set `APK_RELEASE` in `docs/app.js` to the new tag and push, so the installed app shows a
   "new version available" notice to anyone on an older APK.

---

## Roadmap

- [x] **Phase 1 — Verified core:** complete, audited dataset (6,236 ayahs) + reference tooling.
- [x] **Phase 2 — Web app (PWA):** live, offline-first, installable; Ask / Famous / Search / Look up / Surahs; light & dark mode.
- [x] **Phase 3 — On-device AI (semantic search):** an embedding model finds verses by *meaning*, entirely in the browser — private, self-hosted, offline. Pre-computed index for fast start; curated-first + context-aware re-ranking; famous passages findable by their story; each result explains *why* it matched and shows the verse in sequence (before → matched → after). Verse text still rendered from data, never generated.
- [ ] **Phase 4 — Direct Android app (APK):** *in progress.* A fully self-contained Android app (via Capacitor, in [`android-app/`](android-app/)) with the AI model, verses and runtime all bundled inside — installs and runs 100% offline, distributed as a direct-download APK (no app store needed).
- [ ] **Phase 5 — iOS & app stores:** the same bundled app for iOS; optional store distribution.
- [ ] **Phase 6 — Optional on-device commentary:** a small local LLM writes short, clearly-labelled *commentary* only — never the translation itself.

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
