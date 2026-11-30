const SVGA='width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const IC={x:`<svg ${SVGA}><path d="M6 6l12 12M18 6L6 18"/></svg>`,star:`<svg ${SVGA}><path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>`,ext:`<svg ${SVGA}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>`,clip:`<svg ${SVGA}><path d="M20 11.5l-8.1 8.1a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/></svg>`,search:`<svg ${SVGA}><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`};
const noEmoji=t=>String(t).replace(/[\p{Extended_Pictographic}\u2B06\u25D0\uFE0F]/gu,'').replace(/\s{2,}/g,' ').trim();
// yrko — fungerende prototype (ingen server nødvendig). Data lagres i localStorage.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const app = $('#app');
const store = {
  get: (k, d) => { try { const v = localStorage.getItem('yrko.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => localStorage.setItem('yrko.' + k, JSON.stringify(v)),
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const co = id => COMPANIES.find(c => c.id === id);
const lineName = id => LINES.find(l => l.id === id)?.name || '';
const areaName = id => AREAS.find(a => a.id === id)?.name || '';
const pics = c => [1, 2, 3, 4].map(i => `img/${c.id}-${i}.jpg`);
const photo = (c, i = 0) => `var(--bg3) url('${pics(c)[i % 4]}') center/cover no-repeat`;
const logoBg = h => `hsl(${h} 38% 38%)`;
const grad = (h, i = 0) => `linear-gradient(${135 + i * 40}deg, hsl(${h + i * 18} 70% 55%), hsl(${h + 40 + i * 12} 75% 35%))`;
const initials = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200); }
function go(h) { location.hash = h; }

// ---------- tema ----------
function setTheme(t) { document.documentElement.dataset.theme = t; store.set('theme', t); }
setTheme(store.get('theme', 'dark'));
$('#themeBtn').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; setTheme(t); toast(t === 'dark' ? 'Mørk modus' : 'Lys modus'); };

// ---------- lagrede / faner ----------
const saved = () => store.get('saved', []);
function toggleSave(id) {
  const s = saved(); const i = s.indexOf(id);
  i < 0 ? s.push(id) : s.splice(i, 1); store.set('saved', s);
  toast(i < 0 ? `${co(id).name} lagret` : `Fjernet fra lagrede`);
  return i < 0;
}
function openTab(id) { const t = store.get('tabs', []); if (!t.includes(id)) { t.push(id); store.set('tabs', t.slice(-6)); } }
function renderTabs(cur) {
  const t = store.get('tabs', []).filter(co), el = $('#tabs');
  el.hidden = !t.length;
  el.innerHTML = t.map(id => `<a class="tab ${id === cur ? 'on' : ''}" href="#/bedrift/${id}">${esc(co(id).name)}<button data-close="${id}" title="Lukk fane">${IC.x}</button></a>`).join('')
    + (t.length > 1 ? `<button class="link" style="font-size:13px;margin-left:8px" data-closeall>Lukk alle</button>` : '');
  el.onclick = e => {
    const c = e.target.closest('[data-close]'), all = e.target.closest('[data-closeall]');
    if (c) { e.preventDefault(); const id = c.dataset.close; store.set('tabs', t.filter(x => x !== id)); if (id === cur) go('#/utforsk'); else renderTabs(cur); }
    if (all) { store.set('tabs', []); cur ? go('#/utforsk') : renderTabs(); }
  };
}

// ---------- reisetid (Entur) ----------
const OSLO_S = { name: 'Oslo S', lat: 59.9111, lon: 10.7528 };
const ET = { 'ET-Client-Name': 'yrko-prototype' };
function km(a, b) { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); }
const estimate = (a, b) => Math.round(8 + km(a, b) * 2.4);
async function geocode(text) {
  const r = await fetch(`https://api.entur.io/geocoder/v1/autocomplete?text=${encodeURIComponent(text)}&size=1&lang=no`, { headers: ET });
  const f = (await r.json()).features?.[0]; if (!f) throw new Error('fant ikke');
  return { name: f.properties.label, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] };
}
async function trip(from, to) {
  const q = `{trip(from:{coordinates:{latitude:${from.lat},longitude:${from.lon}}},to:{coordinates:{latitude:${to.lat},longitude:${to.lon}}},numTripPatterns:3){tripPatterns{duration legs{mode line{publicCode}}}}}`;
  const r = await fetch('https://api.entur.io/journey-planner/v3/graphql', { method: 'POST', headers: { ...ET, 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q }) });
  const p = (await r.json()).data.trip.tripPatterns; if (!p.length) throw new Error('ingen reise');
  return p.map(x => ({ min: Math.round(x.duration / 60), legs: x.legs.filter(l => l.mode !== 'foot').map(l => ({ mode: l.mode, code: l.line?.publicCode || '' })) }));
}
const fromPlace = () => store.get('from', OSLO_S);
const LEGC = { metro: '#E8541E', tram: '#0B91EF', bus: '#E60000', rail: '#003087', water: '#0097A7' };
const LEGN = { metro: 'T', tram: 'Trikk', bus: 'Buss', rail: 'Tog', water: 'Båt' };

// ---------- søk ----------
function matches(c, q) { q = q.toLowerCase().trim(); if (!q) return true;
  return [c.name, lineName(c.line), areaName(c.area), c.address, ...c.tags].join(' ').toLowerCase().includes(q); }
