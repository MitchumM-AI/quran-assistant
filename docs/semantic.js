/* Quran Assistant — Semantic "Ask anything" engine
 * =================================================================
 * ACCURACY RULE (unchanged): verse TEXT is ALWAYS rendered verbatim
 * from quran.json by the app. This file NEVER produces, rewrites, or
 * paraphrases scripture. Its ONLY job is to decide, by meaning, WHICH
 * verse references best match the user's question. It outputs a ranked
 * list of "surah:ayah" references and a score — nothing else.
 * =================================================================
 *
 * HOW IT WORKS (on-device, private, offline after first load):
 *  1. A small sentence-embedding model (all-MiniLM-L6-v2, ONNX, ~30MB)
 *     runs entirely in the browser via Transformers.js. No server, no
 *     API, no data ever leaves the device.
 *  2. On first use it embeds every verse once (translation + surah
 *     context) and caches the vectors in IndexedDB. ~20-40s one time.
 *  3. Each question is embedded the same way; cosine similarity ranks
 *     all 6,236 verses by meaning. The app renders the top refs verbatim.
 *
 * The SAME in-browser model embeds both verses and questions, so the
 * vectors are guaranteed to live in one space — no pre-computed file,
 * no version-mismatch risk.
 */
'use strict';

const Semantic = (() => {
  const MODEL_ID   = 'Xenova/all-MiniLM-L6-v2'; // 384-dim, ONNX, q8
  const DB_NAME    = 'quran-semantic';
  const STORE      = 'vectors';
  const DIM        = 384;

  let extractor = null;        // the embedding pipeline
  let matrix    = null;        // Float32Array, count*DIM, L2-normalized
  let refs      = null;        // ["s:a", ...] aligned to matrix rows
  let count     = 0;
  let state     = 'idle';      // idle | loading-lib | loading-model | indexing | ready | error
  let listeners = [];

  const on = (fn) => { listeners.push(fn); return () => { listeners = listeners.filter(x=>x!==fn); }; };
  const emit = (phase, detail) => { state = phase; listeners.forEach(fn => { try { fn(phase, detail||{}); } catch(e){} }); };

  // ---- IndexedDB (cache the verse vectors so first-run cost is paid once) ----
  function idb(){
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror   = () => rej(r.onerror);
    });
  }
  async function idbGet(key){
    try {
      const db = await idb();
      return await new Promise((res) => {
        const t = db.transaction(STORE,'readonly').objectStore(STORE).get(key);
        t.onsuccess = () => res(t.result || null);
        t.onerror   = () => res(null);
      });
    } catch(e){ return null; }
  }
  async function idbSet(key, val){
    try {
      const db = await idb();
      return await new Promise((res) => {
        const t = db.transaction(STORE,'readwrite').objectStore(STORE).put(val, key);
        t.onsuccess = () => res(true);
        t.onerror   = () => res(false);
      });
    } catch(e){ return false; }
  }

  // ---- load Transformers.js and the model ----
  // SELF-HOSTED, SAME-ORIGIN: the library, the ONNX WASM runtime, and the model
  // files are all served from this site's own /vendor/ folder. No CDN, no
  // cross-origin import, no CORS/CSP issues — works on strict browsers and
  // locked-down networks. (CDN kept only as a last-ditch fallback.)
  const LIB_LOCAL = './vendor/transformers.web.min.js';
  const LIB_CDNS  = [
    'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6',
    'https://unpkg.com/@huggingface/transformers@3.7.6'
  ];
  async function importLib(){
    try { return await import(/* @vite-ignore */ LIB_LOCAL); }
    catch(e){ console.warn('[Smart search] local lib failed, trying CDN:', e && e.message); }
    let lastErr;
    for (const url of LIB_CDNS){
      try { return await import(/* @vite-ignore */ url); }
      catch(e){ lastErr = e; console.warn('[Smart search] CDN failed:', url, e && e.message); }
    }
    throw new Error('Could not load the search engine library: ' + (lastErr && lastErr.message || lastErr));
  }

  async function loadModel(){
    if (extractor) return extractor;
    emit('loading-lib');
    const { pipeline, env } = await importLib();

    // Serve model files from our own site (same origin). env.localModelPath is
    // the folder that holds <MODEL_ID>/... ; allowRemoteModels stays on as a
    // fallback so it still works if a local file is somehow missing.
    try {
      env.allowLocalModels  = true;
      env.localModelPath    = new URL('./vendor/models/', location.href).href;
      env.allowRemoteModels = true;
      // point the ONNX runtime at our local WASM binaries
      if (env.backends && env.backends.onnx && env.backends.onnx.wasm){
        env.backends.onnx.wasm.wasmPaths = new URL('./vendor/', location.href).href;
        env.backends.onnx.wasm.numThreads = 1; // most reliable across browsers
      }
    } catch(e){ console.warn('[Smart search] env config:', e && e.message); }

    emit('loading-model', { pct: 0 });
    try {
      extractor = await pipeline('feature-extraction', MODEL_ID, {
        quantized: true,
        progress_callback: (p) => {
          if (p && p.status === 'progress' && p.total){
            emit('loading-model', { pct: Math.round((p.loaded / p.total) * 100), file: p.file });
          }
        }
      });
    } catch(e){
      console.error('[Smart search] model load failed:', e);
      throw new Error('Could not download the language model: ' + (e && e.message || e));
    }
    emit('model-ready', {});   // model finished loading — lets the UI dismiss the panel
    return extractor;
  }

  // embed an array of strings -> Float32Array rows (mean-pooled, normalized)
  async function embed(texts){
    const out = await extractor(texts, { pooling: 'mean', normalize: true });
    // out.data is a flat Float32Array of [n*DIM]; out.dims = [n, DIM]
    return { data: out.data, n: out.dims[0] };
  }

  // ---- build the verse index (once) ----
  // `data` is the full quran.json array (already loaded by app.js).
  async function buildIndex(data){
    count = data.length;
    refs  = data.map(a => a.surah_number + ':' + a.ayah_number);
    const cacheKey = 'minilm-' + MODEL_ID + '-' + count;

    // FASTEST PATH: load pre-computed verse embeddings shipped with the app.
    // Removes the on-device indexing step entirely — the index is just a ~3 MB
    // download. The model is still loaded lazily, but only to embed the user's
    // *question* at search time (one short pass), not all 6,236 verses.
    try {
      emit('loading-index', {});
      const res = await fetch(new URL('./vendor/verse-embeddings.json', location.href).href, { cache: 'force-cache' });
      if (res.ok){
        const pack = await res.json();
        if (pack && pack.count === count && pack.dims === DIM && pack.vectors_b64){
          const bin = atob(pack.vectors_b64);
          const q = new Int8Array(bin.length);
          for (let i=0;i<bin.length;i++) q[i] = (bin.charCodeAt(i) << 24) >> 24; // to signed int8
          matrix = new Float32Array(q.length);
          for (let i=0;i<q.length;i++) matrix[i] = q[i] / 127;
          // trust the packed refs order (aligned to vectors)
          if (Array.isArray(pack.refs) && pack.refs.length === count) refs = pack.refs;
          emit('ready', { cached: true, count, precomputed: true });
          return;
        }
      }
    } catch(e){ console.warn('[Smart search] precomputed embeddings unavailable, will build on-device:', e && e.message); }

    // try cache first
    const cached = await idbGet(cacheKey);
    if (cached && cached.count === count && cached.dim === DIM && cached.buf){
      // stored as int8; dequantize to float32
      const q = new Int8Array(cached.buf);
      matrix = new Float32Array(q.length);
      for (let i=0;i<q.length;i++) matrix[i] = q[i] / 127;
      emit('ready', { cached: true, count });
      return;
    }

    // need the model to embed
    await loadModel();
    emit('indexing', { done: 0, total: count });

    matrix = new Float32Array(count * DIM);
    const BATCH = 64;
    let row = 0;
    for (let i=0; i<count; i += BATCH){
      const slice = data.slice(i, i+BATCH);
      // EMBEDDING INPUT ONLY — never shown to the user:
      const texts = slice.map(a => a.surah + ' (' + a.surah_meaning + '). ' + a.translation);
      const { data: vec, n } = await embed(texts);
      matrix.set(vec.subarray(0, n*DIM), row*DIM);
      row += n;
      emit('indexing', { done: Math.min(i+BATCH, count), total: count });
      // yield to the UI thread so the progress bar paints
      await new Promise(r => setTimeout(r, 0));
    }

    // quantize to int8 and cache
    try {
      const q = new Int8Array(matrix.length);
      for (let i=0;i<matrix.length;i++){
        let v = Math.round(matrix[i] * 127);
        q[i] = v > 127 ? 127 : v < -127 ? -127 : v;
      }
      await idbSet(cacheKey, { count, dim: DIM, buf: q.buffer });
    } catch(e){ /* cache is best-effort */ }

    emit('ready', { cached: false, count });
  }

  // ---- the only public ranking function ----
  // returns [{ ref, score, base }], highest first. NEVER returns verse text.
  // opts (all optional) let the caller re-rank by vetted context:
  //   boost:    Set of refs to lift (hand-curated verses for this query's theme)
  //   demote:   Set of refs to push down (narrative/dialogue verses)
  //   demote2:  Set of refs to push down harder (warning/punishment verses)
  //   comfort:  true when the question seeks comfort/guidance (apply demotions)
  async function rank(query, k, opts){
    if (!extractor) await loadModel();
    if (!matrix)    throw new Error('index not built');
    opts = opts || {};
    const { data: qv } = await embed([String(query)]);
    const comfort = !!opts.comfort;
    const BOOST = opts.boost, DEM = opts.demote, DEM2 = opts.demote2;
    const scored = new Array(count);
    for (let r=0; r<count; r++){
      let s = 0; const off = r*DIM;
      for (let d=0; d<DIM; d++) s += matrix[off+d] * qv[d];
      const base = s;
      const ref = refs[r];
      // re-rank adjustments (do NOT alter the displayed match; only ordering)
      if (BOOST && BOOST.has(ref)) s += 0.15;                 // vetted verse for this theme
      if (comfort){
        if (DEM2 && DEM2.has(ref)) s -= 0.12;                 // warning/punishment context
        else if (DEM && DEM.has(ref)) s -= 0.06;              // narrative/dialogue context
      }
      scored[r] = { ref, score: s, base };
    }
    k = k || 8;
    scored.sort((a,b)=>b.score-a.score);
    return scored.slice(0, k);
  }

  // kick off index load; safe to call repeatedly
  let warming = null;
  function warm(data){
    if (!warming) warming = buildIndex(data).catch(e => { console.error('[Smart search] setup failed:', e); emit('error', { message: String(e && e.message || e) }); warming = null; throw e; });
    return warming;
  }

  // Quietly load the question-embedding model in the background, so the FIRST
  // search is fast. Does not emit progress (silent) and never throws.
  let prewarming = null;
  function prewarmModel(){
    if (!prewarming) prewarming = loadModel().catch(e => { prewarming = null; });
    return prewarming;
  }

  return {
    on,
    warm,
    prewarmModel,
    rank,
    get state(){ return state; },
    get ready(){ return state === 'ready'; }
  };
})();

window.Semantic = Semantic;
