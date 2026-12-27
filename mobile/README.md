# Quran AI Assistant — Mobile App (React Native / Expo)

The native iOS + Android app. One codebase, both platforms. Reuses the same
verified data and accuracy guarantee as the web app: **verse text is always
rendered from the bundled data file (`assets/data/quran.json`); no model ever
generates scripture.**

## Features

- **Ask** — describe a situation, get relevant ayahs by theme
- **Search** — keyword search across the translation
- **Look up** — by reference (`2:255`, `Al-Baqarah 255`)
- **Surahs** — browse all 114, read any in full
- Fully offline (data is bundled into the app), light/dark, no accounts/ads/tracking

## Run it (development)

Requires Node 18+ and the Expo Go app on your phone (free, from the App Store / Play Store).

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with:
- **iPhone:** the Camera app (opens in Expo Go)
- **Android:** the Expo Go app's scanner

The app loads on your phone over your local network. Edit a file and it hot-reloads.

To run in a simulator instead: `npx expo start --ios` or `npx expo start --android`.

## Project structure

```
mobile/
├── app/
│   ├── _layout.js          # root stack
│   └── (tabs)/
│       ├── _layout.js      # bottom tab bar
│       ├── index.js        # Ask screen
│       ├── search.js
│       ├── lookup.js
│       └── surahs.js
├── src/
│   ├── quran.js            # data load + search/lookup/ask logic (THE accuracy core)
│   ├── VerseCard.js        # renders one ayah verbatim from data
│   └── theme.js            # light/dark colors
├── assets/
│   ├── data/quran.json     # 6,236 ayahs — bundled, source of truth
│   ├── data/concepts.json  # Ask concept→reference map
│   └── icon/splash PNGs
├── app.json                # Expo config (name, icons, bundle ids)
└── package.json
```

## The accuracy rule

`src/quran.js` only decides **which** verse references are relevant (search match,
reference parse, or concept match). The verse text (`arabic`, `translation`) is
returned verbatim from the data record and rendered by `VerseCard`. Nothing
generates, edits, or completes scripture. Any future on-device AI must keep this
split: the model picks references; the data renders the text.

## Building for the app stores

Use EAS Build (Expo's cloud build — no Mac required for iOS):

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build --platform android   # produces an .aab/.apk
eas build --platform ios       # produces an .ipa (needs an Apple Developer account)
```

Then submit with `eas submit`. Google Play is a one-time $25 developer fee; Apple
is $99/year. The app can be fully built and tested for free via Expo Go before any
store fees.

## On-device AI (roadmap)

The **Ask** feature currently uses a curated concept→reference map. The planned
upgrade swaps it for an on-device semantic search: an embedding model
(e.g. EmbeddingGemma 308M) matches the user's question to pre-computed verse
embeddings, optionally followed by a small on-device LLM (e.g. Gemma-3 1B) that
writes a short *commentary*. Verse text stays rendered from data — never generated.
