/* Quran Assistant — PWA core
 * ACCURACY RULE: verse text is ALWAYS rendered verbatim from quran.json.
 * Nothing in this file generates, rewrites, or "fixes" scripture. It only
 * loads the data file and displays records from it. Keep it that way.
 */
'use strict';

let DATA = [];          // all ayah records
let BY_REF = {};        // "s:a" -> ayah
let BY_SURAH = {};      // surah_number -> [ayahs]
let SURAHS = [];        // [{num,name,arabic,meaning,type,count}]
let CONCEPTS = {};      // topic -> {match:[...], refs:[...]}
let READY = false;

const $ = (id) => document.getElementById(id);

// --- escape user/content text before inserting as HTML ---
function esc(s){
  return String(s).replace(/[&<>"']/g, c => (
    {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]
  ));
}

// --- build one verse card from a record (verse text taken verbatim) ---
function verseCard(a, highlight){
  const ref = esc(a.reference);
  const ar = esc(a.arabic);
  let tr = esc(a.translation);
  if (highlight){
    // highlight only within the already-escaped translation, safely
    const h = esc(highlight);
    try {
      const re = new RegExp('(' + h.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + ')','ig');
      tr = tr.replace(re, '<mark>$1</mark>');
    } catch(e){ /* leave tr as-is */ }
  }
  const div = document.createElement('div');
  div.className = 'card';
  div.innerHTML =
    '<span class="ref" data-ref="'+esc(a.surah_number+':'+a.ayah_number)+'">'+ref+'</span>'+
    '<p class="ar">'+ar+'</p>'+
    '<div class="divider"></div>'+
    '<p class="tr">'+tr+'</p>'+
    '<div class="sm"><span class="dot"></span>Rendered verbatim · Saheeh International</div>';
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
  let score = 0;
  for (const phrase of concept.match){
    const p = phrase.toLowerCase();
    if (q.toLowerCase().includes(p)) score += (p.includes(' ') ? 3 : 2); // phrase > word
    else {
      // partial word overlap (e.g. "stressed" vs "stress")
      for (const w of words){
        if (w.length>3 && (p.startsWith(w) || w.startsWith(p))) { score += 1; break; }
      }
    }
  }
  return score;
}

function runAsk(q){
  const box = $('ask-results'), meta = $('ask-meta');
  q = (q||'').trim();
  if (!q){ box.innerHTML=''; meta.textContent=''; return; }

  // rank concepts
  const ranked = Object.entries(CONCEPTS)
    .map(([name,c]) => ({ name, c, s: scoreConcept(q, c) }))
    .filter(x => x.s > 0)
    .sort((a,b)=>b.s-a.s);

  box.innerHTML='';
  if (!ranked.length){
    meta.textContent = 'No matching theme found.';
    box.innerHTML = '<p class="empty">Couldn\'t match that to a theme yet. Try words like <b>stressed</b>, <b>grateful</b>, <b>grief</b>, <b>guidance</b> — or use <b>Search</b> for a specific word.</p>';
    return;
  }

  const top = ranked.slice(0, 2); // best 1–2 themes
  meta.textContent = 'Theme' + (top.length>1?'s':'') + ': ' + top.map(t=>t.name).join(' · ');

  // gather unique refs in order, cap at ~6
  const seen = new Set(); const refs = [];
  for (const t of top){
    for (const r of t.c.refs){ if (!seen.has(r)){ seen.add(r); refs.push(r); } }
  }
  const frag = document.createDocumentFragment();
  refs.slice(0, 6).forEach(r => {
    const a = BY_REF[r];
    if (a) frag.appendChild(verseCard(a));
  });
  box.appendChild(frag);
}

function renderAskChips(){
  const box = $('ask-chips');
  if (!box) return;
  const examples = ['I feel stressed at work','I lost someone close','I want to be grateful','I feel lost and unsure','Money worries','I was treated unfairly'];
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

function runLookup(input){
  const box = $('lookup-result'), meta = $('lookup-meta');
  box.innerHTML=''; meta.textContent='';
  const p = parseRef(input);
  if (!p){ box.innerHTML = '<p class="empty">Couldn\'t read that reference. Try formats like <b>2:255</b> or <b>Al-Baqarah 255</b>.</p>'; return; }
  const a = (BY_SURAH[p.surah]||[]).find(x => x.ayah_number === p.ayah);
  if (!a){
    const sur = SURAHS.find(x=>x.num===p.surah);
    meta.textContent = sur ? ('Surah '+sur.num+' ('+sur.name+') has '+sur.count+' ayahs.') : 'Surah '+p.surah+' not found (valid range 1–114).';
    box.innerHTML = '<p class="empty">No ayah '+esc(p.surah)+':'+esc(p.ayah)+'.</p>';
    return;
  }
  box.appendChild(verseCard(a));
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

/* ---------------- TABS + wiring ---------------- */
function showView(v){
  document.querySelectorAll('.view').forEach(sec => sec.hidden = (sec.id !== 'view-'+v));
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.view===v)));
  if (v==='surahs' && $('surah-reader').innerHTML==='' && $('surah-list').children.length===0) renderSurahList();
}

function wire(){
  document.querySelectorAll('.tab').forEach(t => t.onclick = ()=>showView(t.dataset.view));

  $('ask-btn').onclick = ()=>runAsk($('ask-input').value);
  $('ask-input').addEventListener('keydown', e => { if (e.key==='Enter') runAsk(e.target.value); });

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
  $('ask-results').innerHTML = '<p class="empty">Loading the Quran…</p>';
  try{
    await load();
    renderAskChips();
    $('ask-results').innerHTML = '<p class="empty">Describe a situation above, or tap an example, to find relevant ayahs.</p>';
    $('search-results').innerHTML = '<p class="empty">Search '+DATA.length+' ayahs by any word in the translation.</p>';
  }catch(e){
    $('ask-results').innerHTML = '<p class="empty">Could not load the data file.</p>';
  }
})();
