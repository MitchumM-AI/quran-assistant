# Security Policy

Thank you for helping keep the **Quran AI Assistant** safe for everyone who relies on it.

This is a free, open-source project maintained as *sadaqah jariyah* (ongoing charity).
Security and integrity matter here for two reasons: people trust it with a private,
offline reading experience, and — above all — they trust that **the scripture it shows
is exact**.

---

## Reporting a vulnerability

**Please do not open a public issue for a security vulnerability.** A public report can
expose other users before a fix is available.

Report privately instead, using GitHub's built-in private reporting:

1. Go to the **[Security tab](https://github.com/MitchumM-AI/quran-assistant/security)** of this repository.
2. Click **"Report a vulnerability"** (GitHub Private Vulnerability Reporting).
3. Describe the issue, the affected file or page, and steps to reproduce it.

If private reporting is unavailable to you, open a GitHub issue that contains **only**
"I'd like to report a security concern privately" — with no details — and a maintainer
will follow up.

### What to expect

- **Acknowledgement:** we aim to respond within **7 days**.
- **Updates:** you'll be kept informed as the issue is confirmed and fixed.
- **Credit:** with your permission, we're glad to credit you once a fix ships.

This is a volunteer-run project, so timelines are best-effort — thank you for your patience.

---

## What's in scope

The things most worth reporting:

- **Scripture integrity** — anything that could cause a verse's Arabic or translation to
  be altered, mismatched, truncated, or shown under the wrong reference. *This is the
  most serious class of bug in this project* (see "Accuracy as a security property" below).
- **Data tampering** — a way to make the app load or display a modified `quran.json` or
  serve altered verse data.
- **Cross-site scripting (XSS)** or any way to inject/execute code in the web app.
- **Service-worker or cache poisoning** that could serve a malicious or stale version.
- **Privacy leaks** — anything that causes a user's question, reading activity, or device
  data to be sent off-device. The app is designed so **nothing leaves the device**; a
  report that shows otherwise is a genuine security issue.
- **Supply-chain concerns** in the libraries the app loads (e.g. the in-browser model
  runtime), which are self-hosted in `docs/vendor/`.
- **Android app (APK) integrity** — the official APK is published only on this repository's
  [Releases](https://github.com/MitchumM-AI/quran-assistant/releases) page and is signed.
  A modified or re-signed APK distributed elsewhere is not ours; reports of such are welcome.

### Out of scope

- The content or wording of the **Saheeh International** translation itself (that is the
  published source text, rendered verbatim — not a bug in this app).
- Differences in how a third-party browser or device caches or renders the page.
- Reports generated purely by automated scanners with no demonstrated impact.
- Social-engineering, physical access, or denial-of-service against GitHub's own infrastructure.

---

## Accuracy as a security property

For a scripture app, **a single wrong word is a failure.** This project treats the
integrity of verse text as a security concern, not just a quality one.

The design guarantees it structurally:

- Verse text (Arabic + translation) is **always rendered verbatim from `data/quran.json`**.
- **No AI model ever generates, rewrites, or "autocompletes" scripture.** The on-device
  semantic search model only ranks *which verse references* are relevant to a question;
  it outputs references and a score, never verse text.
- The dataset is verified against the canonical per-surah Hafs ayah counts
  (`scripts/verify_counts.py`): all 6,236 ayahs, correctly numbered.

If you find any path that breaks this guarantee — a verse shown altered, mismatched, or
model-generated — please report it with the same priority as a code vulnerability.

---

## Privacy posture (by design)

- The app runs **fully client-side**. There is no backend server that receives your data.
- The **Ask** feature's AI model runs **in your browser**; your questions are embedded and
  matched locally and **never transmitted**.
- No accounts, no analytics, no ads, no tracking.
- The only network activity is: loading the app's own files, and — once, on first use of
  Smart search — downloading the embedding model from a public CDN, after which it is
  cached and the app works offline.

---

## Supported versions

This project ships continuously from the `main` branch to the live site. **The latest
deployed version is the supported version.** Fixes are applied to `main` and go live on
the next deployment; older cached copies update automatically on next load.

---

*Maintained by Mitchum Mohamed · MIT License · Issues and reports via
[GitHub](https://github.com/MitchumM-AI/quran-assistant).*
