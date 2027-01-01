/* Quran Assistant service worker — offline-capable, auto-updating.
 *
 * Strategy:
 *  - App shell (html/css/js/json concepts): NETWORK-FIRST — always try fresh,
 *    fall back to cache when offline. This means updates appear on next load.
 *  - Big immutable data (quran.json): CACHE-FIRST — never changes, serve fast.
 * Bump CACHE on any core-file change.
 */
const CACHE = 'quran-assistant-v38';
const ASSETS = [
  './', './index.html', './fonts.css', './styles.css', './app.js', './semantic.js',
  './manifest.webmanifest', './concepts.json', './context-flags.json',
  './famous.json', './famous-collection.json', './data/quran.json',
  './favicon.ico', './favicon-16x16.png', './favicon-32x32.png', './apple-touch-icon.png',
  './fonts/J7aRnpd8CGxBHpUrtLMA7w.woff2', './fonts/J7aRnpd8CGxBHpUgtLMA7w.woff2',
  './fonts/J7aRnpd8CGxBHpUutLM.woff2', './fonts/J7acnpd8CGxBHp2VkaY6zp5yGw.woff2',
  './fonts/J7acnpd8CGxBHp2VkaYxzp5yGw.woff2', './fonts/J7acnpd8CGxBHp2VkaY_zp4.woff2',
  './fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYpHtKgS4.woff2',
  './fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYrXtKgS4.woff2',
  './fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYpntKgS4.woff2',
  './fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYp3tKgS4.woff2',
  './fonts/co3bmX5slCNuHLi8bLeY9MK7whWMhyjYqXtK.woff2',
  './fonts/4UaZrFhTvxVnHDvUkUiHg8jprP4DOwFmO24p.woff2',
  './fonts/4UaZrFhTvxVnHDvUkUiHg8jprP4DOwpmO24p.woff2',
  './fonts/4UaZrFhTvxVnHDvUkUiHg8jprP4DOwRmOw.woff2',
  './fonts/4UaerFhTvxVnHDvUkUiHg8jprP4DM79DLlQI-bKn.woff2',
  './fonts/4UaerFhTvxVnHDvUkUiHg8jprP4DM79DLl8I-bKn.woff2',
  './fonts/4UaerFhTvxVnHDvUkUiHg8jprP4DM79DLlEI-Q.woff2'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isData(url) {
  // Cache-first for big immutable files: the dataset, and the self-hosted
  // library / ONNX wasm / model files under /vendor/.
  return url.pathname.endsWith('/data/quran.json') || url.pathname.includes('/vendor/');
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  // Let the browser handle cross-origin requests directly (the Transformers.js
  // library + model download from a CDN manage their own cache; don't intercept).
  if (url.origin !== self.location.origin) return;

  // Cache-first for the large immutable dataset.
  if (isData(url)) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return res;
      }))
    );
    return;
  }

  // Network-first for everything else (the app shell) so updates roll out.
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('./index.html')))
  );
});
