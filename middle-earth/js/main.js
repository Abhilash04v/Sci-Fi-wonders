// The page around the map: search, index, details, timeline, journey player and tools.
// All the map itself lives in js/atlas/; all the lore in js/regions/. This file only wires them to the page.
import { Atlas, LAYERS, CERTAINTY } from './atlas/atlas.js';
import { REGIONS, WORLD, PATCHES, unionBounds } from './regions/index.js';
import { Search } from './atlas/search.js';
import { reckon, format, stamp, parts, within, DAYS_PER_YEAR } from './atlas/reckoning.js';
import { fmtMiles, fmtFeet, bearing, dist, LEAGUE } from './atlas/world.js';
import { icon } from './atlas/icons.js';
import { pathLength, polyArea, pointInPoly, bbox } from './atlas/geom.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const app = $('#app');
const narrow = () => innerWidth <= 820;

const KIND_NAMES = {
  fortress: 'Fortress', tower: 'Tower', gate: 'Gate', city: 'City', ruin: 'Ruin', camp: 'Camp', forge: 'Forges', fields: 'Fields',
  mountain: 'Mountain', volcano: 'Fire-mountain', pass: 'Pass', vale: 'Vale', plain: 'Plain', water: 'Water', lair: 'Lair',
  detail: 'From the story', statue: 'Monument', stair: 'Stair', eye: 'From the story', battle: 'Battle', event: 'Event',
  region: 'Land', river: 'River', road: 'Road',
};
const TYPE_NAMES = { range: 'Mountain range', river: 'River', road: 'Road', lake: 'Lake', journey: 'Journey' };
const STATUS_NAMES = {
  standing: 'Standing', building: 'Being built', ruin: 'In ruins', fallen: 'Thrown down', absent: 'Not there at this time',
};
const REGION_NAME = Object.fromEntries(REGIONS.map((r) => [r.id, r.name]));
const DETAILED = REGIONS.filter((r) => !r.sketch);           // the regions drawn in detail, west to east
const DEFAULT_TIME = 'TA 3018-09-23';

const kindOf = (f) => TYPE_NAMES[f.type] ?? KIND_NAMES[f.kind] ?? 'Place';
const nameNow = (f) => f.now?.name ?? f.name;

// ------------------------------------------------------------------ start
const canvas = $('#view');
const loaderText = $('#loader-text');

function fail(msg) {
  $('#loader').classList.add('failed');
  loaderText.innerHTML = msg;
}

function hasWebGL() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

let atlas, search;

async function start() {
  if (!hasWebGL()) {
    fail('This map is drawn with WebGL 2, which this browser does not offer (or has turned off). Try a recent Chrome, Edge, Firefox or Safari. <br><a href="../">Back to Wonders Unseen</a>');
    return;
  }
  const lowEnd = narrow() || (navigator.deviceMemory && navigator.deviceMemory < 4);
  // on small or weak devices the ground is sampled half as often again
  const coarser = lowEnd ? 1.5 : 1;
  atlas = new Atlas({
    canvas, labels: $('#labels'), quality: lowEnd ? 0.7 : 1,
    world: { ...WORLD, step: WORLD.step * coarser },
    patches: PATCHES.map((p) => ({ ...p, step: p.step * coarser })),
  });
  for (const r of REGIONS) atlas.addRegion(r);
  const link = readHash();
  atlas.time = reckon(link.t ?? DEFAULT_TIME);
  if (narrow()) app.classList.add('index-closed');

  await atlas.build((msg) => { loaderText.textContent = msg; });

  window.atlas = atlas;            // a handle for poking at the map from the browser console
  search = new Search([...atlas.features.values()]);
  bindAtlas();
  buildIndex();
  buildTimeline();
  bindTools();
  bindSearch();
  bindKeys();
  fillAbout();
  updateInsets();
  addEventListener('resize', updateInsets);

  // first view: the whole land from high up, then settle into it
  const home = homeView();
  atlas.controls.flyTo({ ...home, distance: Math.min(atlas.controls.maxDistance, home.distance * 1.5), tilt: 0, heading: 0 }, 0);
  if (link.v) atlas.controls.flyTo(link.v, 2.2);
  else if (!link.f) atlas.controls.flyTo(home, 2.6);
  if (link.f && atlas.get(link.f)) atlas.select(link.f, { fly: !link.v });
  if (link.j && atlas.journeys.has(link.j)) atlas.playJourney(link.j, { autoplay: false });
  onTime(atlas.time);
  requestAnimationFrame(() => app.classList.remove('loading'));
}

start().catch((e) => {
  console.error(e);
  fail(`The map could not be drawn: ${esc(e.message)}. <br><a href="../">Back to Wonders Unseen</a>`);
});

/** The whole of the detailed map, from the Shire to Mordor. */
function homeView() {
  const b = unionBounds(DETAILED);
  return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, distance: atlas.fitDistance(b, narrow() ? 1.22 : 1.06), tilt: narrow() ? 0.1 : 0.25, heading: 0 };
}

/** One region framed on screen, looked at the way its file asks. */
function regionView(r) {
  const b = r.bounds, h = r.home ?? {};
  const tilt = narrow() ? Math.min(0.4, h.tilt ?? 0.4) : h.tilt ?? 0.5;
  return { x: h.x ?? (b.x0 + b.x1) / 2, y: h.y ?? (b.y0 + b.y1) / 2, distance: atlas.fitDistance(b, narrow() ? 0.95 : 1.0), tilt, heading: h.heading ?? 0 };
}

