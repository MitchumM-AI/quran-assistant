/* Quran Assistant — PWA core
 * ACCURACY RULE: verse text is ALWAYS rendered verbatim from quran.json.
 * Nothing in this file generates, rewrites, or "fixes" scripture. It only
 * loads the data file and displays records from it. Keep it that way.
 */
'use strict';

// The APK release this web build is paired with. Bump this whenever you build
// and publish a NEW APK to GitHub Releases, so installed apps on an older APK
// are told a shell update is available. (Web-only updates need no bump — they
// reach everyone automatically.)
const APK_RELEASE = 'v1.0.0';

let DATA = [];          // all ayah records
let BY_REF = {};        // "s:a" -> ayah
let BY_SURAH = {};      // surah_number -> [ayahs]
let SURAHS = [];        // [{num,name,arabic,meaning,type,count}]
let CONCEPTS = {};      // topic -> {match:[...], refs:[...]}
let FAMOUS = {};        // famous passage/du'a description -> {match:[...], refs:[...]}
let FAMOUS_COLLECTION = { groups: [] }; // curated "Famous" reading collection
let THEME_OF_REF = {};  // "s:a" -> theme name (for semantic "why" labels)
let ASK_STATE = null;   // { order:[refs], reasons:{}, shown:N } for "show more"
let ASK_SEQ = 0;        // latest runAsk request id; async results from older ids are dropped
let FLAG_NARRATIVE = new Set();  // narrative/dialogue verses (down-rank for comfort)
let FLAG_WARNING   = new Set();  // warning/punishment verses (down-rank for comfort)
let READY = false;

const $ = (id) => document.getElementById(id);

// --- escape user/content text before inserting as HTML ---
function esc(s){
  return String(s).replace(/[&<>"']/g, c => (
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]
  ));
}

// --- build one verse card from a record (verse text taken verbatim) ---
// neighbour ayah within the SAME surah (verbatim from data), or null at edges
function neighbourAyah(a, delta){
  return BY_REF[a.surah_number + ':' + (a.ayah_number + delta)] || null;
}
// render one context ayah (before/after) — verbatim, visibly secondary
function contextAyahHTML(a){
  if (!a) return '';
  return '<div class="ctx-ayah">'+
    '<span class="ctx-ref">'+esc(a.surah_number+':'+a.ayah_number)+'</span>'+
    '<p class="ctx-ar" lang="ar" dir="rtl">'+esc(a.arabic)+'</p>'+
    '<p class="ctx-tr">'+esc(a.translation)+'</p>'+
  '</div>';
}

// the matched verse itself — boxed, bold, labelled (verbatim)
function matchVerseHTML(a, highlight, primary){
  const ar = esc(a.arabic);
  let tr = esc(a.translation);
  if (highlight){
    const h = esc(highlight);
    try {
      const re = new RegExp('(' + h.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + ')','ig');
      tr = tr.replace(re, '<mark>$1</mark>');
    } catch(e){ /* leave tr as-is */ }
  }
  const label = primary ? '<div class="match-label">Most related to your question</div>' : '';
  const vref = esc(a.surah + ' · ' + a.surah_number + ':' + a.ayah_number);
  return '<div class="match-verse">'+
      label+
      '<div class="match-ref">'+vref+'</div>'+
      '<p class="ar">'+ar+'</p>'+
      '<div class="divider"></div>'+
      '<p class="tr">'+tr+'</p>'+
    '</div>';
}

// opts: { highlight, reason, context:true, primary:true }
function verseCard(a, highlight, reason, opts){
  opts = opts || {};
  const ref = esc(a.reference);
  const div = document.createElement('div');
  div.className = 'card' + (opts.primary ? ' card-primary' : '');
  // "Why this verse" relevance line — explains WHY the verse was chosen.
  const why = reason
    ? '<div class="why"><span class="why-ic">✦</span><span class="why-tx">'+reason+'</span></div>'
    : '';

  const matchHTML = matchVerseHTML(a, highlight, opts.primary);

  let body;
  if (opts.context){
    const before = neighbourAyah(a, -1), after = neighbourAyah(a, +1);
    if (before || after){
      // IN SEQUENCE: before → matched (boxed) → after, in reading order.
      // Collapsed: only the matched verse shows. Expanded: the surrounding
      // verses appear above and below it so it reads top-to-bottom.
      // context verses are shown BY DEFAULT (expanded) so nobody has to click.
      body =
        '<div class="seq">'+
          '<div class="seq-before">'+ (before ? contextAyahHTML(before) : '') +'</div>'+
          matchHTML+
          '<div class="seq-after">'+ (after ? contextAyahHTML(after) : '') +'</div>'+
        '</div>'+
        '<button type="button" class="ctx-toggle" aria-expanded="true">'+
          '<span class="ctx-ic">↕</span><span class="ctx-toggle-tx">Hide surrounding verses</span>'+
        '</button>';
    } else {
      body = matchHTML;
    }
  } else {
    body = matchHTML;
  }

  div.innerHTML =
    '<span class="ref" data-ref="'+esc(a.surah_number+':'+a.ayah_number)+'">'+ref+'</span>'+
    why+
    body+
    '<div class="sm"><span class="dot"></span>Rendered verbatim · Saheeh International</div>';

  // wire the context toggle (reveals before/after verses in sequence)
  const btn = div.querySelector('.ctx-toggle');
  if (btn){
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      const b = div.querySelector('.seq-before'), af = div.querySelector('.seq-after');
      if (b) b.hidden = open;
      if (af) af.hidden = open;
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      btn.querySelector('.ctx-toggle-tx').textContent = open
        ? 'Read in context (verses before & after)'
        : 'Hide surrounding verses';
    });
  }
  return div;
}

