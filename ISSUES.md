# Contributor Tasks

Ways to help the Quran AI Assistant. Each can be opened as a GitHub Issue —
labels suggested in brackets. New contributors welcome.

**The one rule that governs everything:** verse text (Arabic + translation) is
always rendered **verbatim** from `data/quran.json`. No AI model, and no code,
may generate, rewrite, or alter scripture. See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Onboarding  `[good-first-issue]`

- **Introduce yourself & pick a task.** Open an issue with your skills and rough
  availability; we'll help you pick a first one.
- **Run the verifier.** Clone the repo, run `python scripts/verify_counts.py`,
  and confirm a passing result (all 6,236 ayahs). Comment with your output.

---

## Search quality  `[ai] [priority]`

The "Ask" tab finds verses by meaning (on-device embeddings) with curated-first
re-ranking. The biggest ongoing improvement is **retrieval quality**.

- **Expand the curated theme map** (`docs/concepts.json`) — add life situations
  and validated verse references so vetted answers lead. Every ref must exist in
  the data (the build check enforces this).
- **Expand the famous-passage map** (`docs/famous.json`) — add beloved verses and
  du'as searchable by their story/description (e.g. a prophet's prayer), with more
  natural phrasings so people find them.
- **Improve the context flags** (`docs/context-flags.json`) — refine which verses
  are down-ranked as comfort answers (narrative/dialogue, warning/punishment), so
  a story-quote is never served as emotional comfort.
- **Report bad matches.** Open an issue with the query and the verse that should
  (or shouldn't) have appeared — real examples drive the tuning.

---

## Accuracy & QA  `[qa]`

- **Automated accuracy test** `[priority]` — a test that compares every rendered
  verse against `data/quran.json` and fails on any mismatch. A non-negotiable gate.
- **Accessibility pass** — keyboard navigation, screen-reader labels, contrast,
  scalable text, correct RTL handling for Arabic.

---

## Native & distribution  `[mobile] [release]`

- **iOS App Store** — build the iOS app (Capacitor project in `android-app/`) via a
  Mac or cloud-Mac CI, prepare the store listing, and pass App Review.
- **Google Play** — publish the fully-bundled (Capacitor) build to Play, with a
  privacy policy, data-safety declaration, and content rating.
- **Translations of the UI** — the interface strings (not the Qur'an text) into
  other languages.

---

## Future  `[ai] [research]`

- **Optional on-device commentary** — a small local LLM that writes short, clearly
  labelled *commentary* on why a verse fits a question — **never** the translation
  itself. Must keep the verse-text firewall intact.

---

## Docs  `[docs] [good-first-issue]`

- **Contributor "your first PR" walkthrough**, with screenshots.
- **Improve the READMEs** where anything is unclear or out of date.