/** Tell the map which parts of the screen the panels cover, so it centres itself in the rest. */
function updateInsets() {
  if (!atlas?.controls) return;
  const W = innerWidth, H = innerHeight;
  const box = (el) => (el.hidden || getComputedStyle(el).display === 'none' ? null : el.getBoundingClientRect());
  const idx = box($('#index')), det = box($('#details')), bot = box(atlas.play ? $('#player') : $('#timeline'));
  const I = { left: 0, right: 0, top: 0, bottom: 0 };
  if (narrow()) {
    I.top = 70;
    I.bottom = det ? H - det.top : bot ? H - bot.top : 0;
  } else {
    if (idx) I.left = idx.right;
    if (det) I.right = W - det.left;
    if (bot) I.bottom = H - bot.top;
  }
  atlas.setInsets(I);
  // and keep names from showing through the panels
  const pad = 4, rect = (r) => ({ x0: r.left - pad, y0: r.top - pad, x1: r.right + pad, y1: r.bottom + pad });
  atlas.labels.blockers = ['#masthead .title', '#masthead .search', '#index', '#index-open', '#details', '#tools', '#scale', atlas.play ? '#player' : '#timeline']
    .map((q) => $(q)).filter((el) => el && !el.hidden && getComputedStyle(el).display !== 'none').map((el) => rect(el.getBoundingClientRect()));
}

// ------------------------------------------------------------------ links
function readHash() {
  const q = new URLSearchParams(location.hash.slice(1));
  const out = {};
  if (q.get('f')) out.f = q.get('f');
  if (q.get('j')) out.j = q.get('j');
  try { if (q.get('t')) out.t = reckon(q.get('t')); } catch { /* an unreadable date: ignore */ }
  const v = q.get('v')?.split(',').map(Number);
  if (v?.length === 5 && v.every(Number.isFinite)) out.v = { x: v[0], y: v[1], distance: v[2], tilt: v[3], heading: v[4] };
  return out;
}
let hashTimer = 0;
function writeHash() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(() => {
    const q = new URLSearchParams();
    if (atlas.selected) q.set('f', atlas.selected);
    q.set('t', stamp(atlas.time));
    history.replaceState(null, '', `#${q.toString().replace(/%20/g, '+')}`);
  }, 250);
}
function shareLink() {
  const c = atlas.controls;
  const q = new URLSearchParams(location.hash.slice(1));
  q.set('v', [c.target.x, c.target.y, c.distance, c.tilt, c.heading].map((n) => +n.toFixed(2)).join(','));
  if (atlas.play) q.set('j', atlas.play.j.id);
  return `${location.origin}${location.pathname}#${q.toString().replace(/%20/g, '+').replace(/%2C/g, ',')}`;
}

// ------------------------------------------------------------------ toasts
let toastTimer = 0;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}

// ------------------------------------------------------------------ events from the map
function bindAtlas() {
  atlas.on('select', (f) => {
    atlas.labels.remove('spot');
    if (f) { renderDetails(f); if (narrow()) app.classList.add('index-closed'); }
    else hideDetails();
    markGazetteer();
    writeHash();
  });
  atlas.on('time', onTime);
  atlas.on('spot', (s) => {
    atlas.select(null, { quiet: true });
    markGazetteer();
    atlas.labels.remove('spot');
    atlas.labels.add({ id: 'spot', kind: 'pin', text: '', at: [s.x, s.y], rank: 1, icon: 'spot', cls: 'measure', layer: null });
    renderSpot(s);
  });
  atlas.on('cursor', renderCursor);
  atlas.on('view', renderView);
  atlas.on('journey', renderPlayer);
  atlas.on('journeyTick', tickPlayer);
  atlas.on('measure', renderMeasure);
}

let lastStatusKey = '';
function onTime(t) {
  renderTimeline();
  // the details panel tells what a place was at this date: redraw it if that changed
  const f = atlas.selected && atlas.get(atlas.selected);
  if (f && !$('#details').hidden) {
    const key = `${f.id}|${f.now?.status}|${f.now?.name}|${f.now?.state?.note ?? ''}|${format(t)}`;
    if (key !== lastStatusKey) renderDetails(f, true);
  }
  markGazetteer();
  writeHash();
}

// ------------------------------------------------------------------ details panel
function showDetails(html, keepScroll = false) {
  const panel = $('#details'), top = panel.scrollTop;
  $('#details-body').innerHTML = html;
  panel.hidden = false;
  app.classList.add('has-details');
  panel.scrollTop = keepScroll ? top : 0;
  updateInsets();
}
function hideDetails() {
  $('#details').hidden = true;
  app.classList.remove('has-details');
  updateInsets();
}

function namesHtml(f) {
  const rows = (f.names ?? []).filter((n) => n.name !== f.name || n.meaning || n.lang);
  if (!rows.length) return '';
  return `<ul class="d-names">${rows.map((n) => `<li><b>${esc(n.name)}</b>${n.lang ? ` · ${esc(n.lang)}` : ''}${n.meaning ? ` · <i>${esc(n.meaning)}</i>` : ''}</li>`).join('')}</ul>`;
}