// --- load data once ---
async function load(){
  const res = await fetch('data/quran.json');
  DATA = await res.json();
  BY_SURAH = {};
  for (const a of DATA){
    (BY_SURAH[a.surah_number] = BY_SURAH[a.surah_number] || []).push(a);
  }
  SURAHS = Object.keys(BY_SURAH).map(n => {
    const list = BY_SURAH[n];
    const f = list[0];
    return { num:+n, name:f.surah, arabic:f.surah_arabic, meaning:f.surah_meaning,
             type:f.revelation_type, count:list.length };
  }).sort((a,b)=>a.num-b.num);
  BY_REF = {};
  for (const a of DATA) BY_REF[a.surah_number+':'+a.ayah_number] = a;
  try {
    const r = await fetch('concepts.json');
    CONCEPTS = await r.json();
  } catch(e){ CONCEPTS = {}; }
  // famous verses / du'as, findable by their story or description
  try {
    const r = await fetch('famous.json');
    FAMOUS = await r.json();
  } catch(e){ FAMOUS = {}; }
  // the curated "Famous" reading collection (grouped)
  try {
    const r = await fetch('famous-collection.json');
    FAMOUS_COLLECTION = await r.json();
  } catch(e){ FAMOUS_COLLECTION = { groups: [] }; }
  // map each verse ref -> the theme it belongs to (for semantic "why" labels)
  THEME_OF_REF = {};
  for (const [name, c] of Object.entries(CONCEPTS)){
    for (const ref of (c.refs||[])){ if (!THEME_OF_REF[ref]) THEME_OF_REF[ref] = name; }
  }
  // context flags: verses whose CONTEXT makes them wrong to serve as comfort
  // (narrative/dialogue, or warning/punishment). Used only to re-rank, never
  // to alter verse text. Best-effort — app works fine without it.
  try {
    const f = await fetch('context-flags.json');
    const flags = await f.json();
    FLAG_NARRATIVE = new Set(flags.narrative || []);
    FLAG_WARNING   = new Set(flags.warning   || []);
  } catch(e){ FLAG_NARRATIVE = new Set(); FLAG_WARNING = new Set(); }
  READY = true;
}

/* ---------------- ASK (concept matching) ----------------
 * The matching here only chooses WHICH verse references are relevant to the
 * user's situation. The verse TEXT is always rendered from the data (BY_REF),
 * never generated. This mirrors the on-device RAG design: a small model picks
 * references, the app renders scripture verbatim.
 */