function searchBox(val = '', big) {
  return `<form class="search" id="sForm" ${big ? '' : 'style="flex:1"'}>
    <span class="dim" style="display:grid">${IC.search}</span>
    <input id="sInput" autocomplete="off" value="${esc(val)}" placeholder="Søk på bedrift, yrke eller sted …">
    <button class="btn primary sm" style="height:40px">Søk</button>
    <div class="sugg card" id="sugg" hidden></div></form>`;
}
function bindSearch(onSubmit) {
  const f = $('#sForm'), i = $('#sInput'), s = $('#sugg'); let hl = -1;
  const show = () => {
    const q = i.value.trim(); if (!q) { s.hidden = true; return; }
    const r = COMPANIES.filter(c => matches(c, q)).slice(0, 5);
    s.innerHTML = r.length ? r.map(c => `<a href="#/bedrift/${c.id}"><span>${esc(c.name)}</span><span class="dim">${esc(lineName(c.line).split(' ')[0])} · ${esc(areaName(c.area))}</span></a>`).join('')
      : `<p class="dim" style="padding:10px 14px">Ingen treff på «${esc(q)}»</p>`;
    s.hidden = false; hl = -1;
  };
  i.oninput = show; i.onfocus = show;
  i.onkeydown = e => { const a = $$('a', s); if (!a.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hl = (hl + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a.forEach((x, k) => x.classList.toggle('hl', k === hl)); }
    if (e.key === 'Enter' && hl >= 0) { e.preventDefault(); a[hl].click(); }
    if (e.key === 'Escape') s.hidden = true; };
  document.addEventListener('click', e => { if (!f.contains(e.target)) s.hidden = true; }, { once: false });
  f.onsubmit = e => { e.preventDefault(); s.hidden = true; onSubmit(i.value.trim()); };
}

// ---------- kort ----------
function card(c) {
  const on = saved().includes(c.id);
  return `<article class="card co" data-id="${c.id}">
    <div class="ph" style="background:${photo(c)}">
      <a class="ext" href="#/bedrift/${c.id}" target="_blank" title="Åpne i ny fane">Ny fane ${IC.ext}</a>
      <button class="save ${on ? 'on' : ''}" data-save="${c.id}" title="Lagre">${IC.star}</button></div>
    <div class="body"><span class="chip acc" style="align-self:start">${esc(lineName(c.line))}</span>
      <h3>${esc(c.name)}</h3><p class="dim">${esc(c.address)}</p>
      <div class="meta"><span>${esc(areaName(c.area))}</span><span>~${estimate(fromPlace(), c)} min reise</span><span>${c.spots} ${c.spots === 1 ? 'plass' : 'plasser'}</span></div></div></article>`;
}
function bindCards(root) {
  root.onclick = e => {
    const s = e.target.closest('[data-save]');
    if (s) { e.stopPropagation(); const on = toggleSave(s.dataset.save); s.classList.toggle('on', on);  return; }
    if (e.target.closest('.ext')) return;
    const c = e.target.closest('.co'); if (c) go('#/bedrift/' + c.dataset.id);
  };
}

// ---------- Hjem ----------
const SLIDES = [
  ['Elektriker', 'Nordlys Elektro har 3 ledige plasser i Groruddalen.'],
  ['IT-utvikler', 'Se reisetid med Ruter fra der du bor.'],
  ['Tømrer', 'Last opp CV én gang – send til alle bedrifter.'],
  ['Kokk', 'Chat direkte med bedriften, uten e-post.'],
  ['Frisør', 'Velg linje og bydel fra listen. Ferdig.']];
let showTimer = null;
function heroShow() {
  const txt = $('#showTxt'), bar = $('#showBar'); if (!txt) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  bar.innerHTML = SLIDES.map(() => '<i></i>').join('');
  let i = 0;
  const show = n => {
    txt.querySelector('.word').textContent = SLIDES[n][0]; txt.querySelector('.cap').textContent = SLIDES[n][1];
    [...bar.children].forEach((b, k) => { b.className = k < n ? 'done' : k === n ? 'on' : ''; });
  };
  show(0); if (reduce) return;
  showTimer = setInterval(() => {
    if (!document.body.contains(txt)) return clearInterval(showTimer);
    txt.classList.add('swap');
    setTimeout(() => { i = (i + 1) % SLIDES.length; show(i); txt.classList.remove('swap'); }, 350);
  }, 3200);
}
function home() {
  const name = store.get('profile', {}).name;
  const top = [...COMPANIES].sort((a, b) => b.spots - a.spots).slice(0, 3);
  const total = COMPANIES.reduce((s, c) => s + c.spots, 0);
  app.innerHTML = `
  <section class="hero">
    <div><p class="eyebrow">${name ? 'Hei, ' + esc(name.split(' ')[0]) : 'Læreplass i Oslo og omegn'}</p>
      <h1>Finn læreplassen<br>som passer <span class="acc">deg</span>.</h1>
      <p class="lead">Søk blant bedrifter, se hvor lang tid det tar å reise dit, og send søknad med CV – alt på ett sted.</p>
      <div id="tour-search">${searchBox('', true)}</div>
      <p class="dim" style="margin-top:12px">Populært: ${['Elektriker', 'IT-drift', 'Tømrer', 'Kokk'].map(t => `<a class="link" href="#/utforsk?q=${t}">${t}</a>`).join(' · ')}</p></div>
    <div class="hero-show" id="heroShow"><div><span class="lbl">Finn læreplass som</span>
      <span class="swapme" id="showTxt"><b class="word"></b><span class="cap"></span></span></div>
      <div class="show-bar" id="showBar"></div></div>
  </section>
  <div class="stats">
    <div class="card stat"><b>${COMPANIES.length}</b><span class="muted">bedrifter</span></div>
    <div class="card stat"><b>${total}</b><span class="muted">ledige læreplasser</span></div>
    <div class="card stat"><b>1. feb</b><span class="muted">vanligste søknadsfrist</span></div></div>
  <div class="sec-head"><h2>Slik fungerer yrko</h2><button class="link" data-tour>Vis tutorial</button></div>
  <div class="steps">
    <div class="card step"><i>1</i><h3>Velg linje og område</h3><p class="muted">Velg utdanningsprogram og bydel fra listen – ingen lange filtre.</p></div>
    <div class="card step"><i>2</i><h3>Utforsk bedrifter</h3><p class="muted">Se bilder, adresse og reisetid med Ruter fra der du bor.</p></div>
    <div class="card step"><i>3</i><h3>Send CV og chat</h3><p class="muted">Last opp CV én gang og snakk direkte med bedriften.</p></div></div>
  <div class="sec-head"><h2>Flest ledige plasser</h2><a class="link" href="#/utforsk">Se alle</a></div>
  <div class="results" id="top">${top.map(card).join('')}</div>
  <div class="sec-head" style="margin-top:48px"><h2>Nyttig å vite</h2></div>
  <div class="tips">
    <div class="card tip-card"><span class="ic">01</span><div><h3>Søknadsfrist 1. februar</h3><p class="muted">De fleste fylker har frist 1. februar for å søke læreplass via Vigo.</p></div></div>
    <div class="card tip-card"><span class="ic">02</span><div><h3>Skriv en god søknad</h3><p class="muted">Fortell hvorfor du vil jobbe akkurat der. Kort og ærlig er best.</p></div></div>
    <div class="card tip-card"><span class="ic">03</span><div><h3>Ta kontakt tidlig</h3><p class="muted">Send en melding før fristen – mange bedrifter liker engasjerte søkere.</p></div></div>
    <div class="card tip-card"><span class="ic">04</span><div><h3>Lærlinglønn</h3><p class="muted">Du får lønn fra første dag, vanligvis 30–80 % av fagarbeiderlønn.</p></div></div></div>`;
  heroShow();
  bindSearch(q => go('#/utforsk?q=' + encodeURIComponent(q)));
  bindCards($('#top'));
}

// ---------- Utforsk ----------
function utforsk(params) {
  let q = params.get('q') || '', line = params.get('line') || '', area = params.get('area') || '', sort = params.get('sort') || 'tid', onlySaved = params.get('saved') === '1';
  app.innerHTML = `<p class="eyebrow">Utforsk</p><h1 style="font-size:36px">Bedrifter med læreplass</h1>
    <div class="bar" id="tour-filter">${searchBox(q)}</div>
    <div class="bar" style="margin-top:-10px">
      <select class="select" id="fLine"><option value="">Alle linjer</option>${LINES.map(l => `<option value="${l.id}" ${l.id === line ? 'selected' : ''}>${l.name}</option>`).join('')}</select>
      <select class="select" id="fArea"><option value="">Alle områder</option>${AREAS.map(a => `<option value="${a.id}" ${a.id === area ? 'selected' : ''}>${a.name}</option>`).join('')}</select>
      <button class="btn ${onlySaved ? 'on' : ''}" id="fSaved">Lagrede</button>
      <span style="flex:1"></span>
      <select class="select" id="fSort"><option value="tid">Kortest reisetid</option><option value="plasser">Flest plasser</option><option value="navn">Navn A–Å</option></select></div>
    <p class="dim" id="count" style="margin-bottom:14px"></p><div class="results" id="res"></div>`;
  $('#fSort').value = sort;
  const sync = () => { const p = new URLSearchParams(); q && p.set('q', q); line && p.set('line', line); area && p.set('area', area); sort !== 'tid' && p.set('sort', sort); onlySaved && p.set('saved', '1');
    history.replaceState(null, '', '#/utforsk' + (p.toString() ? '?' + p : '')); };
  const draw = () => {
    const f = fromPlace();
    let r = COMPANIES.filter(c => matches(c, q) && (!line || c.line === line) && (!area || c.area === area) && (!onlySaved || saved().includes(c.id)));
    r.sort(sort === 'navn' ? (a, b) => a.name.localeCompare(b.name, 'no') : sort === 'plasser' ? (a, b) => b.spots - a.spots : (a, b) => estimate(f, a) - estimate(f, b));
    $('#count').innerHTML = `${r.length} bedrifter · reisetid fra <b>${esc(f.name)}</b> (<a class="link" href="#/profil">endre</a>)` + (q || line || area || onlySaved ? ` · <button class="link" id="reset">Nullstill</button>` : '');
    $('#res').innerHTML = r.length ? r.map(card).join('') : `<div class="empty card" style="grid-column:1/-1"><h3>Ingen treff</h3><p>Prøv et annet søk eller område.</p></div>`;
    $('#reset') && ($('#reset').onclick = () => go('#/utforsk'));
    sync();
  };
  bindSearch(v => { q = v; draw(); });
  $('#sInput').addEventListener('input', e => { q = e.target.value; draw(); });
  $('#fLine').onchange = e => { line = e.target.value; draw(); };
  $('#fArea').onchange = e => { area = e.target.value; draw(); };
  $('#fSort').onchange = e => { sort = e.target.value; draw(); };
  $('#fSaved').onclick = e => { onlySaved = !onlySaved; e.currentTarget.classList.toggle('on', onlySaved); draw(); };
  bindCards($('#res'));
  draw();
}

// ---------- meldinger (data) ----------
let curThread = null, chatView = null;
function seedChats() {
  const now = Date.now(), a = COMPANIES[0], b = COMPANIES[2];
  const c = { [a.id]: [{ me: false, t: `Hei! Takk for at du så på ${a.name}. Har du spørsmål om læreplassen?`, at: now - 36e5 * 5 }],
    [b.id]: [{ me: true, t: 'Hei, har dere fortsatt ledige plasser?', at: now - 864e5 }, { me: false, t: 'Ja, vi har! Send gjerne søknad før fristen.', at: now - 8e7 }] };
  store.set('chats', c); store.set('unread', { [a.id]: 1 }); return c;
}
const chats = () => store.get('chats', null) ?? seedChats();
const REPLIES = ['Takk for meldingen! Vi ser på det og svarer snart.', 'Hyggelig å høre fra deg! Kan du komme på en uformell prat neste uke?', 'Flott, vi har mottatt det. Har du spørsmål om arbeidsdagen hos oss?', 'Så bra! Hvilke dager passer det for deg å komme innom?'];
function send(id, t) { const c = chats(); (c[id] ||= []).push({ me: true, t, at: Date.now() }); store.set('chats', c); setTimeout(() => reply(id), 1800); }
function reply(id) {
  const c = chats(); (c[id] ||= []).push({ me: false, t: REPLIES[Math.floor(Math.random() * REPLIES.length)], at: Date.now() }); store.set('chats', c);
  if (!(chatView && curThread === id)) { const u = store.get('unread', {}); u[id] = (u[id] || 0) + 1; store.set('unread', u); toast(`Ny melding fra ${co(id).name}`); }
  updateBadge(); chatView?.();
}
function updateBadge() { const n = Object.values(store.get('unread', {})).reduce((s, x) => s + x, 0), b = $('#unread'); if (b) { b.textContent = n; b.hidden = !n; } }
const fmt = at => { const d = new Date(at), today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString('no', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('no', { day: 'numeric', month: 'short' }); };
const lastAt = a => a?.length ? a[a.length - 1].at : Date.now();

// ---------- Bedrift ----------
const PHOTOS = ['Arbeidsplassen', 'Teamet', 'Verkstedet', 'Lærlinger i arbeid'];
const cap = c => (typeof PHOTO_CAPS !== 'undefined' && PHOTO_CAPS[c.id]) || PHOTOS;
async function loadTrips(c) {
  const el = $('#trips'), f = fromPlace(); if (!el) return;
  el.innerHTML = '<p class="dim">Henter reiser fra Entur …</p>';
  try {
    const t = await trip(f, c);
    el.innerHTML = t.map(x => `<div class="trip"><b>${x.min} min</b><div class="legs">${x.legs.length ? x.legs.map(l => `<span class="leg" style="background:${LEGC[l.mode] || '#666'};color:#fff">${LEGN[l.mode] || l.mode} ${esc(l.code)}</span>`).join('') : '<span class="dim">Gå</span>'}</div></div>`).join('')
      + `<p class="dim" style="font-size:12px;margin-top:8px">Sanntid fra Entur · fra ${esc(f.name)}</p>`;
  } catch {
    el.innerHTML = `<div class="trip"><b>~${estimate(f, c)} min</b><span class="dim">estimert med kollektiv</span></div><p class="dim" style="font-size:12px;margin-top:8px">Fikk ikke kontakt med Entur – viser estimat fra ${esc(f.name)}.</p>`;
  }
}
function lightbox(c, i) {
  const lb = $('#lightbox'), n = PHOTOS.length;
  const go = d => { i = (i + d + n) % n; draw(); };
  const draw = () => { lb.innerHTML = `<button class="lb-x" aria-label="Lukk">✕</button><button class="lb-nav prev" aria-label="Forrige bilde">‹</button><div class="lb-img" style="background:${photo(c, i)}"><span class="cap">${cap(c)[i]} · ${i + 1}/${n}</span></div><button class="lb-nav next" aria-label="Neste bilde">›</button>`; };
  const close = () => { lb.hidden = true; document.removeEventListener('keydown', k); };
  draw(); lb.hidden = false;
  lb.onclick = e => { const t = e.target.closest('button'); if (t?.classList.contains('prev')) return go(-1); if (t?.classList.contains('next')) return go(1); if (e.target.closest('.lb-img')) return go(1); close(); };
  const k = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  document.addEventListener('keydown', k);
}
function bedrift(id) {
  const c = co(id);
  if (!c) { app.innerHTML = `<div class="empty card"><h3>Fant ikke bedriften</h3><p><a class="link" href="#/utforsk">Tilbake til Utforsk</a></p></div>`; return; }
  openTab(id); renderTabs(id); document.title = c.name + ' · yrko';
  const on = saved().includes(id), applied = store.get('applied', []).includes(id), f = fromPlace();
  const d = 0.012, map = `https://www.openstreetmap.org/export/embed.html?bbox=${c.lon - d},${c.lat - d / 2},${c.lon + d},${c.lat + d / 2}&layer=mapnik&marker=${c.lat},${c.lon}`;
  app.innerHTML = `
  <a class="back link" href="#/utforsk">Tilbake til Utforsk</a>
  <div class="co-hero" data-ph="0" style="background:${photo(c)};cursor:zoom-in"></div>
  <div class="co-head">
    <div class="co-logo" style="background:${logoBg(c.hue)}">${initials(c.name)}</div>
    <div style="flex:1"><span class="chip acc">${esc(lineName(c.line))}</span><h1 style="font-size:34px;margin-top:6px">${esc(c.name)}</h1>
      <p class="muted">${esc(c.address)} · ${esc(areaName(c.area))}</p></div>
    <div class="actions">
      <button class="btn" id="bSave" title="Lagre bedrift">${on ? 'Lagret' : 'Lagre'}</button>
      <button class="btn" id="bMsg">Send melding</button>
      <button class="btn primary" id="bApply" ${applied ? 'disabled' : ''}>${applied ? 'Søknad sendt' : 'Søk læreplass'}</button></div></div>
  <div class="co-grid">
    <div>
      <h2>Om bedriften</h2><p class="lead" style="margin-top:8px">${esc(c.about)}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:14px 0">${c.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
      <div class="facts">
        <div class="card"><span class="dim">${c.spots === 1 ? 'Ledig plass' : 'Ledige plasser'}</span><b>${c.spots}</b></div>
        <div class="card"><span class="dim">Ansatte</span><b>${c.employees}</b></div>
        <div class="card"><span class="dim">Søknadsfrist</span><b>${esc(c.deadline)}</b></div></div>
      <h2 style="margin-top:28px">Bilder</h2>
      <div class="gallery">${cap(c).map((p, i) => `<button class="ph" data-ph="${i}" style="background:${photo(c, i)}" title="${p}"><span>${p}</span></button>`).join('')}</div></div>
    <aside>
      <div class="card travel" id="tour-travel"><h3>Reisetid med Ruter</h3>
        <form class="from" id="fromForm"><input class="inp" id="fromIn" value="${esc(f.name)}" placeholder="Fra adresse …"><button class="btn sm">Beregn</button></form>
        <div id="trips"></div>
        <a class="link" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${f.lat},${f.lon}&destination=${c.lat},${c.lon}&travelmode=transit">Åpne reiseplan ${IC.ext}</a></div>
      <div class="card map" style="margin-top:16px;overflow:hidden"><iframe title="Kart" src="${map}" style="width:100%;height:220px;border:0;display:block" loading="lazy"></iframe></div>
    </aside></div>`;
  loadTrips(c);
  $$('[data-ph]').forEach(el => el.onclick = () => lightbox(c, +el.dataset.ph));
  $('#bSave').onclick = e => { const s = toggleSave(id); e.currentTarget.textContent = s ? 'Lagret' : 'Lagre'; };
  $('#bMsg').onclick = () => go('#/meldinger?to=' + id);
  $('#bApply').onclick = e => {
    const cv = store.get('cv');
    if (!cv) { toast('Last opp CV først – sender deg til Profil'); setTimeout(() => go('#/profil'), 900); return; }
    const a = store.get('applied', []); a.push(id); store.set('applied', a);
    send(id, `Hei! Jeg søker læreplass hos dere. CV vedlagt: ${cv.name}`);
    e.currentTarget.disabled = true; e.currentTarget.textContent = 'Søknad sendt'; toast('Søknad sendt til ' + c.name);
  };
  $('#fromForm').onsubmit = async e => {
    e.preventDefault(); const v = $('#fromIn').value.trim(); if (!v) return;
    try { store.set('from', await geocode(v)); }
    catch { const a = AREAS.find(x => x.name.toLowerCase().includes(v.toLowerCase())); if (!a) { toast('Fant ikke adressen'); return; } store.set('from', { name: a.name, lat: a.lat, lon: a.lon }); }
    $('#fromIn').value = fromPlace().name; loadTrips(c); toast('Reisetid oppdatert');
  };
}

// ---------- Meldinger ----------
function meldinger(params) {
  const want = co(params.get('to')) ? params.get('to') : null;
  const ids = () => { const k = Object.keys(chats()).filter(co); if (want && !k.includes(want)) k.push(want); return k.sort((a, b) => lastAt(chats()[b]) - lastAt(chats()[a])); };
  curThread = want || (curThread && ids().includes(curThread) ? curThread : ids()[0] || null);
  if (want) history.replaceState(null, '', '#/meldinger');
  app.innerHTML = `<div class="page-head"><p class="eyebrow">Meldinger</p><h1>Samtaler</h1></div>
    <div class="chat card"><aside class="threads"><div class="threads-head">Innboks</div><div class="threads-list" id="threads"></div></aside><section class="conv" id="thread"></section></div>`;
  const head = () => {
    const t = $('#thread');
    if (!curThread) { t.innerHTML = `<div class="empty conv-empty"><h3>Ingen samtaler ennå</h3><p>Finn en bedrift og trykk «Send melding».</p><a class="btn primary" href="#/utforsk">Utforsk bedrifter</a></div>`; return; }
    const x = co(curThread);
    t.innerHTML = `<header class="conv-head"><span class="lg" style="background:${logoBg(x.hue)}">${initials(x.name)}</span>
      <div class="conv-title"><b>${esc(x.name)}</b><p class="dim">${esc(lineName(x.line))} · svarer vanligvis innen en dag</p></div>
      <a class="btn sm" href="#/bedrift/${x.id}" target="_blank">Se bedrift ${IC.ext}</a></header>
      <div class="msgs" id="msgs"></div>
      <form class="compose" id="compose"><button type="button" class="icon" id="attach" title="Legg ved CV">${IC.clip}</button>
        <input class="inp" id="msgIn" autocomplete="off" placeholder="Skriv en melding …"><button class="btn primary">Send</button></form>`;
    $('#compose').onsubmit = e => { e.preventDefault(); const v = $('#msgIn').value.trim(); if (!v) return; send(curThread, v); $('#msgIn').value = ''; drawAll(); };
    $('#attach').onclick = () => { const cv = store.get('cv'); if (!cv) { toast('Last opp CV i Profil først'); return; } send(curThread, `Vedlegg: ${cv.name}`); drawAll(); toast('CV sendt'); };
    $('#msgIn').focus();
  };
  const drawAll = () => {
    const all = chats(), u = store.get('unread', {});
    if (curThread && u[curThread]) { delete u[curThread]; store.set('unread', u); updateBadge(); }
    $('#threads').innerHTML = ids().map(id => { const x = co(id), m = all[id] || [], l = m[m.length - 1];
      return `<button class="thread ${id === curThread ? 'on' : ''}" data-id="${id}"><span class="lg" style="background:${logoBg(x.hue)}">${initials(x.name)}</span>
        <span class="t"><b>${esc(x.name)}</b><p>${l ? (l.me ? 'Du: ' : '') + esc(l.t) : 'Ny samtale'}</p></span>
        ${u[id] ? `<span class="badge">${u[id]}</span>` : ''}</button>`; }).join('') || '<p class="dim threads-empty">Ingen samtaler</p>';
    const m = $('#msgs'); if (!m) return;
    m.innerHTML = (all[curThread] || []).map(x => `<div class="msg${x.me ? ' me' : ''}${/^(\u{1F4CE}|Vedlegg:)/u.test(x.t) ? ' file' : ''}"><p>${esc(noEmoji(x.t))}</p><small>${fmt(x.at)}</small></div>`).join('') || '<p class="dim msgs-empty">Si hei</p>';
    m.scrollTop = m.scrollHeight;
  };
  $('#threads').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; curThread = b.dataset.id; head(); drawAll(); };
  chatView = drawAll; head(); drawAll();
}

// ---------- Profil ----------
const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' kB';
function profil() {
  const p = store.get('profile', {}), f = fromPlace();
  app.innerHTML = `<p class="eyebrow">Profil</p><h1 style="font-size:36px;margin-bottom:20px">Din profil</h1>
  <div class="prof">
    <div class="card" style="padding:24px">
      <div style="display:flex;gap:16px;align-items:center;margin-bottom:18px"><span class="avatar" style="width:64px;height:64px;font-size:22px">${initials(p.name || 'Du')}</span>
        <div><h3>${esc(p.name || 'Ditt navn')}</h3><p class="dim">${esc(p.school || 'Skole ikke valgt')}</p></div></div>
      <form id="pForm" style="display:grid;gap:12px">
        <label class="dim">Navn<input class="inp" name="name" value="${esc(p.name)}" placeholder="Fornavn Etternavn"></label>
        <label class="dim">Skole<input class="inp" name="school" value="${esc(p.school)}" placeholder="F.eks. Kuben vgs"></label>
        <label class="dim">Linje<select class="select" name="line" style="width:100%"><option value="">Velg linje</option>${LINES.map(l => `<option value="${l.id}" ${l.id === p.line ? 'selected' : ''}>${l.name}</option>`).join('')}</select></label>
        <label class="dim">Reiser fra (adresse eller sted)<input class="inp" name="from" value="${esc(f.name)}"></label>
        <button class="btn primary">Lagre profil</button></form></div>
    <div>
      <div class="card" style="padding:24px"><h3 style="margin-bottom:12px">CV</h3>
        <label class="drop" id="drop"><input type="file" id="cvIn" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" hidden>
          <b>Dra og slipp CV-en din her</b><span class="dim">eller klikk for å velge fil (PDF, Word, bilde)</span></label>
        <div id="cvRow" style="margin-top:12px"></div></div>
      <div class="card" style="padding:24px;margin-top:16px"><h3 style="margin-bottom:12px">Lagrede bedrifter</h3><div class="saved-list" id="savedList"></div></div>
      <div class="card" style="padding:24px;margin-top:16px"><h3 style="margin-bottom:12px">Sendte søknader</h3><div class="saved-list" id="appList"></div></div>
    </div></div>
  <p style="margin-top:32px"><button class="link" id="resetAll">Nullstill prototypen (slett lokale data)</button></p>`;
  const row = (c, extra) => `<div class="srow"><span class="lg" style="background:${logoBg(c.hue)}">${initials(c.name)}</span>
    <a class="srow-t" href="#/bedrift/${c.id}" target="_blank"><b>${esc(c.name)}</b><span class="dim">${esc(lineName(c.line))} · ${esc(areaName(c.area))}</span></a>${extra}</div>`;
  const drawLists = () => {
    const s = saved().filter(co), a = store.get('applied', []).filter(co);
    $('#savedList').innerHTML = s.map(id => row(co(id), `<button class="btn sm" data-unsave="${id}">Fjern</button>`)).join('') || '<p class="dim">Ingen ennå – trykk Lagre på en bedrift.</p>';
    $('#appList').innerHTML = a.map(id => row(co(id), `<a class="btn sm" href="#/meldinger?to=${id}">Chat</a>`)).join('') || '<p class="dim">Ingen søknader sendt ennå.</p>';
  };
  $('#savedList').onclick = e => { const b = e.target.closest('[data-unsave]'); if (b) { toggleSave(b.dataset.unsave); drawLists(); } };
  const drawCv = () => {
    const cv = store.get('cv'), r = $('#cvRow');
    r.innerHTML = cv ? `<div class="file-row" style="display:flex;gap:12px;align-items:center"><span class="fi">${esc(cv.name.split('.').pop().toUpperCase())}</span>
      <div style="flex:1"><b>${esc(cv.name)}</b><p class="dim">${kb(cv.size)} · lastet opp ${fmt(cv.at)}</p></div>
      ${cv.data ? `<a class="btn sm" href="${cv.data}" download="${esc(cv.name)}">Last ned</a>` : ''}<button class="btn sm" id="cvDel">Fjern</button></div>` : '<p class="dim">Ingen CV lastet opp.</p>';
    $('#cvDel') && ($('#cvDel').onclick = () => { store.set('cv', null); drawCv(); toast('CV fjernet'); });
  };
  const take = file => {
    if (!file) return;
    if (file.size > 10 * 1048576) { toast('Filen er for stor (maks 10 MB)'); return; }
    const done = data => { try { store.set('cv', { name: file.name, size: file.size, at: Date.now(), data }); } catch { store.set('cv', { name: file.name, size: file.size, at: Date.now() }); } drawCv(); toast('CV lastet opp'); };
    if (file.size < 1.5 * 1048576) { const fr = new FileReader(); fr.onload = () => done(fr.result); fr.readAsDataURL(file); } else done(null);
  };
  const d = $('#drop');
  $('#cvIn').onchange = e => take(e.target.files[0]);
  d.ondragover = e => { e.preventDefault(); d.classList.add('over'); };
  d.ondragleave = () => d.classList.remove('over');
  d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); take(e.dataTransfer.files[0]); };
  $('#pForm').onsubmit = async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target));
    store.set('profile', { name: fd.name.trim(), school: fd.school.trim(), line: fd.line });
    if (fd.from.trim() && fd.from.trim() !== f.name) {
      try { store.set('from', await geocode(fd.from.trim())); }
      catch { const a = AREAS.find(x => x.name.toLowerCase().includes(fd.from.trim().toLowerCase())); if (a) store.set('from', { name: a.name, lat: a.lat, lon: a.lon }); else toast('Fant ikke adressen – beholdt ' + f.name); }
    }
    toast('Profil lagret'); profil();
  };
  $('#resetAll').onclick = () => { if (!confirm('Slette alle lokale data i prototypen?')) return; Object.keys(localStorage).filter(k => k.startsWith('yrko.')).forEach(k => localStorage.removeItem(k)); location.hash = '#/'; location.reload(); };
  drawLists(); drawCv();
}