function statusHtml(f) {
  const now = f.now;
  if (!now) return '';
  const when = format(atlas.time);
  if (now.status === 'absent') {
    const first = (f.history ?? []).map((h) => reckon(h.from, -Infinity)).filter((x) => x > atlas.time).sort((a, b) => a - b)[0]
      ?? (f.from ? reckon(f.from) : null);
    const hint = first != null && first > atlas.time ? ` It appears in ${format(first)}.` : '';
    return `<p class="d-status absent"><span class="when">${esc(when)}</span>Not there at this date.${esc(hint)}</p>`;
  }
  if (!f.history && f.type !== 'place') return '';
  const st = now.state;
  const bits = [];
  if (st?.note) bits.push(esc(st.note));
  else if (f.history) bits.push(esc(STATUS_NAMES[now.status] ?? now.status));
  if (now.name !== f.name) bits.unshift(`Called <b>${esc(now.name)}</b> at this date.`);
  if (!bits.length) return '';
  return `<p class="d-status"><span class="when">${esc(when)}</span>${bits.join(' ')}</p>`;
}

function historyHtml(f) {
  if (!f.history || f.history.length < 2) return '';
  const rows = [...f.history].sort((a, b) => reckon(a.from, -Infinity) - reckon(b.from, -Infinity));
  return `<h3 class="d-sec">Through the Ages</h3><ul class="d-list d-hap">${rows.map((h) => {
    const from = reckon(h.from, null), to = reckon(h.to, null);
    const span = `${from != null ? format(from) : 'Before'} – ${to != null ? format(to) : 'after'}`;
    const cur = within(h, atlas.time) ? ' class="now"' : '';
    const label = h.note ?? `${h.name ?? f.name}: ${STATUS_NAMES[h.status] ?? h.status}`;
    return `<li${cur}><span class="when">${esc(span)}</span>${from != null ? `<button class="link" data-time="${from}">${esc(label)}</button>` : esc(label)}</li>`;
  }).join('')}</ul>`;
}

function factsHtml(f) {
  const rows = [];
  for (const [k, v] of f.facts ?? []) rows.push([k, v]);
  if (f.type === 'place') {
    rows.push(['Ground here', `${fmtFeet(atlas.terrain.feetAt(f.at[0], f.at[1]))} <span class="guess">(this map’s relief)</span>`]);
    const d = dist([0, 0], f.at);
    if (d > 1) rows.push(['From Minas Tirith', `${fmtMiles(d, { leagues: true })} ${bearing([0, 0], f.at)}`]);
  } else if (f.type === 'range' || f.type === 'river' || f.type === 'road') {
    if (!(f.facts ?? []).some(([k]) => k === 'Length')) rows.push(['Length', `${fmtMiles(pathLength(f.path), { about: true, leagues: true })} on this map`]);
  } else if (f.type === 'area' || f.type === 'lake') {
    const a = Math.abs(polyArea(f.poly));
    rows.push(['Extent', `about ${(Math.round(a / 100) * 100).toLocaleString('en-GB')} square miles on this map`]);
  }
  if (!rows.length) return '';
  return `<dl class="d-facts">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${String(v).includes('<span') ? v : esc(v)}</dd>`).join('')}</dl>`;
}

function happeningsHtml(f) {
  const hs = atlas.happenings(f);
  if (!hs.length) return '';
  return `<h3 class="d-sec">What happened here</h3><ul class="d-list d-hap">${hs.map((h) => {
    const data = h.journey ? `data-journey="${esc(h.journey.id)}" data-stop="${h.stop}"` : `data-time="${h.t}"`;
    const near = Math.abs(h.t - atlas.time) < 0.5 / DAYS_PER_YEAR ? ' class="now"' : '';
    const who = h.journey ? ` <span class="dist">· ${esc(h.journey.name)}</span>` : '';
    return `<li${near}><span class="when">${esc(format(h.t, { circa: h.moment?.circa }))}${who}</span><button class="link" ${data}>${esc(h.title)}</button>${h.text ? `<br>${esc(h.text)}` : ''}</li>`;
  }).join('')}</ul>`;
}

function nearestHtml(x, y, exclude, n = 5) {
  const list = atlas.nearest(x, y, n, { exclude });
  if (!list.length) return '';
  return `<ul class="d-list">${list.map(({ f, d, toward }) =>
    `<li><button class="link" data-select="${esc(f.id)}">${esc(nameNow(f))}</button> <span class="dist">${d < 0.75 ? 'here' : `${fmtMiles(d)} ${toward}`}</span></li>`).join('')}</ul>`;
}

function insideHtml(f) {
  const inside = [...atlas.features.values()].filter((p) => p.type === 'place' && p.now?.status !== 'absent' && pointInPoly(f.poly, p.at[0], p.at[1]))
    .sort((a, b) => (a.rank ?? 4) - (b.rank ?? 4) || a.name.localeCompare(b.name));
  if (!inside.length) return '';
  return `<h3 class="d-sec">Within it</h3><div class="chips">${inside.slice(0, 18).map((p) => `<button data-select="${esc(p.id)}">${esc(nameNow(p))}</button>`).join('')}${inside.length > 18 ? `<span class="dist">and ${inside.length - 18} more</span>` : ''}</div>`;
}

function journeyHtml(f) {
  const j = atlas.journeys.get(f.id);
  const days = Math.round(j.span * DAYS_PER_YEAR);
  const head = `<dl class="d-facts"><dt>Who</dt><dd>${esc(f.who ?? '')}</dd><dt>When</dt><dd>${esc(format(j.start))} – ${esc(j.span < 2 ? format(j.end).replace(/^.*?, /, '') : format(j.end))}</dd>${days > 0 && j.span < 2 ? `<dt>Days</dt><dd>${days}</dd>` : ''}<dt>Distance</dt><dd>${esc(fmtMiles(j.length, { about: true, leagues: true }))} on this map</dd></dl>`;
  const stops = `<h3 class="d-sec">Stops</h3><ol class="d-list d-stops">${j.stops.map((s, i) =>
    `<li><div><span class="when">${esc(j.dateText(s.t))}${s.certainty === 'conjecture' ? ' · <span class="guess">place guessed</span>' : ''}</span><button class="link" data-journey="${esc(f.id)}" data-stop="${i}">${esc(s.title)}</button><br>${esc(s.text ?? '')}</div></li>`).join('')}</ol>`;
  return head + `<div class="d-actions"><button class="btn primary" data-journey="${esc(f.id)}" data-stop="0" data-autoplay="1">&#9654; Play the journey</button></div>` + stops;
}