function scoreConcept(q, concept){
  const words = q.toLowerCase().split(/[^a-z']+/).filter(Boolean);
  let score = 0; const hits = [];
  for (const phrase of concept.match){
    const p = phrase.toLowerCase();
    if (q.toLowerCase().includes(p)) { score += (p.includes(' ') ? 3 : 2); hits.push(phrase); }
    else {
      for (const w of words){
        if (w.length>3 && (p.startsWith(w) || w.startsWith(p))) { score += 1; hits.push(phrase); break; }
      }
    }
  }
  return { score, hits };
}

// --- render a list of "s:a" refs as verse cards (always verbatim) ---
// `reasons` (optional): map of ref -> short "why this matches" string.
// `cardOpts` (optional): { context, primary } passed to each verseCard.
function renderRefs(box, refList, cap, reasons, cardOpts){
  box.innerHTML='';
  const seen = new Set(); const frag = document.createDocumentFragment();
  let n = 0;
  for (const r of refList){
    if (seen.has(r)) continue; seen.add(r);
    const a = BY_REF[r];
    if (a){ frag.appendChild(verseCard(a, null, reasons ? reasons[r] : null, cardOpts)); if (++n >= (cap||6)) break; }
  }
  box.appendChild(frag);
}

// Ask results get the matched verse boxed/labelled + collapsible context.
const ASK_OPTS = { context: true, primary: true };

// Famous passages / du'as findable by story or description. Returns the best
// matching entry's refs + a label, or null. These are PINNED to the top of
// results because people search for them by name, not by their verse wording.
function famousMatch(q){
  const ql = ' ' + q.toLowerCase().replace(/[^a-z' ]+/g,' ') + ' ';
  let best = null, bestScore = 0;
  for (const [name, c] of Object.entries(FAMOUS)){
    let score = 0;
    for (const phrase of c.match){
      const p = phrase.toLowerCase();
      if (ql.includes(' ' + p + ' ') || ql.includes(p)) score += (p.includes(' ') ? 3 : 1);
    }
    if (score > bestScore){ bestScore = score; best = { name, refs: c.refs }; }
  }
  // require a reasonably strong signal (a multi-word phrase or 2+ cues)
  return bestScore >= 3 ? best : null;
}

// Render Ask results from ASK_STATE (famous-pinned + semantic), with "show more".
function renderAskResults(box){
  if (!ASK_STATE){ box.innerHTML=''; return; }
  const { order, reasons, shown } = ASK_STATE;
  const refs = order.slice(0, shown);
  renderRefs(box, refs, shown, reasons, ASK_OPTS);
  if (order.length > shown){
    const more = document.createElement('button');
    more.type = 'button'; more.className = 'show-more';
    more.textContent = 'Show more verses (' + (order.length - shown) + ' more)';
    more.addEventListener('click', () => { ASK_STATE.shown += 10; renderAskResults(box); });
    box.appendChild(more);
  }
}

// Title-case a theme name like "parenting & raising children" for display.
function themeLabel(name){ return name.replace(/\b\w/g, c => c.toUpperCase()); }

// Is the user seeking comfort / personal guidance (vs a factual lookup)?
// When true, we down-rank narrative & warning verses so a story-quote or a
// punishment verse isn't served as emotional comfort.
function isComfortQuery(q){
  const s = ' ' + q.toLowerCase() + ' ';
  const cues = ['feel','feeling','anxious','anxiety','worried','worry','scared','afraid',
    'fear','sad','sadness','depress','lonely','alone','grief','grieving','loss','lost',
    'hurt','pain','stress','overwhelm','struggl','suffer','hopeless','despair','angry',
    'guilt','ashamed','forgive','patien','hardship','difficult','cope','coping','deal with',
    'help me','how do i','how can i','going through','heartbroken','tired','exhausted',
    'comfort','peace','calm','ease','reassur','guidance','guide me','what should i do'];
  return cues.some(c => s.includes(c));
}

// --- concept-matcher result (instant keyword themes; always available) ---
// Returns names, ordered refs, and a per-ref reason explaining the match.
function conceptRefs(q){
  const ranked = Object.entries(CONCEPTS)
    .map(([name,c]) => ({ name, c, r: scoreConcept(q, c) }))
    .filter(x => x.r.score > 0)
    .sort((a,b)=>b.r.score-a.r.score);
  if (!ranked.length) return { names:[], refs:[], reasons:{} };
  const top = ranked.slice(0, 2);
  const refs = []; const reasons = {};
  for (const t of top){
    const terms = [...new Set(t.r.hits)].slice(0,3).join(', ');
    const reason = 'Relates to <b>' + esc(themeLabel(t.name)) + '</b>'
      + (terms ? ' — you mentioned <i>' + esc(terms) + '</i>' : '');
    for (const r of t.c.refs){ refs.push(r); if (!reasons[r]) reasons[r] = reason; }
  }
  return { names: top.map(t=>themeLabel(t.name)), refs, reasons };
}

// SMART (semantic) search preference — on by default, remembered per browser.
let SMART = (()=>{ try { return localStorage.getItem('smart') !== '0'; } catch(e){ return true; } })();

function runAsk(q){
  const mySeq = ++ASK_SEQ; // invalidate any earlier Ask request still running
  const box = $('ask-results'), meta = $('ask-meta');
  q = (q||'').trim();
  if (!q){ box.innerHTML=''; meta.textContent=''; return; }

  // A verse reference is not a question: show that exact verse via the same
  // code Look up uses, and skip the meaning search entirely.
  const parsed = parseRef(q);
  if (parsed){
    ASK_STATE = null;
    renderParsedRef(box, meta, parsed);
    return;
  }

  // Instant first paint from the concept matcher so the user never waits.
  const cm = conceptRefs(q);

  // If smart search is off, or unavailable, use the concept matcher alone.
  if (!SMART || !window.Semantic){
    if (!cm.refs.length){
      meta.textContent = 'No matching theme found.';
      box.innerHTML = '<p class="empty">Couldn\'t match that to a theme yet. Try describing the feeling or situation in a few words — or use <b>Search</b> for a specific word.</p>';
      return;
    }
    meta.textContent = 'Theme' + (cm.names.length>1?'s':'') + ': ' + cm.names.join(' · ');
    renderRefs(box, cm.refs, 5, cm.reasons, ASK_OPTS);
    return;
  }

  // Smart search ON. Show concept results immediately if we have them,
  // then upgrade to semantic ranking when the model/index are ready.
  if (cm.refs.length){
    meta.innerHTML = 'Theme' + (cm.names.length>1?'s':'') + ': ' + esc(cm.names.join(' · ')) +
      ' <span class="smart-note">· refining by meaning…</span>';
    renderRefs(box, cm.refs, 5, cm.reasons, ASK_OPTS);
  } else {
    meta.innerHTML = '<span class="smart-note">Understanding your question…</span>';
    box.innerHTML = '<p class="empty">Reading the meaning of your question…</p>';
  }

  const myQuery = q;
  // Re-ranking signals: boost the hand-vetted verses for any theme this query
  // touches, and (for comfort/guidance questions) down-rank narrative/dialogue
  // and warning/punishment verses so a story-quote isn't served as comfort.
  const boost = new Set(cm.refs);  // hand-vetted verses for the matched theme(s)
  const comfort = isComfortQuery(myQuery);
  const rankOpts = { boost, demote: FLAG_NARRATIVE, demote2: FLAG_WARNING, comfort };

  const famous = famousMatch(myQuery);

  Semantic.warm(DATA)
    .then(() => Semantic.rank(myQuery, 25, rankOpts))   // fetch extra for "show more"
    .then(results => {
      if (mySeq !== ASK_SEQ || $('ask-input').value.trim() !== myQuery) return; // superseded or user moved on
      const good = results.filter(r => (r.base != null ? r.base : r.score) >= 0.22);
      const ranked = (good.length ? good : results.slice(0,3));

      // Build the ordered ref list: famous-passage matches first (pinned),
      // then the semantic matches, de-duplicated.
      const reasons = {};
      const order = [];
      const seen = new Set();
      if (famous){
        for (const r of famous.refs){
          if (BY_REF[r] && !seen.has(r)){
            seen.add(r); order.push(r);
            reasons[r] = 'This is <b>' + esc(themeLabel(famous.name)) + '</b> <span class="why-sub">· a well-known passage matching your question</span>';
          }
        }
      }
      for (const r of ranked){
        if (seen.has(r.ref)) continue; seen.add(r.ref); order.push(r.ref);
        const theme = THEME_OF_REF[r.ref];
        const strength = r.score >= 0.45 ? 'Strongly matches' : r.score >= 0.33 ? 'Closely matches' : 'Relates to';
        reasons[r.ref] = theme
          ? strength + ' the meaning of your question <span class="why-sub">· theme: <b>'+esc(themeLabel(theme))+'</b></span>'
          : strength + ' the meaning of your question';
      }

      // keep the full list for "show more"; render the first 5
      ASK_STATE = { order, reasons, shown: 5 };
      meta.innerHTML = (famous ? 'Found a known passage, plus matches by meaning' : 'Top matches by meaning')
        + ' <span class="smart-note">· on-device, private</span>';
      renderAskResults(box);
    })
    .catch(() => {
      if (mySeq !== ASK_SEQ) return; // superseded — don't clobber a newer result
      // semantic failed — concept results (if any) already shown; otherwise fall back
      if (!cm.refs.length){
        meta.textContent = 'No matching theme found.';
        box.innerHTML = '<p class="empty">Couldn\'t match that yet. Try a few words about the feeling or situation.</p>';
      } else {
        meta.textContent = 'Theme' + (cm.names.length>1?'s':'') + ': ' + cm.names.join(' · ');
      }
    });
}

function renderAskChips(){
  const box = $('ask-chips');
  if (!box) return;
  const examples = [
    'What does the Quran say about the creation of the universe?',
    'What does the Quran say about the sun, moon and stars?',
    'How should I treat my parents?',
    'How do I find peace when I feel anxious?',
    'What does the Quran say about seeking knowledge?',
    'Why were we created?',
    'How can I be grateful to Allah?',
    'What does the Quran say about kindness to others?',
    'How do I stay patient through hardship?',
    'What does the Quran say about the Day of Judgement?'
  ];
  box.innerHTML='';
  examples.forEach(ex => {
    const b = document.createElement('button');
    b.className='chip'; b.textContent=ex;
    b.onclick = ()=>{ $('ask-input').value = ex; runAsk(ex); };
    box.appendChild(b);
  });
}

/* ---------------- SEARCH ---------------- */
function runSearch(q){
  const box = $('search-results'), meta = $('search-meta');
  q = q.trim();
  if (q.length < 2){ box.innerHTML=''; meta.textContent = q ? 'Type at least 2 characters.' : ''; return; }
  const needle = q.toLowerCase();
  const hits = [];
  for (const a of DATA){
    if (a.translation.toLowerCase().includes(needle)){ hits.push(a); if (hits.length>=100) break; }
  }
  meta.textContent = hits.length ? (hits.length>=100?'Showing first 100 matches':hits.length+' match'+(hits.length>1?'es':'')) : 'No matches.';
  box.innerHTML='';
  if (!hits.length){ box.innerHTML = '<p class="empty">No ayahs contain that word.</p>'; return; }
  const frag = document.createDocumentFragment();
  hits.forEach(a => frag.appendChild(verseCard(a, q)));
  box.appendChild(frag);
}

/* ---------------- LOOKUP ---------------- */
function parseRef(input){
  const s = input.trim();
  // 1) direct "surah:ayah"
  let m = s.match(/^\s*(\d{1,3})\s*[:.\s]\s*(\d{1,3})\s*$/);
  if (m) return { surah:+m[1], ayah:+m[2] };
  // 2) "Name number" or "Name surah:ayah"
  m = s.match(/^(.+?)\s+(\d{1,3})(?:[:.\s](\d{1,3}))?$/);
  if (m){
    const name = m[1].trim().toLowerCase();
    const sur = SURAHS.find(x => x.name.toLowerCase() === name
      || x.name.toLowerCase().replace(/[^a-z]/g,'') === name.replace(/[^a-z]/g,''));
    if (sur){
      if (m[3]) return { surah:sur.num, ayah:+m[3] };   // Name surah:ayah (rare)
      return { surah:sur.num, ayah:+m[2] };             // Name ayah
    }
  }
  // 3) lookup_keys fallback (exact-ish)
  const low = s.toLowerCase();
  const found = DATA.find(a => (a.lookup_keys||[]).some(k => k.toLowerCase() === low));
  if (found) return { surah:found.surah_number, ayah:found.ayah_number };
  return null;
}

// Render a parsed reference into box/meta — shared by Look up and Ask.
// `p` is a non-null { surah, ayah } from parseRef; a missing ayah is a
// "not found" result, never a reason to fall back to meaning search.
function renderParsedRef(box, meta, p){
  box.innerHTML=''; meta.textContent='';
  const a = (BY_SURAH[p.surah]||[]).find(x => x.ayah_number === p.ayah);
  if (!a){
    const sur = SURAHS.find(x=>x.num===p.surah);
    meta.textContent = sur ? ('Surah '+sur.num+' ('+sur.name+') has '+sur.count+' ayahs.') : 'Surah '+p.surah+' not found (valid range 1–114).';
    box.innerHTML = '<p class="empty">No ayah '+esc(p.surah)+':'+esc(p.ayah)+'.</p>';
    return;
  }
  box.appendChild(verseCard(a));
}

function runLookup(input){
  const box = $('lookup-result'), meta = $('lookup-meta');
  const p = parseRef(input);
  if (!p){ box.innerHTML = '<p class="empty">Couldn\'t read that reference. Try formats like <b>2:255</b> or <b>Al-Baqarah 255</b>.</p>'; meta.textContent=''; return; }
  renderParsedRef(box, meta, p);
}

/* ---------------- SURAHS ---------------- */
function renderSurahList(){
  const list = $('surah-list'), reader = $('surah-reader');
  reader.innerHTML='';
  list.innerHTML='';
  list.style.display='';
  const frag = document.createDocumentFragment();
  SURAHS.forEach(s => {
    const b = document.createElement('button');
    b.className='surah-chip';
    const arName = (BY_SURAH[s.num] && BY_SURAH[s.num][0] && BY_SURAH[s.num][0].surah_arabic) || '';
    b.innerHTML = '<div class="n">'+s.num+' · '+esc(s.type)+'</div>'+
      '<div class="nm-row"><span class="nm">'+esc(s.name)+'</span>'+
        (arName?'<span class="nm-ar" dir="rtl">'+esc(arName)+'</span>':'')+'</div>'+
      '<div class="mn">'+esc(s.meaning)+' · '+s.count+' ayahs</div>';
    b.onclick = ()=>openSurah(s.num);
    frag.appendChild(b);
  });
  list.appendChild(frag);
}

function openSurah(num){
  const list = $('surah-list'), reader = $('surah-reader');
  list.style.display='none';
  const s = SURAHS.find(x=>x.num===num);
  reader.innerHTML='';
  const back = document.createElement('button');
  back.className='back'; back.textContent='← All surahs';
  back.onclick = renderSurahList;
  reader.appendChild(back);
  const head = document.createElement('div');
  head.className='surah-head';
  head.innerHTML='<h2>'+s.num+'. '+esc(s.name)+'</h2>'+
    '<div class="sub">'+esc(s.meaning)+' · '+esc(s.type)+' · '+s.count+' ayahs</div>';
  reader.appendChild(head);
  const frag = document.createDocumentFragment();
  BY_SURAH[num].forEach(a => frag.appendChild(verseCard(a)));
  reader.appendChild(frag);
  reader.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ---------------- FAMOUS VERSES ---------------- */
function renderFamousList(){
  const list = $('famous-list'), reader = $('famous-reader');
  reader.innerHTML=''; list.innerHTML=''; list.style.display='';
  const frag = document.createDocumentFragment();
  (FAMOUS_COLLECTION.groups||[]).forEach(g => {
    const h = document.createElement('div'); h.className='famous-group-title'; h.textContent = g.title;
    frag.appendChild(h);
    const grid = document.createElement('div'); grid.className='famous-grid';
    (g.items||[]).forEach(it => {
      const b = document.createElement('button'); b.className='famous-chip';
      const range = it.refs ? (it.refs.length + ' verses')
        : (it.from===it.to ? (it.surah+':'+it.from) : (it.surah+':'+it.from+'–'+it.to));
      b.innerHTML = '<div class="fc-top"><span class="fc-name">'+esc(it.name)+'</span>'+
          (it.arabic?'<span class="fc-ar" dir="rtl">'+esc(it.arabic)+'</span>':'')+'</div>'+
        (it.note?'<div class="fc-note">'+esc(it.note)+'</div>':'')+
        '<div class="fc-ref">'+esc(range)+'</div>';
      b.onclick = ()=>openFamous(it);
      grid.appendChild(b);
    });
    frag.appendChild(grid);
  });
  list.appendChild(frag);
}

function openFamous(it){
  const list = $('famous-list'), reader = $('famous-reader');
  list.style.display='none';
  reader.innerHTML='';
  const back = document.createElement('button');
  back.className='back'; back.textContent='← All famous verses';
  back.onclick = renderFamousList;
  reader.appendChild(back);
  const head = document.createElement('div'); head.className='surah-head';
  const range = it.refs ? (it.refs.length + ' verses')
    : (it.from===it.to ? (it.surah+':'+it.from) : (it.surah+':'+it.from+'–'+it.to));
  head.innerHTML='<h2>'+esc(it.name)+'</h2>'+
    '<div class="sub">'+esc(range)+(it.note?' · '+esc(it.note):'')+'</div>';
  reader.appendChild(head);
  const frag = document.createDocumentFragment();
  if (it.refs){
    it.refs.forEach(r => { const a = BY_REF[r]; if (a) frag.appendChild(verseCard(a)); });
  } else {
    for (let ay=it.from; ay<=it.to; ay++){
      const a = BY_REF[it.surah+':'+ay];
      if (a) frag.appendChild(verseCard(a));
    }
  }
  reader.appendChild(frag);
  reader.scrollIntoView({behavior:'smooth',block:'start'});
}

/* ---------------- TABS + wiring ---------------- */
function showView(v){
  document.querySelectorAll('.view').forEach(sec => sec.hidden = (sec.id !== 'view-'+v));
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.view===v)));
  if (v==='surahs' && $('surah-reader').innerHTML==='' && $('surah-list').children.length===0) renderSurahList();
  if (v==='famous' && $('famous-reader').innerHTML==='' && $('famous-list').children.length===0) renderFamousList();
}

// Prominent, always-alive status panel for the one-time model setup.
function wireSemanticStatus(){
  if (!window.Semantic) return;
  const panel = $('smart-status');
  if (!panel) return;
  const elTitle = $('ss-title'), elMsg = $('ss-msg'), elPct = $('ss-pct'),
        elFill = $('ss-fill'), elHint = $('ss-hint');

  let heartbeat = null, startedAt = 0, lastActivity = 0, activePhase = '';

  const show = ()=>{ panel.hidden = false; };
  const setPct = (pct)=>{            // determinate
    panel.classList.remove('indeterminate');
    elFill.style.width = Math.max(2, Math.min(100, pct)) + '%';
    elPct.textContent = Math.round(pct) + '%';
  };
  const setIndeterminate = ()=>{     // no % available — show motion
    panel.classList.add('indeterminate');
    elPct.textContent = '';
  };

  // A ticking "elapsed" line so it's obviously working even if a download
  // callback goes quiet for a few seconds. Never looks frozen.
  function startHeartbeat(baseMsg){
    stopHeartbeat();
    startedAt = Date.now(); lastActivity = Date.now();
    heartbeat = setInterval(()=>{
      const secs = Math.round((Date.now()-startedAt)/1000);
      const quiet = (Date.now()-lastActivity) > 1500;
      elMsg.textContent = baseMsg + ' · ' + secs + 's' + (quiet ? ' · still working…' : '');
    }, 1000);
  }
  function stopHeartbeat(){ if (heartbeat){ clearInterval(heartbeat); heartbeat = null; } }

  Semantic.on((phase, d) => {
    lastActivity = Date.now();
    panel.classList.remove('done','error');

    switch(phase){
      case 'loading-index':
        show(); activePhase = phase;
        elTitle.textContent = 'Loading verse index';
        setIndeterminate();
        elHint.textContent = 'Loading the ready-made verse index — no indexing needed on your device.';
        startHeartbeat('Loading index');
        break;

      case 'loading-lib':
        show(); activePhase = phase;
        elTitle.textContent = 'Setting up Smart search';
        setIndeterminate();
        elHint.textContent = 'Getting the on-device engine ready — just this once. Nothing to do; it all stays private on your device.';
        startHeartbeat('Preparing the engine');
        break;

      case 'loading-model':
        show(); activePhase = phase;
        elTitle.textContent = 'Downloading the language model';
        elHint.textContent = 'A one-time download that then lives on your device and works offline. You can keep using the app while it finishes.';
        if (d.pct && d.pct > 0){ setPct(d.pct); startHeartbeatMsg('Downloading'); }
        else { setIndeterminate(); startHeartbeat('Downloading'); }
        break;

      case 'indexing': {
        show(); activePhase = phase;
        const pct = Math.round((d.done / d.total) * 100);
        elTitle.textContent = 'Preparing all 6,236 verses';
        elHint.textContent = 'Almost there — reading the meaning of every verse so your questions match instantly. This happens only once.';
        setPct(pct);
        startHeartbeatMsg(d.done.toLocaleString() + ' of ' + d.total.toLocaleString() + ' verses');
        break;
      }

      case 'model-ready':
        // The question-embedding model finished loading (first search). Show a
        // brief "ready" then dismiss — fixes the panel sticking at 100%.
        stopHeartbeat();
        show();
        panel.classList.add('done');
        panel.classList.remove('indeterminate');
        elTitle.textContent = 'Smart search is ready';
        elMsg.textContent = 'Finding the verses that match your question…';
        elPct.textContent = '';
        elFill.style.width = '100%';
        elHint.textContent = 'This was a one-time setup. From now on it is instant and works offline.';
        setTimeout(()=>{ panel.hidden = true; }, 3500);
        break;

      case 'ready':
        stopHeartbeat();
        if (d.cached){ panel.hidden = true; break; }
        show();
        panel.classList.add('done');
        panel.classList.remove('indeterminate');
        elTitle.textContent = 'Smart search is ready';
        elMsg.textContent = 'You can now ask anything in your own words.';
        elPct.textContent = '';
        elFill.style.width = '100%';
        elHint.textContent = 'This was a one-time setup. From now on it is instant and works offline.';
        setTimeout(()=>{ panel.hidden = true; }, 5000);
        break;

      case 'error':
        stopHeartbeat();
        show();
        panel.classList.add('error');
        panel.classList.remove('indeterminate');
        elTitle.textContent = 'Smart search unavailable';
        elMsg.textContent = 'Using fast keyword matching instead.';
        elPct.textContent = '';
        elFill.style.width = '100%';
        elHint.textContent = (d && d.message)
          ? (d.message + ' — the rest of the app still works offline.')
          : 'Check your connection and try again — the rest of the app still works offline.';
        setTimeout(()=>{ panel.hidden = true; }, 8000);
        break;
    }
  });

  // helper that keeps the current base message but refreshes the elapsed tick
  function startHeartbeatMsg(baseMsg){ startHeartbeat(baseMsg); }
}

// Light / dark theme toggle (default follows the system; choice is remembered).
function currentTheme(){
  const set = document.documentElement.getAttribute('data-theme');
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
function applyTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('theme', theme); } catch(e){}
  // keep the browser UI colour in step with the theme
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#0f6e56' : '#06352c');
  const btn = $('theme-toggle');
  if (btn) btn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
}
function wireTheme(){
  const btn = $('theme-toggle');
  if (!btn) return;
  applyTheme(currentTheme());
  btn.addEventListener('click', () => applyTheme(currentTheme() === 'light' ? 'dark' : 'light'));
}

// Show the "Add to Home Screen" hint only on iOS Safari, when not already
// installed, and only if the user hasn't dismissed it.
function wireIosInstall(){
  const banner = $('ios-install');
  if (!banner) return;
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS
  const isStandalone = window.navigator.standalone === true ||
    (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  let dismissed = false;
  try { dismissed = localStorage.getItem('ios-install-dismissed') === '1'; } catch(e){}
  if (isIOS && !isStandalone && !dismissed){
    banner.hidden = false;
  }
  const close = $('ib-close');
  if (close) close.addEventListener('click', () => {
    banner.hidden = true;
    try { localStorage.setItem('ios-install-dismissed', '1'); } catch(e){}
  });
}

// Compare two "v1.2.3" version strings. Returns true if `a` is newer than `b`.
function versionNewer(a, b){
  const pa = String(a).replace(/^v/,'').split('.').map(n=>parseInt(n,10)||0);
  const pb = String(b).replace(/^v/,'').split('.').map(n=>parseInt(n,10)||0);
  for (let i=0;i<Math.max(pa.length,pb.length);i++){
    if ((pa[i]||0) > (pb[i]||0)) return true;
    if ((pa[i]||0) < (pb[i]||0)) return false;
  }
  return false;
}

// Only inside the installed Android app, check if a newer APK was released and,
// if so, show a gentle "update available" banner linking to the download.
function wireAppUpdateCheck(){
  const banner = $('app-update');
  if (!banner) return;
  // Only relevant to the installed Android app (TWA), not the browser/iOS PWA.
  const isAndroidApp = document.referrer.startsWith('android-app://') ||
    (window.matchMedia && matchMedia('(display-mode: standalone)').matches &&
     /Android/.test(navigator.userAgent||''));
  if (!isAndroidApp) return;
  let dismissed = '';
  try { dismissed = localStorage.getItem('update-dismissed') || ''; } catch(e){}
  // ask GitHub for the latest release (best-effort; silent on any failure)
  fetch('https://api.github.com/repos/MitchumM-AI/quran-assistant/releases/latest', { headers: { 'Accept':'application/vnd.github+json' } })
    .then(r => r.ok ? r.json() : null)
    .then(rel => {
      if (!rel || !rel.tag_name) return;
      const latest = rel.tag_name;
      if (versionNewer(latest, APK_RELEASE) && dismissed !== latest){
        const link = $('au-link');
        if (link) link.href = rel.html_url || 'https://github.com/MitchumM-AI/quran-assistant/releases/latest';
        const ver = $('au-ver'); if (ver) ver.textContent = latest;
        banner.hidden = false;
        const close = $('au-close');
        if (close) close.addEventListener('click', () => {
          banner.hidden = true;
          try { localStorage.setItem('update-dismissed', latest); } catch(e){}
        });
      }
    })
    .catch(()=>{});
}

function wire(){
  document.querySelectorAll('.tab').forEach(t => t.onclick = ()=>showView(t.dataset.view));
  wireTheme();
  wireIosInstall();
  wireAppUpdateCheck();

  $('ask-btn').onclick = ()=>runAsk($('ask-input').value);
  $('ask-input').addEventListener('keydown', e => { if (e.key==='Enter') runAsk(e.target.value); });

  // Smart-search toggle
  const tg = $('smart-toggle');
  if (tg){
    tg.checked = SMART;
    tg.addEventListener('change', () => {
      SMART = tg.checked;
      try { localStorage.setItem('smart', SMART ? '1' : '0'); } catch(e){}
      if (SMART && window.Semantic) Semantic.warm(DATA).catch(()=>{});
      const q = $('ask-input').value.trim();
      if (q) runAsk(q);
    });
  }
  wireSemanticStatus();

  let tmr;
  $('search-input').addEventListener('input', e => {
    clearTimeout(tmr); const v=e.target.value;
    tmr = setTimeout(()=>runSearch(v), 120);
  });

  $('lookup-btn').onclick = ()=>runLookup($('lookup-input').value);
  $('lookup-input').addEventListener('keydown', e => { if (e.key==='Enter') runLookup(e.target.value); });

  // tapping a verse reference anywhere jumps to lookup
  document.addEventListener('click', e => {
    const r = e.target.closest('.ref[data-ref]');
    if (!r) return;
    showView('lookup');
    $('lookup-input').value = r.dataset.ref;
    runLookup(r.dataset.ref);
  });
}

(async function init(){
  wire();
  // Open a specific tab when launched from a home-screen shortcut (?tab=…)
  try {
    const tab = new URLSearchParams(location.search).get('tab');
    if (['ask','famous','search','lookup','surahs'].includes(tab)) showView(tab);
  } catch(e){}
  $('ask-results').innerHTML = '<p class="empty">Loading the Quran…</p>';
  try{
    await load();
    renderAskChips();
    $('ask-results').innerHTML = '<p class="empty hint">Type a question in your own words, or tap one of the examples above. You\'ll get the <b>ayahs most relevant</b> to what you asked.</p>';
    $('search-results').innerHTML = '<p class="empty hint">Search all '+DATA.length.toLocaleString()+' ayahs by any word in the translation — e.g. <b>mercy</b>, <b>patience</b>, <b>orphans</b>.</p>';
    // Warm the semantic engine in the background so "Ask" is ready by meaning.
    // (Downloads a small model once, then caches it. Verse text is never generated.)
    if (SMART && window.Semantic){
      if ('requestIdleCallback' in window) requestIdleCallback(()=>Semantic.warm(DATA).catch(()=>{}));
      else setTimeout(()=>Semantic.warm(DATA).catch(()=>{}), 1500);
    }
  }catch(e){
    $('ask-results').innerHTML = '<p class="empty">Could not load the data file.</p>';
  }
})();
