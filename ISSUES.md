# Starter Issues / Roadmap

These are the first tasks for new contributors. Each can be opened as a GitHub
Issue. Labels suggested in brackets.

---

## Onboarding

### 1. Introduce yourself & pick a role  `[good-first-issue]`
Open an issue telling us your name, strongest skills, and roughly how much time
you can give. We'll help you pick a first task.

### 2. Clone the repo and run the verifier  `[good-first-issue]`
Clone the project, run `python scripts/verify_counts.py`, and confirm you get a
passing result (all 6,236 ayahs). Comment with your output.

---

## Phase 2 — Web app (PWA)  `[phase-2]`

### 3. Scaffold the PWA shell  `[phase-2] [front-end]`
Create a minimal offline-first web app skeleton (plain HTML/CSS/JS or a light
framework — team's choice). It must load `data/quran.json` locally and work with
no network connection. No AI, no backend.

### 4. Verse detail view  `[phase-2] [front-end]`
Given a surah:ayah reference, render the Arabic + Saheeh International translation
**read directly from `quran.json`**. This is the core accuracy-critical screen.

### 5. Surah:ayah lookup  `[phase-2] [front-end]`
Input a reference (e.g. `2:255` or `Al-Baqarah 255`) and show that verse. Use the
`lookup_keys` field in the data.

### 6. Keyword search  `[phase-2] [front-end]`
Search translations by keyword, return matching ayahs. Client-side only.

### 7. Read a full surah  `[phase-2] [front-end]`
List all ayahs of a surah in order, with a surah picker.

### 8. Make it installable (PWA manifest + service worker)  `[phase-2] [front-end]`
Add a web app manifest and a service worker so the app installs to a phone home
screen and works fully offline.

---

## Quality / accuracy  `[qa]`

### 9. Automated accuracy test  `[qa] [priority]`
A test that compares every rendered verse against `data/quran.json` and fails the
build on any mismatch. This must pass before anything ships. Non-negotiable gate.

### 10. Accessibility pass  `[qa] [ui-ux]`
Keyboard navigation, screen-reader labels, sufficient contrast, scalable text,
correct RTL handling for Arabic.

---

## Design  `[ui-ux]`

### 11. Reading experience & Arabic typography  `[ui-ux]`
Choose an Uthmani-capable Arabic webfont, set line height/spacing for comfortable
reading, and design light/dark themes.

---

## Phase 3 — Native apps  `[phase-3]`

### 12. Evaluate React Native / Expo setup  `[phase-3] [mobile]`
Stand up a React Native (Expo) project that reuses the PWA's data and logic. Goal:
one codebase, both stores.

### 13. App-store prep  `[phase-3] [release]`
Document what's needed for Google Play + App Store submission (accounts, listing
assets, review requirements, free-app setup).

---

## Docs  `[docs]`

### 14. Contributor onboarding guide  `[docs] [good-first-issue]`
Expand setup docs with screenshots and a "your first PR" walkthrough.