// places with a playable battle in battles/
const PLAYABLE = { hornburg: ['helms-deep', 'the Battle of the Hornburg'], 'helms-deep': ['helms-deep', 'the Battle of the Hornburg'], isengard: ['isengard', 'the fall of Isengard'], orthanc: ['isengard', 'the fall of Isengard'] };

function renderDetails(f, keepScroll = false) {
  lastStatusKey = `${f.id}|${f.now?.status}|${f.now?.name}|${f.now?.state?.note ?? ''}|${format(atlas.time)}`;
  const where = `${kindOf(f)} · ${REGION_NAME[f.region]}${f.outside ? ' (sketched)' : ''}`;
  const cert = CERTAINTY[f.certainty];
  const related = (f.related ?? []).map((id) => atlas.get(id)).filter(Boolean);
  let html = `<p class="d-kicker">${esc(where)}</p><h2 class="d-name">${esc(nameNow(f))}</h2>`;
  if (nameNow(f) !== f.name) html += `<p class="d-names">Better known as <b>${esc(f.name)}</b></p>`;
  html += namesHtml(f) + statusHtml(f);
  html += `<div class="d-lore">${(f.lore ?? []).map((p) => `<p>${esc(p)}</p>`).join('')}</div>`;
  if (f.type === 'journey') html += journeyHtml(f);
  html += factsHtml(f);
  if (cert) html += `<span class="cert ${esc(f.certainty)}" title="${esc(cert.note)}">${esc(cert.label)}</span>`;
  html += historyHtml(f);
  if (f.type !== 'journey') html += happeningsHtml(f);
  if (f.poly) html += insideHtml(f);
  if (related.length) html += `<h3 class="d-sec">See also</h3><div class="chips">${related.map((r) => `<button data-select="${esc(r.id)}">${esc(nameNow(r))}</button>`).join('')}</div>`;
  if (f.type !== 'journey') html += `<h3 class="d-sec">Nearest</h3>${nearestHtml(f.at[0], f.at[1], f.id)}`;
  if (f.sources?.length) html += `<h3 class="d-sec">Where it is told</h3>${f.sources.map((s) => `<p class="d-src">${esc(s)}</p>`).join('')}`;
  const game = PLAYABLE[f.id];
  html += `<div class="d-actions">${game ? `<a class="btn primary" href="battles/#${game[0]}">&#9876; Play ${esc(game[1])}</a>` : ''}<button class="btn" data-fly="${esc(f.id)}">Fly here</button><button class="btn" data-copy>Copy link</button></div>`;
  showDetails(html, keepScroll);
}

function renderSpot(s) {
  const area = s.areas[0];
  const ew = `${fmtMiles(Math.abs(s.x))} ${s.x >= 0 ? 'east' : 'west'}`, ns = `${fmtMiles(Math.abs(s.y))} ${s.y <= 0 ? 'north' : 'south'}`;
  let html = `<p class="d-kicker">A spot on the map</p><h2 class="d-name">${esc(area ? `In ${nameNow(area)}` : 'Open country')}</h2>`;
  html += `<dl class="d-facts"><dt>Ground</dt><dd>${esc(fmtFeet(s.feet))} <span class="guess">(this map’s relief)</span></dd><dt>From Minas Tirith</dt><dd>${esc(ew)}, ${esc(ns)}</dd></dl>`;
  if (s.areas.length) html += `<h3 class="d-sec">Lands</h3><div class="chips">${s.areas.map((a) => `<button data-select="${esc(a.id)}">${esc(nameNow(a))}</button>`).join('')}</div>`;
  html += `<h3 class="d-sec">Nearest</h3>${nearestHtml(s.x, s.y, null, 6)}`;
  html += `<div class="d-actions"><button class="btn" data-measure-from="${s.x},${s.y}">Measure from here</button></div>`;
  showDetails(html);
}

// one listener for every button in the details panel
$('#details').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'details-close') { atlas.select(null); atlas.labels.remove('spot'); hideDetails(); return; }
  const d = b.dataset;
  if (d.select) atlas.select(d.select, { fly: true });
  else if (d.fly) atlas.flyTo(atlas.get(d.fly));
  else if (d.time) { atlas.stopJourney(); atlas.setTime(+d.time); }
  else if (d.journey) startJourney(d.journey, +d.stop, !!d.autoplay);
  else if (d.copy !== undefined) copyLink();
  else if (d.measureFrom) {
    const [x, y] = d.measureFrom.split(',').map(Number);
    atlas.labels.remove('spot');
    setMeasuring(true);
    atlas.addMeasurePoint(x, y);
  }
});

function copyLink() {
  const url = shareLink();
  (navigator.clipboard?.writeText(url) ?? Promise.reject()).then(() => toast('Link copied'), () => { prompt('Copy this link:', url); });
}

