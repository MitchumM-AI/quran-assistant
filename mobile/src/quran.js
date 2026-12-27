/* Quran data + logic — shared core for the native app.
 *
 * ACCURACY RULE (the whole point of this project):
 * Verse text (arabic + translation) is ALWAYS returned verbatim from the bundled
 * data file. Nothing here generates, rewrites, completes, or "fixes" scripture.
 * The "ask" matcher only decides WHICH references are relevant — the app renders
 * the verse text from data. Keep it that way.
 *
 * This mirrors the on-device RAG end-state: a model (here, a keyword concept
 * matcher; later, an embedding model) picks references; data renders the text.
 */

// Bundled verified data (require() inlines the JSON into the app bundle).
const QURAN = require('../assets/data/quran.json');
const CONCEPTS = require('../assets/data/concepts.json');

// --- indexes, built once ---
const BY_REF = {};        // "s:a" -> ayah
const BY_SURAH = {};      // surah_number -> [ayahs]
for (const a of QURAN) {
  BY_REF[a.surah_number + ':' + a.ayah_number] = a;
  (BY_SURAH[a.surah_number] = BY_SURAH[a.surah_number] || []).push(a);
}
const SURAHS = Object.keys(BY_SURAH).map((n) => {
  const list = BY_SURAH[n];
  const f = list[0];
  return {
    num: +n, name: f.surah, arabic: f.surah_arabic,
    meaning: f.surah_meaning, type: f.revelation_type, count: list.length,
  };
}).sort((a, b) => a.num - b.num);

export const TOTAL = QURAN.length;
export { SURAHS };
export const surahAyahs = (num) => BY_SURAH[num] || [];
export const getByRef = (ref) => BY_REF[ref] || null;

// --- SEARCH: keyword over the translation ---
export function search(q, limit = 100) {
  q = (q || '').trim().toLowerCase();
  if (q.length < 2) return [];
  const hits = [];
  for (const a of QURAN) {
    if (a.translation.toLowerCase().includes(q)) {
      hits.push(a);
      if (hits.length >= limit) break;
    }
  }
  return hits;
}

// --- LOOKUP: parse a reference like "2:255", "Al-Baqarah 255", "1:1" ---
export function lookup(input) {
  const s = (input || '').trim();
  let m = s.match(/^\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})\s*$/);
  if (m) return getByRef(+m[1] + ':' + +m[2]);

  m = s.match(/^(.+?)\s+(\d{1,3})(?:[:.\s](\d{1,3}))?$/);
  if (m) {
    const name = m[1].trim().toLowerCase().replace(/[^a-z]/g, '');
    const sur = SURAHS.find((x) => x.name.toLowerCase().replace(/[^a-z]/g, '') === name);
    if (sur) return getByRef(sur.num + ':' + (m[3] ? +m[3] : +m[2]));
  }

  const low = s.toLowerCase();
  const found = QURAN.find((a) => (a.lookup_keys || []).some((k) => k.toLowerCase() === low));
  return found || null;
}

// --- ASK: concept matching (returns {themes, ayahs}) ---
function scoreConcept(q, concept) {
  const words = q.toLowerCase().split(/[^a-z']+/).filter(Boolean);
  let score = 0;
  for (const phrase of concept.match) {
    const p = phrase.toLowerCase();
    if (q.toLowerCase().includes(p)) score += p.includes(' ') ? 3 : 2;
    else {
      for (const w of words) {
        if (w.length > 3 && (p.startsWith(w) || w.startsWith(p))) { score += 1; break; }
      }
    }
  }
  return score;
}

export function ask(q) {
  q = (q || '').trim();
  if (!q) return { themes: [], ayahs: [] };
  const ranked = Object.entries(CONCEPTS)
    .map(([name, c]) => ({ name, c, s: scoreConcept(q, c) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s);
  if (!ranked.length) return { themes: [], ayahs: [] };

  const top = ranked.slice(0, 2);
  const seen = new Set();
  const refs = [];
  for (const t of top) {
    for (const r of t.c.refs) if (!seen.has(r)) { seen.add(r); refs.push(r); }
  }
  const ayahs = refs.slice(0, 6).map(getByRef).filter(Boolean);
  return { themes: top.map((t) => t.name), ayahs };
}

export const EXAMPLES = [
  'I feel stressed at work',
  'I lost someone close',
  'I want to be grateful',
  'I feel lost and unsure',
  'Money worries',
  'I was treated unfairly',
];
