# Quran Assistant

A free, open-source Quran reference tool with **exact Saheeh International translations** and a strict accuracy guarantee: verse text is served **directly from a verified data file** — no AI model generates, rewrites, or "autocompletes" scripture.

**▶ Try it live (offline-capable web app): https://mitchumm-ai.github.io/quran-assistant/**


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

This project's design rule is simple: **the model never touches verse text.**
Verse lookups are rendered verbatim from `data/quran.json`. Any optional AI layer
(e.g. "help me find a verse about patience") may only produce *commentary* — never
the translation itself. This makes accuracy **structural**, not a matter of hoping
the model behaves.

---

## Repository structure

```
quran-assistant/
├── data/
│   ├── quran.json          # The verified dataset — 6,236 ayahs (source of truth)
│   └── quran_chunks.zip     # Per-ayah source chunks the JSON was built from
├── scripts/
│   ├── build_json.py        # Rebuilds quran.json from the source chunks
│   └── verify_counts.py     # Verifies ayah counts against the canonical Hafs structure
├── quran-tool.py            # Reference lookup tool (loads from quran.json)
├── LICENSE                  # MIT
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

## Verifying the data

```bash
python scripts/verify_counts.py
```

This checks the dataset against the canonical per-surah ayah counts (Hafs).
A passing run confirms all 6,236 ayahs are present and correctly numbered.

---

## Roadmap

- [x] **Phase 1 — Verified core:** complete, audited dataset + reference tooling
- [ ] **Phase 2 — Web app (PWA):** offline-first, installable, renders verse text directly from the data
- [ ] **Phase 3 — Native iOS & Android:** cross-platform app, both app stores
- [ ] **Phase 4 — Optional AI reflection layer:** commentary only, walled off from scripture rendering

## Contributing

Contributors welcome — especially mobile (React Native / Expo), front-end / PWA,
UI/UX, and QA. Open an issue to introduce yourself and where you'd like to help.

**Non-negotiable for any contribution:** verse text must always be rendered from
`data/quran.json`, never generated or edited by a model. Accuracy comes first.

## Source & attribution

English translation: **Saheeh International**. Arabic: Uthmani script, Hafs
narration. Please preserve translation attribution in any derivative work.

## License

[MIT](LICENSE) © 2026 Mitchum Mohamed