// ------------------------------------------------------------------ the index: places, journeys, layers
function buildIndex() {
  const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
  for (const t of tabs) t.addEventListener('click', () => {
    for (const u of tabs) { u.setAttribute('aria-selected', String(u === t)); $(`#${u.getAttribute('aria-controls')}`).hidden = u !== t; }
  });
  $('#index-close').addEventListener('click', () => { app.classList.add('index-closed'); updateInsets(); });
  $('#index-open').addEventListener('click', () => { app.classList.remove('index-closed'); updateInsets(); });
  buildGazetteer();
  buildJourneys();
  buildLayers();
}

const GROUPS = [
  { title: 'Strongholds and works', test: (f) => f.type === 'place' && f.layer === 'works' },
  { title: 'Mountains, passes and vales', test: (f) => f.type === 'place' && f.layer === 'land' },
  { title: 'Battles and deeds', test: (f) => f.type === 'place' && f.layer === 'battles' },
  { title: 'Small things from the story', test: (f) => f.type === 'place' && f.layer === 'details' },
  { title: 'Lands', test: (f) => f.type === 'area' || f.type === 'lake' },
  { title: 'Mountain ranges', test: (f) => f.type === 'range' },
  { title: 'Rivers', test: (f) => f.type === 'river' },
  { title: 'Roads', test: (f) => f.type === 'road' },
];
function buildGazetteer() {
  const pane = $('#pane-places');
  const all = [...atlas.features.values()];
  // the detailed regions, in the order the story reaches them, as places to jump to
  let html = `<div class="regions" role="group" aria-label="Go to a part of the map">${DETAILED.map((r) =>
    `<button data-region-go="${esc(r.id)}" title="${esc(r.about ?? '')}">${esc(r.name)}</button>`).join('')}</div>`;
  html += `<div class="gz-filter"><label>Show <select id="gz-region"><option value="">every land</option>${REGIONS.map((r) =>
    `<option value="${esc(r.id)}">${esc(r.name)}${r.sketch ? ' (sketched)' : ''}</option>`).join('')}</select></label></div>`;
  for (const g of GROUPS) {
    const items = all.filter(g.test).sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
    if (!items.length) continue;
    html += `<h3>${esc(g.title)} <span class="dist">${items.length}</span></h3><ul class="gz">${items.map((f) =>
      `<li data-region="${esc(f.region)}"><button data-select="${esc(f.id)}"><span class="ico">${icon(f.type === 'place' || f.type === 'area' ? f.kind : f.type === 'range' ? 'mountain' : f.type === 'lake' ? 'water' : f.kind)}</span><span class="nm">${esc(f.name)}</span><span class="aside"></span></button></li>`).join('')}</ul>`;
  }
  pane.innerHTML = html;
  pane.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-select]');
    if (b) atlas.select(b.dataset.select, { fly: true });
    const go = e.target.closest('button[data-region-go]');
    if (go) {
      atlas.select(null);
      atlas.stopJourney();
      atlas.controls.flyTo(regionView(REGIONS.find((r) => r.id === go.dataset.regionGo)), 1.8);
      if (narrow()) app.classList.add('index-closed');
    }
  });
  $('#gz-region').addEventListener('change', (e) => {
    const want = e.target.value;
    for (const li of pane.querySelectorAll('li[data-region]')) li.hidden = !!want && li.dataset.region !== want;
    for (const h of pane.querySelectorAll('h3')) {
      const list = h.nextElementSibling;
      h.hidden = list && ![...list.children].some((li) => !li.hidden);
    }
  });
}
function markGazetteer() {
  for (const b of document.querySelectorAll('#pane-places button[data-select]')) {
    const f = atlas.get(b.dataset.select);
    b.classList.toggle('sel', f.id === atlas.selected);
    const absent = f.now?.status === 'absent';
    b.classList.toggle('absent', absent);
    const aside = absent ? 'not at this date' : f.outside ? 'outside' : '';
    const nm = nameNow(f);
    b.querySelector('.nm').textContent = nm;
    const el = b.querySelector('.aside');
    if (el.textContent !== aside) el.textContent = aside;
  }
}

function buildJourneys() {
  const pane = $('#pane-journeys');
  const js = [...atlas.journeys.values()].sort((a, b) => (a.rank ?? 3) - (b.rank ?? 3) || a.start - b.start);
  pane.innerHTML = `<p class="dist" style="margin:6px 4px">Each journey plays out on the land, day by day, and moves the map’s date along with it.</p>`
    + js.map((j) => `<div class="journey" style="--c:${esc(j.color ?? '#ffd27a')}">
      <h4><span class="sw"></span>${esc(j.name)}</h4>
      <p class="when">${esc(format(j.start))}${j.end !== j.start ? ` – ${esc(j.span < 2 ? format(j.end).replace(/^.*?, /, '') : format(j.end))}` : ''} · ${esc(fmtMiles(j.length, { about: true }))}</p>
      <p>${esc(j.lore?.[0] ?? '')}</p>
      <div class="row"><button class="btn primary" data-play="${esc(j.id)}">&#9654; Play</button><button class="btn" data-select="${esc(j.id)}">Stops and story</button></div>
    </div>`).join('');
  pane.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.play) startJourney(b.dataset.play, 0, true);
    else if (b.dataset.select) atlas.select(b.dataset.select, { fly: true });
  });
}

