# Contributing to Quran Assistant

Thank you for helping build a free, accurate, offline Quran reference tool.
This project is *sadaqah jariyah* (ongoing charity) — free forever, no ads, no
tracking, no monetization.

## The one rule that matters most

**Verse text is sacred and must always be rendered verbatim from `data/quran.json`.**

- Never let an AI model generate, rewrite, complete, "fix", or reformat the Arabic
  or the translation.
- Any AI feature (e.g. "find me a verse about patience") may produce **commentary
  only** — never the verse text itself.
- If a change could ever cause displayed scripture to differ from `data/quran.json`,
  it will not be merged.

Accuracy is not a feature here. It is the product.

## Getting started

```bash
git clone https://github.com/MitchumM-AI/quran-assistant.git
cd quran-assistant
python scripts/verify_counts.py   # confirms all 6,236 ayahs are present & correct
```

Open `data/quran.json` to see the data format (one record per ayah: reference,
Arabic, translation, surah metadata, lookup keys).

## How to contribute

1. **Introduce yourself** — open an issue saying who you are and where you'd like
   to help (mobile, PWA, UI/UX, QA, release, docs).
2. **Pick a task** — see `ISSUES.md` for the current roadmap of starter tasks, or
   the open GitHub Issues.
3. **Branch** — `git checkout -b your-feature`. Keep changes focused.
4. **Open a pull request** — describe what changed and why. Small PRs merge faster.

## What we're looking for

| Area | Skills |
|------|--------|
| Mobile dev | React Native / Expo (or Flutter) — the core app |
| Front-end / PWA | HTML/CSS/JS, offline-first, service workers |
| UI / UX | reading experience, Arabic typography, accessibility, light/dark |
| QA / data integrity | automated accuracy testing in the release pipeline |
| App-store release | Play Console, App Store Connect, listings, review |
| Docs | README, guides, onboarding |

You do not need all of these. Tell us where you're strongest.

## Code standards

- Keep the accuracy rule above, always.
- Prefer clear, readable code over clever code — contributors will read it.
- No dependencies that phone home, track users, or serve ads.
- Preserve **Saheeh International** attribution for the translation in any
  derivative or UI.

## Reporting a data issue

If you believe an ayah's text is wrong, **do not edit it directly in a feature PR.**
Open an issue labeled `data-accuracy` with the reference (e.g. `2:255`) and the
discrepancy. Data corrections are reviewed carefully against the source and handled
separately from app code.

## License

By contributing, you agree your contributions are licensed under the project's
[MIT License](LICENSE).