// ---------- Tutorial (egen tur per side) ----------
const NAVL = { home: 'Hjem', utforsk: 'Utforsk', meldinger: 'Meldinger', profil: 'Profil' };
const navStep = (r, t, x) => ({ el: `.links a[data-r="${r}"]`, nav: r, t, x });
const TOURS = {
  home: [
    { el: '#tour-search', t: 'Søk', x: 'Søk på bedrift, yrke eller sted. Forslag dukker opp mens du skriver.' },
    { el: '.steps', t: 'Slik fungerer yrko', x: 'Tre steg: finn en bedrift, les om den, og send søknad med CV-en din.' },
    navStep('utforsk', 'Neste: Utforsk', 'Trykk på Utforsk i menyen for å se alle bedrifter med filtre.'),
  ],
  utforsk: [
    { el: '#tour-filter', t: 'Søk og filtrer', x: 'Skriv for å søke i alle bedrifter.' },
    { el: '#fLine', up: true, t: 'Velg linje og område', x: 'Velg fra listene – resultatene oppdateres med en gang og sorteres etter reisetid.' },
    { el: '#fSaved', t: 'Lagrede', x: 'Vis bare bedriftene du har lagret.' },
    { el: '#res .co', t: 'Åpne en bedrift', x: 'Klikk på kortet for detaljer, bilder og reisetid. «Ny fane» åpner bedriften i en egen fane.' },
  ],
  bedrift: [
    { el: '#tabs .tab', up: true, t: 'Dine faner', x: 'De siste bedriftene du har åpnet ligger her, så du kan bytte raskt mellom dem.' },
    { el: '.gallery', t: 'Bilder', x: 'Klikk på et bilde for å se det i stort format.' },
    { el: '#tour-travel', t: 'Reisetid', x: 'Sanntid fra Entur. Skriv inn hvor du bor for å se hvor lang tid det tar.' },
    { el: '#bSave', t: 'Lagre', x: 'Lagre bedriften – du finner den igjen i Profil og under «Lagrede».' },
    { el: '#bApply', t: 'Søk læreplass', x: 'Sender søknad med CV-en din direkte til bedriften.' },
    navStep('meldinger', 'Neste: Meldinger', 'Svar fra bedriften kommer i Meldinger. Trykk her i menyen.'),
  ],
  meldinger: [
    { el: '.threads', t: 'Samtaler', x: 'Alle bedriftene du skriver med. Uleste har et merke.' },
    { el: '.chat', t: 'Chat med bedriften', x: 'Skriv direkte til bedriften her.' },
    { el: '#attach', t: 'Legg ved CV', x: 'Med binders-knappen sender du CV-en din i samtalen.' },
    navStep('profil', 'Neste: Profil', 'Har du ikke lastet opp CV ennå? Trykk Profil i menyen.'),
  ],
  profil: [
    { el: '#drop', t: 'Last opp CV', x: 'Dra filen hit eller klikk. Den brukes når du søker.' },
    { el: '#savedList', up: true, t: 'Lagrede bedrifter', x: 'Bedriftene du har lagret.' },
    { el: '#appList', up: true, t: 'Søknader', x: 'Status på søknadene du har sendt.' },
    { el: '#themeBtn', t: 'Lys eller mørk', x: 'Bytt tema her. Samme oppsett i begge.' },
  ],
};
let TOUR = [], tourI = 0, tourPage = 'home';
const base = () => (location.hash || '#/').split('?')[0];
const pageOf = () => (base().replace(/^#\/?/, '').split('/')[0]) || 'home';
const stepEl = s => { let el = $(s.el); if (el && s.up) el = el.parentElement; return el; };
function hint(r) { $$('.links a').forEach(a => a.classList.toggle('hint', a.dataset.r === r)); }
function placeTour() {
  const s = TOUR[tourI], spot = $('#tour .spot'), tip = $('#tour .tip'), el = stepEl(s), last = tourI === TOUR.length - 1;
  hint(s.nav || null);
  $('#tourN').textContent = `${tourI + 1} av ${TOUR.length}`; $('#tourT').textContent = s.t; $('#tourX').textContent = s.x;
  $('#tourPrev').disabled = tourI === 0; $('#tourNext').textContent = s.nav ? 'Gå til ' + NAVL[s.nav] : last ? 'Ferdig' : 'Neste';
  $('#tourDots').innerHTML = TOUR.map((_, i) => `<i class="${i === tourI ? 'on' : ''}"></i>`).join('');
  if (!el) { spot.style.display = 'none'; Object.assign(tip.style, { top: '40%', left: `calc(50% - ${tip.offsetWidth / 2}px)` }); return; }
  const r0 = el.getBoundingClientRect(), inNav = el.closest('.nav');
  if (!inNav && (r0.top < 72 || r0.bottom > innerHeight - 8)) {
    const want = r0.height > innerHeight - 120 ? 88 : (innerHeight - r0.height) / 2;
    document.documentElement.scrollTo({ top: scrollY + r0.top - want, behavior: 'instant' });
  }
  requestAnimationFrame(() => {
    const r = el.getBoundingClientRect(), p = 8, top = Math.max(4, r.top - p), bottom = Math.min(innerHeight - 8, r.bottom + p);
    Object.assign(spot.style, { display: 'block', top: top + 'px', left: r.left - p + 'px', width: r.width + 2 * p + 'px', height: bottom - top + 'px' });
    spot.classList.toggle('pulse', !!s.nav);
    const tw = tip.offsetWidth, th = tip.offsetHeight, g = 18, m = 16;
    let t, l;
    if (innerHeight - bottom >= th + g + m) { t = bottom + g; l = r.left - p; }
    else if (top >= th + g + m) { t = top - g - th; l = r.left - p; }
    else if (innerWidth - r.right - p >= tw + g + m) { t = top + (bottom - top - th) / 2; l = r.right + p + g; }
    else if (r.left - p >= tw + g + m) { t = top + (bottom - top - th) / 2; l = r.left - p - g - tw; }
    else { t = innerHeight - th - 24; l = (innerWidth - tw) / 2; }
    Object.assign(tip.style, { top: Math.max(m, Math.min(t, innerHeight - th - m)) + 'px', left: Math.max(m, Math.min(l, innerWidth - tw - m)) + 'px' });
  });
}
const tourOpen = () => !$('#tour').hidden;
function startTour(page = pageOf()) {
  tourPage = page; TOUR = (TOURS[page] || []).filter(s => stepEl(s));
  sessionStorage.setItem('yrko.tour.' + page, '1');
  if (TOUR.length) showTour(0);
}
function showTour(i) {
  tourI = Math.max(0, Math.min(TOUR.length - 1, i)); $('#tour').hidden = false;
  document.documentElement.classList.add('tour-lock'); placeTour();
  setTimeout(() => $('#tourNext').focus({ preventScroll: true }), 50);
}
// lukker touren; et nav-steg blir stående og pulsere i menyen til man trykker på det
function endTour() { $('#tour').hidden = true; document.documentElement.classList.remove('tour-lock'); store.set('toured', true); }
$('#tourNext').onclick = () => {
  const s = TOUR[tourI];
  if (s.nav) { endTour(); hint(null); go($(s.el).getAttribute('href')); }
  else if (tourI === TOUR.length - 1) { endTour(); hint(null); }
  else showTour(tourI + 1);
};
$('#tourPrev').onclick = () => showTour(tourI - 1);
$('#tourClose').onclick = endTour;
// låser siden mens touren er åpen: ingen scrolling, ingen klikk utenfor vinduet
const blockScroll = e => { if (tourOpen()) e.preventDefault(); };
addEventListener('wheel', blockScroll, { passive: false });
addEventListener('touchmove', blockScroll, { passive: false });
$('#tour').addEventListener('mousedown', e => { if (!e.target.closest('.tip')) e.preventDefault(); });
document.addEventListener('keydown', e => {
  if (!tourOpen()) return;
  if ([' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key) && !e.target.closest?.('.tip button')) e.preventDefault();
  if (e.key === 'Escape') endTour();
  if (e.key === 'ArrowRight') $('#tourNext').click();
  if (e.key === 'ArrowLeft' && tourI) showTour(tourI - 1);
  if (e.key === 'Tab') { e.preventDefault(); const f = $$('#tour .tip button:not([disabled])'), k = f.indexOf(document.activeElement); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
}, true);
addEventListener('resize', () => { if (tourOpen()) placeTour(); });
document.addEventListener('click', e => { if (e.target.closest('[data-tour]')) { e.preventDefault(); startTour(); } });

// ---------- ruter ----------
function route() {
  const [path, qs] = (location.hash || '#/').slice(1).split('?'), parts = path.split('/').filter(Boolean), params = new URLSearchParams(qs || '');
  const page = parts[0] || 'home'; chatView = null; clearInterval(showTimer);
  document.body.className = 'pg-' + page;
  const nav = page === 'bedrift' ? 'utforsk' : page;
  $$('.links a').forEach(a => a.classList.toggle('on', a.dataset.r === nav));
  $('#nav-profil')?.classList.toggle('on', page === 'profil');
  $('#lightbox').hidden = true;
  document.title = { home: 'yrko – finn læreplass', utforsk: 'Utforsk · yrko', meldinger: 'Meldinger · yrko', profil: 'Profil · yrko' }[page] || 'yrko';
  if (page !== 'bedrift') renderTabs();
  scrollTo(0, 0);
  if (page === 'bedrift') bedrift(parts[1]);
  else ({ home, utforsk, meldinger, profil }[page] || home)(params);
  updateBadge(); setTop();
}
addEventListener('hashchange', () => { if (tourOpen()) endTour(); hint(null); route(); maybeTour(); });
// tur for siden ved første besøk i økta
function maybeTour() { const pg = pageOf(); if (!sessionStorage.getItem('yrko.tour.' + pg)) setTimeout(() => { if (pageOf() === pg && !tourOpen()) startTour(pg); }, 500); }
addEventListener('storage', e => { if (e.key === 'yrko.unread' || e.key === 'yrko.chats') { updateBadge(); chatView?.(); } });
chats(); route();
maybeTour();

function setTop() { document.documentElement.style.setProperty('--top', Math.round(app.getBoundingClientRect().top + scrollY) + 'px'); }
addEventListener('resize', setTop);