function buildLayers() {
  const pane = $('#pane-layers');
  pane.innerHTML = `<h3>Style</h3><div class="seg" role="group" aria-label="Map style"><button data-style="relief" aria-pressed="true">Relief</button><button data-style="parchment" aria-pressed="false">Parchment</button></div>
    <h3>Show</h3><ul class="layers">${LAYERS.map((l) => `<li><label><input type="checkbox" data-layer="${l.id}" ${atlas.layers[l.id] ? 'checked' : ''}><span>${esc(l.label)}${l.note ? `<small>${esc(l.note)}</small>` : ''}</span></label></li>`).join('')}</ul>
    <h3>Key</h3><ul class="legend">
      <li><span class="swatch" style="border-color:#c9a06a"></span>Road the books describe</li>
      <li><span class="swatch" style="border-color:#c9a06a;border-top-style:dashed;opacity:.7"></span>Road or route the map has had to guess</li>
      <li><span class="swatch" style="border-color:#5f6d70"></span>River</li>
      <li><span class="swatch" style="border-color:#ffd27a;border-top-style:dotted"></span>A journey</li>
    </ul>`;
  pane.addEventListener('change', (e) => {
    const id = e.target.dataset.layer;
    if (id) atlas.setLayer(id, e.target.checked);
  });
  pane.addEventListener('click', (e) => {
    const b = e.target.closest('[data-style]');
    if (b) setStyle(b.dataset.style);
  });
}

function setStyle(style) {
  atlas.setStyle(style);
  document.body.classList.toggle('parchment', style === 'parchment');
  $('#style').setAttribute('aria-pressed', String(style === 'parchment'));
  for (const b of document.querySelectorAll('[data-style]')) b.setAttribute('aria-pressed', String(b.dataset.style === style));
}

// ------------------------------------------------------------------ timeline
function buildTimeline() {
  const track = $('#t-track');
  const ages = [];
  atlas.moments.forEach((m, i) => {
    const age = parts(m.t).ageName;
    if (!ages.length || ages[ages.length - 1].age !== age) ages.push({ age, items: [] });
    ages[ages.length - 1].items.push({ m, i });
  });
  track.innerHTML = ages.map((a) => `<div class="age"><span class="age-name">${esc(a.age)}</span><div class="dots">${a.items.map(({ m, i }) =>
    `<button role="option" data-i="${i}" title="${esc(`${format(m.t, { circa: m.circa })}: ${m.title}`)}" aria-label="${esc(`${format(m.t, { circa: m.circa })}: ${m.title}`)}"></button>`).join('')}</div></div>`).join('');
  track.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (b) goMoment(+b.dataset.i);
  });
  $('#t-prev').addEventListener('click', () => stepMoment(-1));
  $('#t-next').addEventListener('click', () => stepMoment(1));
}

function stepMoment(d) {
  const i = atlas.momentIndexAt();
  const exact = i >= 0 && Math.abs(atlas.moments[i].t - atlas.time) < 1e-6;
  const next = d > 0 ? i + 1 : exact ? i - 1 : i;
  if (next >= 0 && next < atlas.moments.length) goMoment(next);
}

function goMoment(i) {
  const m = atlas.moments[i];
  atlas.stopJourney();
  atlas.setTime(m.t);
  const pts = (m.places ?? []).map((id) => atlas.get(id)).filter(Boolean);
  atlas.labels.setEmphasis(pts.map((p) => p.id));
  if (pts.length === 1) atlas.flyTo(pts[0]);
  else if (pts.length > 1) {
    const box = bbox(pts.map((p) => p.at), 12);
    atlas.fitBox(box, 1.8, Math.max(0.35, Math.min(atlas.controls.goal.tilt, 0.7)));
  }
}

function renderTimeline() {
  const i = atlas.momentIndexAt();
  const m = atlas.moments[i];
  const exact = m && Math.abs(m.t - atlas.time) < 1e-6;
  $('#t-date').textContent = exact ? format(m.t, { circa: m.circa }) : format(atlas.time);
  $('#t-title').textContent = m ? m.title : 'Before the story begins';
  $('#t-text').textContent = m ? (exact ? m.text : `Since ${format(m.t, { circa: m.circa })}: ${m.text}`) : 'Before the first moment this map knows of.';
  for (const b of document.querySelectorAll('#t-track button')) {
    const k = +b.dataset.i;
    b.setAttribute('aria-selected', String(k === i));
    b.classList.toggle('past', k < i);
  }
  const cur = document.querySelector('#t-track button[aria-selected="true"]');
  if (cur) {
    const tr = $('#t-track'), r = cur.getBoundingClientRect(), R = tr.getBoundingClientRect();
    if (r.left < R.left || r.right > R.right) tr.scrollLeft += r.left - R.left - R.width / 2;
  }
  $('#t-prev').disabled = i < 0 || (i === 0 && exact);
  $('#t-next').disabled = i >= atlas.moments.length - 1;
}

// ------------------------------------------------------------------ journeys
const SPEEDS = [0.5, 1, 2, 4];
let speedIx = 1, seeking = false;
function startJourney(id, stop = 0, autoplay = true) {
  const j = atlas.journeys.get(id);
  if (!j) return;
  if (atlas.play?.j !== j) atlas.playJourney(id, { from: j.dialAt(stop), autoplay });
  else { atlas.seekJourney(j.dialAt(stop)); atlas.pauseJourney(!autoplay); }
  if (atlas.play) atlas.play.speed = (1 / 55) * SPEEDS[speedIx];
  if (narrow()) { atlas.select(null, { quiet: true }); hideDetails(); app.classList.add('index-closed'); }
}

function renderPlayer(P) {
  const player = $('#player'), timeline = $('#timeline');
  if (!P) { player.hidden = true; timeline.hidden = false; renderTimeline(); updateInsets(); return; }
  if (player.hidden) { player.hidden = false; timeline.hidden = true; updateInsets(); }
  const j = P.j;
  player.style.setProperty('--c', j.color ?? '#ffd27a');
  $('#p-name').textContent = j.name;
  const done = P.u >= 1;
  $('#p-play').innerHTML = P.playing ? '&#10074;&#10074;' : done ? '&#8635;' : '&#9654;';
  $('#p-play').setAttribute('aria-label', P.playing ? 'Pause' : done ? 'Play again' : 'Play');
  const s = j.stops[P.pos?.stop ?? 0];
  $('#p-stop-title').textContent = s.title ?? '';
  $('#p-stop-text').textContent = (s.text ?? '') + (s.certainty === 'conjecture' ? ' (place guessed)' : '');
  const ticks = $('#p-ticks');
  if (ticks.dataset.j !== j.id) {
    ticks.dataset.j = j.id;
    ticks.innerHTML = j.stops.map((_, i) => `<i style="left:${(j.dialAt(i) * 100).toFixed(2)}%"></i>`).join('');
  }
  tickPlayer(P);
}
function tickPlayer(P) {
  if (!P?.pos) return;
  if (!seeking) $('#p-seek').value = String(Math.round(P.u * 1000));
  $('#p-date').textContent = P.j.dateText(P.pos.t);
}
function bindPlayer() {
  $('#p-play').addEventListener('click', () => {
    const P = atlas.play; if (!P) return;
    if (!P.playing && P.u >= 1) { atlas.seekJourney(0); atlas.pauseJourney(false); }
    else atlas.pauseJourney(P.playing);
    P.follow = true;
  });
  const seek = $('#p-seek');
  seek.addEventListener('input', () => { seeking = true; atlas.seekJourney(+seek.value / 1000); });
  seek.addEventListener('change', () => { seeking = false; });
  seek.addEventListener('pointerup', () => { seeking = false; });
  const hop = (d) => {
    const P = atlas.play; if (!P) return;
    const j = P.j;
    let i = P.pos?.stop ?? 0;
    // "previous" from the middle of a leg goes back to the start of that leg
    if (d < 0 && P.pos && P.pos.k > 0.02 && P.pos.k < 0.999) i += 1;
    i = Math.max(0, Math.min(j.stops.length - 1, i + d));
    atlas.seekJourney(j.dialAt(i));
    P.follow = true;
    const at = j.stops[i].at;
    atlas.controls.flyTo({ x: at[0], y: at[1] }, 0.9);
  };
  $('#p-prev').addEventListener('click', () => hop(-1));
  $('#p-next').addEventListener('click', () => hop(1));
  $('#p-speed').addEventListener('click', () => {
    speedIx = (speedIx + 1) % SPEEDS.length;
    $('#p-speed').innerHTML = `${SPEEDS[speedIx]}&times;`;
    if (atlas.play) atlas.play.speed = (1 / 55) * SPEEDS[speedIx];
  });
  $('#p-close').addEventListener('click', () => atlas.stopJourney());
}

// ------------------------------------------------------------------ tools, scale, compass, cursor
function bindTools() {
  const c = () => atlas.controls;
  $('#zoom-in').addEventListener('click', () => { c().goal.distance *= 0.6; c().flight = null; c().clampGoal(); });
  $('#zoom-out').addEventListener('click', () => { c().goal.distance /= 0.6; c().flight = null; c().clampGoal(); });
  $('#compass').addEventListener('click', () => {
    const g = c().goal;
    if (Math.abs(g.heading % (Math.PI * 2)) > 0.01) c().flyTo({ heading: 0 }, 0.8);
    else c().flyTo({ tilt: 0 }, 0.8);
  });
  $('#tilt').addEventListener('click', () => {
    const flat = c().goal.tilt < 0.2;
    c().flyTo({ tilt: flat ? 0.95 : 0 }, 1);
  });
  $('#style').addEventListener('click', () => setStyle(atlas.style === 'parchment' ? 'relief' : 'parchment'));
  $('#measure').addEventListener('click', () => setMeasuring(!atlas.measuring));
  $('#measure-clear').addEventListener('click', () => atlas.clearMeasure());
  $('#measure-done').addEventListener('click', () => setMeasuring(false));
  $('#home').addEventListener('click', () => { atlas.stopJourney(); atlas.controls.flyTo(homeView(), 1.8); });
  $('#about-open').addEventListener('click', () => $('#about').showModal());
  bindPlayer();
}

function setMeasuring(on) {
  atlas.setMeasuring(on);
  $('#measure').setAttribute('aria-pressed', String(on));
  $('#measurebox').hidden = !on;
  if (on) toast('Click points on the map to measure a route');
}
function renderMeasure(m) {
  const n = m.points.length;
  const el = $('#measure-text');
  if (!m.on) return;
  if (n < 2) { el.textContent = n ? 'Now click the next point.' : 'Click points on the map to measure.'; return; }
  const last = dist(m.points[n - 2], m.points[n - 1]);
  el.innerHTML = `<b>${esc(fmtMiles(m.miles, { leagues: true }))}</b>${n > 2 ? ` · last leg ${esc(fmtMiles(last))}` : ''}`;
}

let lastScale = '', lastCompass = '', lastTilt = null;
const NICE = [0.5, 1, 2, 3, 5, 10, 15, 20, 25, 30, 50, 75, 100, 150, 200, 300];
function renderView(v) {
  // scale bar: a round number of miles about 90 pixels long
  const target = 90 * v.milesPerPixel;
  const miles = NICE.reduce((best, n) => (Math.abs(Math.log(n / target)) < Math.abs(Math.log(best / target)) ? n : best), NICE[0]);
  const px = Math.round(miles / v.milesPerPixel);
  const key = `${miles}|${px}`;
  if (key !== lastScale) {
    lastScale = key;
    $('#scale .bar').style.width = `${px}px`;
    $('#scale .mi').textContent = `${miles} ${miles === 1 ? 'mile' : 'miles'}`;
    const lg = miles / LEAGUE;
    $('#scale .lg').textContent = `${Number.isInteger(lg) ? lg : lg.toFixed(1)} ${lg === 1 ? 'league' : 'leagues'}`;
  }
  const rot = `rotate(${(-v.heading * 180 / Math.PI).toFixed(1)}deg)`;
  if (rot !== lastCompass) { lastCompass = rot; $('#needle').style.transform = rot; }
  const tilted = v.tilt > 0.2;
  if (tilted !== lastTilt) {
    lastTilt = tilted;
    $('#tilt').setAttribute('aria-pressed', String(tilted));
    $('#tilt').textContent = tilted ? '2D' : '3D';
    $('#tilt').title = tilted ? 'Look straight down, like a paper map' : 'Tilt into a landscape';
  }
}

function renderCursor(c) {
  const el = $('#cursor');
  if (!c) { el.textContent = ''; return; }
  const ew = `${Math.round(Math.abs(c.x))} mi ${c.x >= 0 ? 'E' : 'W'}`, ns = `${Math.round(Math.abs(c.y))} mi ${c.y <= 0 ? 'N' : 'S'}`;
  el.textContent = `${c.area ? `${nameNow(c.area)} · ` : ''}${fmtFeet(c.feet)} · ${ew}, ${ns} of Minas Tirith`;
}

// ------------------------------------------------------------------ search
function bindSearch() {
  const input = $('#search'), list = $('#results');
  let hits = [], cur = 0;
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); };
  const draw = () => {
    if (!input.value.trim()) { close(); return; }
    hits = search.find(input.value, 9);
    cur = 0;
    list.innerHTML = hits.length ? hits.map((h, i) => `<li role="option" id="r${i}" data-id="${esc(h.f.id)}" aria-selected="${i === cur}">
      <span class="ico">${icon(h.f.type === 'range' ? 'mountain' : h.f.type === 'lake' ? 'water' : h.f.type === 'journey' ? 'walker' : h.f.kind)}</span>
      <span class="nm">${esc(nameNow(h.f))}${h.via ? `<span class="via">${esc(h.via)}</span>` : ''}</span>
      <span class="kd">${esc(kindOf(h.f))}${h.f.outside ? '<br>outside' : ''}</span></li>`).join('') : '<li class="none">Nothing by that name on this map yet.</li>';
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    atlas.labels.setEmphasis(atlas.play ? [] : hits.slice(0, 5).map((h) => h.f.id));
  };
  const pick = (id) => {
    close();
    input.value = '';
    input.blur();
    atlas.labels.setEmphasis([]);
    atlas.select(id, { fly: true });
  };
  input.addEventListener('input', draw);
  input.addEventListener('focus', draw);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!hits.length) return;
      cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      for (const li of list.querySelectorAll('li')) li.setAttribute('aria-selected', String(li.id === `r${cur}`));
      list.querySelector(`#r${cur}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      if (hits[cur]) pick(hits[cur].f.id);
    } else if (e.key === 'Escape') {
      input.value = ''; close(); input.blur(); atlas.labels.setEmphasis([]);
    }
  });
  list.addEventListener('pointerdown', (e) => {
    const li = e.target.closest('li[data-id]');
    if (li) { e.preventDefault(); pick(li.dataset.id); }
  });
  input.addEventListener('blur', () => setTimeout(close, 120));
}

// ------------------------------------------------------------------ keyboard
function bindKeys() {
  const MOVE = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'a', 'd', 'w', 's', '=', '+', '-', '_', 'q', 'e', 'r', 'f', 'PageUp', 'PageDown']);
  const typing = (e) => e.target.closest?.('input, textarea, select, dialog[open]') || e.metaKey || e.ctrlKey || e.altKey;
  addEventListener('keydown', (e) => {
    if (typing(e)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === '/') { e.preventDefault(); $('#search').focus(); return; }
    if (k === 'Escape') {
      if (atlas.measuring) setMeasuring(false);
      else if (!$('#details').hidden) { atlas.select(null); atlas.labels.remove('spot'); hideDetails(); }
      else if (atlas.play) atlas.stopJourney();
      return;
    }
    if (k === '[') { stepMoment(-1); return; }
    if (k === ']') { stepMoment(1); return; }
    if (k === ' ' && atlas.play && !e.target.closest('button')) { e.preventDefault(); atlas.pauseJourney(atlas.play.playing); return; }
    if (MOVE.has(k) && !e.target.closest('button, [role="tab"]')) {
      if (k.startsWith('Arrow') || k.startsWith('Page')) e.preventDefault();
      atlas.controls.keys.add(k);
      atlas.controls.flight = null;
      if (atlas.play) atlas.play.follow = false;
    }
  });
  addEventListener('keyup', (e) => { atlas.controls.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
  addEventListener('blur', () => atlas.controls.keys.clear());
}

// ------------------------------------------------------------------ about
function fillAbout() {
  $('#about .cert-list').innerHTML = Object.entries(CERTAINTY).map(([k, c]) => `<li><span class="cert ${k}">${esc(c.label)}</span> ${esc(c.note)}</li>`).join('');
}
