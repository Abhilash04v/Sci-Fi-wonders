// THE BATTLE OF THE HORNBURG: Helm's Deep, the night of 3–4 March 3019, as The Two Towers (III.7) tells it.
//
// The field is seen from the Deeping-coomb, looking up at the Deeping Wall with the Hornburg on its rock
// at the left. Saruman's host comes up the coomb towards the wall; the defenders shoot down from it.
// Five stages: the Dike, the ladders and the ram, the culvert and the blasting fire, the Hornburg, and dawn.

import { VW, VH, clamp, lerp, dist, rng, noise2, canvas, drawGlow, Particles, loop, Pointer, esc } from './core.js';
import { loreNote, openCodex, comparison } from './codex.js';

export const meta = { id: 'helms-deep', title: 'Helm’s Deep' };

// ------------------------------------------------------------------ the ground
const WALL = { x0: 450, x1: 1430, top: 330, base: 440 };
const HB = { x0: 60, x1: 450, top: 352, base: 452 };          // the Hornburg's outer wall
const KEEP = { x0: 150, x1: 272, top: 118 };
const CAM = 64;   // the camera looks this far down the field, so the Dike clears the hero cards
const GATE = { x0: 376, x1: 432, top: 396, base: 452, x: 404 };
const CULVERT = { x: 935, y: 440, w: 46, h: 36 };
const DIKE = { y: 800, gap0: 846, gap1: 940 };
const BREACH = [[872, 330], [905, 352], [930, 336], [962, 360], [996, 334], [1004, 440], [866, 440]];
const sc = (y) => clamp(0.42 + ((y - 440) / 460) * 0.9, 0.34, 1.5);

const SECTORS = [
  { id: 'gate', name: 'The Hornburg', x0: 70, x1: 450, top: 352, base: 462, cx: 250, men: 210, lad: [110, 350] },
  { id: 'west', name: 'Wall, west', x0: 450, x1: 770, top: 330, base: 446, cx: 610, men: 220, lad: [470, 750] },
  { id: 'mid', name: 'Wall, centre', x0: 770, x1: 1100, top: 330, base: 446, cx: 935, men: 220, lad: [790, 1080] },
  { id: 'east', name: 'Wall, east', x0: 1100, x1: 1430, top: 330, base: 446, cx: 1265, men: 170, lad: [1120, 1410] },
];
const GATE_PATH = [[640, 610], [600, 566], [520, 506], [452, 470]];
const RAM_PATH = [[700, 960], [660, 690], [600, 568], [522, 508], [452, 470]];

const DIFF = {
  squire: { label: 'Squire', spawn: 0.75, foe: 0.75, arrows: 5200, morale: 85, cd: 1.6 },
  rider: { label: 'Rider', spawn: 1, foe: 1, arrows: 4300, morale: 75, cd: 1.9 },
  marshal: { label: 'Marshal', spawn: 1.4, foe: 1.35, arrows: 3400, morale: 70, cd: 2.2 },
};

const PHASES = [
  { id: 'dike', name: 'Helm’s Dike', kicker: 'Stage 1 of 5 · dusk', dur: 105 },
  { id: 'wall', name: 'Ladders and the ram', kicker: 'Stage 2 of 5 · the first hours of the night', dur: 175 },
  { id: 'culvert', name: 'The culvert', kicker: 'Stage 3 of 5 · after midnight', dur: 142 },
  { id: 'hornburg', name: 'The Hornburg', kicker: 'Stage 4 of 5 · the small hours', dur: 165 },
  { id: 'dawn', name: 'The Horn of Helm', kicker: 'Stage 5 of 5 · dawn, 4 March', dur: 45 },
];
const NIGHT = PHASES.slice(0, 4).reduce((s, p) => s + p.dur, 0);   // 21:00 to 06:00

const HEROES = {
  legolas: { name: 'Legolas', face: 'L', color: '#9fd27f', at: 'west', ability: 'Arrows of Lórien', cdMax: 26 },
  gimli: { name: 'Gimli', face: 'G', color: '#e0a35a', at: 'west', ability: 'Baruk Khazâd!', cdMax: 30 },
  aragorn: { name: 'Aragorn', face: 'A', color: '#8fb6e0', at: 'gate', ability: 'Andúril', cdMax: 34 },
  eomer: { name: 'Éomer', face: 'É', color: '#e6cf7a', at: 'gate', ability: 'Hold the gate', cdMax: 40 },
};
const MELEE = { gimli: 1.5, aragorn: 1.15, eomer: 1, legolas: 0 };

const STORY = {
  intro: `<p>Théoden has come to Helm’s Deep with about a thousand Riders. The people of the Westfold shelter in the caves behind the Deeping Wall. In the dark and the rain, Saruman’s army of Orcs and Wild Men of Dunland is marching up the Deeping-coomb.</p><p>Your task is the one the book gives the King: <b>hold until dawn</b>.</p>
<ul><li><b>Tap the coomb</b> to loose a volley from the nearest stretch of wall. Arrows are limited.</li><li><b>Tap a ladder</b> (or hold on it) to throw it down. Defenders push too, if there are enough of them.</li><li><b>Pick a hero</b> below, then tap a stretch of wall to send them there. Each has a power.</li><li>When <b>lightning</b> lights the coomb, your volleys find their marks.</li></ul>`,
  dike: `<p>Old Gamling holds Helm’s Dike, the earthwork across the coomb, with the men of the Westfold. They cannot hold it for long against so many.</p><p>Thin the enemy at the Dike with volleys, then <b>call Gamling’s men back</b> before they are overwhelmed, and cover them as they run for the gate. Every man you save will stand on the wall.</p>`,
  wall: `<p>The Dike is lost. Now the Orcs come up to the Deeping Wall with ladders, and Uruk-hai with crossbows shoot at the battlements.</p><p>Later a great <b>ram</b> comes up the causeway to the gate of the Hornburg. When it does, Aragorn and Éomer can <b>sally</b> out of the postern to cut it down: then tap the enemies round the gate to strike.</p>`,
  culvert: `<p>Past midnight. Orcs are creeping into the Deep through the <b>culvert</b>, where the stream runs out under the wall. Send a hero to guard it: pick one, then tap the culvert.</p><p>Worse is coming. Saruman has given his Orcs a fire that bursts like thunder. Watch for bearers with a <b>burning load</b> making for the culvert, and shoot them down before they reach it.</p>`,
  hornburg: `<p>With a flash and a roar the culvert burst, the wall was broken, and the enemy poured into the Deep. The defenders fell back to the Hornburg and to the caves behind.</p><p>Now only the Hornburg and the end of the wall beside it hold. Gimli, if he was near the culvert, is fighting somewhere in the caves. <b>Keep the gate until dawn.</b></p>`,
  dawn: `<p>Dawn is coming. Théoden will not be penned in the rock until the end. He will ride out, and you will sound the <b>Horn of Helm</b>.</p><p>Then lead the charge: <b>hold and drag</b> to steer the King’s riders through the enemy. Watch the hills to the west.</p>`,
};

// ------------------------------------------------------------------ drawing the people
const BODY = { orc: '#1c1915', uruk: '#100f0e', dun: '#3a2817', archer: '#1c1915', carrier: '#1c1915', bearer: '#121110', sapper: '#2b1c10', creep: '#1c1915' };
const SIZE = { orc: 0.92, uruk: 1.12, dun: 1.08, archer: 1, carrier: 0.95, bearer: 1.05, sapper: 1, creep: 0.9 };

function drawFoe(c, e, s, t) {
  const kind = e.kind, h = 30 * s * (SIZE[kind] || 1), x = e.x, y = e.y, f = e.face || 1;
  const moving = e.state === 'march' || e.state === 'flee' || e.state === 'chase';
  const sw = moving ? Math.sin(t * 10 + e.ph) : Math.sin(t * 2 + e.ph) * 0.15;
  const col = BODY[kind] || '#1c1915';
  c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round';
  c.lineWidth = Math.max(1, h * 0.11);
  c.beginPath();
  c.moveTo(x - h * 0.06, y - h * 0.4); c.lineTo(x - h * 0.08 - sw * h * 0.12, y);
  c.moveTo(x + h * 0.06, y - h * 0.4); c.lineTo(x + h * 0.08 + sw * h * 0.12, y);
  c.stroke();
  c.beginPath();
  c.moveTo(x - h * 0.18, y - h * 0.8); c.lineTo(x + h * 0.18, y - h * 0.8); c.lineTo(x + h * 0.12, y - h * 0.38); c.lineTo(x - h * 0.12, y - h * 0.38);
  c.closePath(); c.fill();
  c.beginPath(); c.arc(x, y - h * 0.9, h * 0.11, 0, 6.283); c.fill();
  // a rim of torchlight, so they read against the dark ground
  if (h > 11) { c.strokeStyle = 'rgba(190,170,140,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - h * 0.18, y - h * 0.8); c.lineTo(x + h * 0.18, y - h * 0.8); c.lineTo(x + h * 0.12, y - h * 0.38); c.stroke(); }
  // helm or wild hair
  if (kind === 'dun') { c.fillStyle = '#5a3c22'; c.beginPath(); c.arc(x, y - h * 0.93, h * 0.12, Math.PI * 0.9, Math.PI * 2.1); c.fill(); }
  else { c.fillStyle = kind === 'uruk' || kind === 'bearer' ? '#6b6f75' : '#4a4741'; c.beginPath(); c.arc(x, y - h * 0.93, h * 0.12, Math.PI, 0); c.fill(); }
  // arms and weapons
  c.strokeStyle = col; c.lineWidth = Math.max(1, h * 0.08);
  if (kind === 'archer') {
    c.beginPath(); c.moveTo(x, y - h * 0.72); c.lineTo(x + f * h * 0.3, y - h * 0.86); c.stroke();
    c.strokeStyle = '#6b6258'; c.lineWidth = Math.max(1, h * 0.05);
    c.beginPath(); c.moveTo(x + f * h * 0.22, y - h * 0.96); c.lineTo(x + f * h * 0.38, y - h * 0.8); c.stroke();
  } else if (kind === 'sapper') {
    c.fillStyle = '#4a2c12';
    c.beginPath(); c.ellipse(x, y - h * 1.05, h * 0.2, h * 0.14, 0, 0, 6.283); c.fill();
  } else if (kind !== 'carrier' && kind !== 'bearer' && kind !== 'creep') {
    c.beginPath(); c.moveTo(x + f * h * 0.12, y - h * 0.7); c.lineTo(x + f * h * 0.24, y - h * 0.55); c.stroke();
    c.strokeStyle = kind === 'dun' ? '#7a6a58' : '#5d5c59'; c.lineWidth = Math.max(1, h * 0.04);
    c.beginPath(); c.moveTo(x + f * h * 0.24, y - h * 0.3); c.lineTo(x + f * h * 0.3, y - h * 1.3); c.stroke();
  }
  if (kind === 'uruk' && h > 13) {
    c.fillStyle = '#0a0908'; c.beginPath(); c.ellipse(x - f * h * 0.17, y - h * 0.6, h * 0.14, h * 0.19, 0, 0, 6.283); c.fill();
    c.fillStyle = '#e9e4d8'; c.beginPath(); c.arc(x - f * h * 0.17, y - h * 0.6, h * 0.045, 0, 6.283); c.fill();
    c.fillRect(x - f * h * 0.17 - h * 0.045, y - h * 0.68, h * 0.09, h * 0.05);
  }
  if (e.torch) {
    c.strokeStyle = '#3a2a18'; c.lineWidth = Math.max(1, h * 0.05);
    c.beginPath(); c.moveTo(x - f * h * 0.2, y - h * 0.6); c.lineTo(x - f * h * 0.26, y - h * 1.12); c.stroke();
    c.fillStyle = '#ffb347';
    c.beginPath(); c.ellipse(x - f * h * 0.26, y - h * 1.18, h * 0.06, h * 0.1 + Math.sin(t * 17 + e.ph) * h * 0.02, 0, 0, 6.283); c.fill();
  }
}

function drawLadder(c, L) {
  const s = sc(L.base);
  if (L.state === 'carried') {
    const w = 64 * s, x = L.x, y = L.y - 34 * s;
    c.strokeStyle = '#a07a4a'; c.lineWidth = Math.max(1.4, 3.4 * s);
    c.beginPath(); c.moveTo(x - w / 2, y - 4 * s); c.lineTo(x + w / 2, y - 7 * s); c.moveTo(x - w / 2, y + 4 * s); c.lineTo(x + w / 2, y + 1 * s); c.stroke();
    c.lineWidth = Math.max(1, 2 * s); c.beginPath();
    for (let i = 0; i <= 6; i++) { const u = -w / 2 + (w * i) / 6; c.moveTo(x + u, y - 4 * s - (3 * s * i) / 6); c.lineTo(x + u, y + 4 * s - (3 * s * i) / 6); }
    c.stroke();
    return;
  }
  const top = L.top, base = L.base;
  const k = L.state === 'raising' ? L.raise : 1;
  let ang = (1 - k) * 1.2;
  if (L.state === 'falling') ang = -L.fall * 1.3;
  const len = base - top, w = 12 * sc(base);
  c.save(); c.translate(L.x, base); c.rotate(-ang);
  c.strokeStyle = '#a57d4b'; c.lineWidth = Math.max(2, 4 * sc(base));
  c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2.6, -len); c.moveTo(w / 2, 0); c.lineTo(w / 2.6, -len); c.stroke();
  c.lineWidth = Math.max(1.4, 2.4 * sc(base)); c.beginPath();
  for (let i = 1; i < 12; i++) { const yy = -(len * i) / 12, ww = lerp(w / 2, w / 2.6, i / 12); c.moveTo(-ww, yy); c.lineTo(ww, yy); }
  c.stroke();
  c.restore();
}

function drawDefender(c, x, y, s, t, ph, firing, color = '#2a3a2a') {
  const h = 26 * s;
  c.fillStyle = color;
  c.beginPath(); c.moveTo(x - h * 0.2, y); c.lineTo(x - h * 0.16, y - h * 0.34); c.lineTo(x + h * 0.16, y - h * 0.34); c.lineTo(x + h * 0.2, y); c.closePath(); c.fill();
  c.fillStyle = '#c9b08a'; c.beginPath(); c.arc(x, y - h * 0.44, h * 0.1, 0, 6.283); c.fill();
  c.fillStyle = '#8d8f92'; c.beginPath(); c.arc(x, y - h * 0.47, h * 0.115, Math.PI, 0); c.fill();
  c.fillRect(x - h * 0.02, y - h * 0.62, h * 0.04, h * 0.08);
  if (firing) { c.strokeStyle = '#8a6a3a'; c.lineWidth = Math.max(1, h * 0.05); c.beginPath(); c.arc(x, y - h * 0.38, h * 0.2, -1.2, 1.2); c.stroke(); }
}

function drawRider(c, r, t, color) {
  const s = sc(r.y), h = 34 * s, x = r.x, y = r.y, f = r.face || 1, g = Math.sin(t * 14 + r.ph);
  c.fillStyle = r.horse || '#5a4532';
  c.beginPath(); c.ellipse(x, y - h * 0.55, h * 0.42, h * 0.18, 0, 0, 6.283); c.fill();
  c.beginPath(); c.moveTo(x + f * h * 0.3, y - h * 0.6); c.lineTo(x + f * h * 0.55, y - h * 0.95); c.lineTo(x + f * h * 0.68, y - h * 0.86); c.lineTo(x + f * h * 0.42, y - h * 0.5); c.closePath(); c.fill();
  c.strokeStyle = r.horse || '#5a4532'; c.lineWidth = Math.max(1, h * 0.07); c.beginPath();
  for (const [lx, p] of [[-0.3, 0], [-0.18, 1.6], [0.2, 3.1], [0.32, 4.6]]) { const sw = Math.sin(t * 14 + r.ph + p) * h * 0.14; c.moveTo(x + f * h * lx, y - h * 0.45); c.lineTo(x + f * h * lx + sw, y - h * 0.02 + Math.abs(g) * 2); }
  c.stroke();
  c.fillStyle = color; c.beginPath(); c.moveTo(x - h * 0.12, y - h * 0.72); c.lineTo(x + h * 0.12, y - h * 0.72); c.lineTo(x + h * 0.08, y - h * 1.15); c.lineTo(x - h * 0.08, y - h * 1.15); c.closePath(); c.fill();
  c.fillStyle = r.helm || '#b9a05a'; c.beginPath(); c.arc(x, y - h * 1.24, h * 0.1, 0, 6.283); c.fill();
  c.strokeStyle = '#d8d2c2'; c.lineWidth = Math.max(1, h * 0.035); c.beginPath(); c.moveTo(x - f * h * 0.1, y - h * 0.9); c.lineTo(x + f * h * 0.9, y - h * 1.25); c.stroke();
  if (r.banner) { c.fillStyle = '#2f6a2c'; c.fillRect(x - h * 0.06, y - h * 1.9, h * 0.32, h * 0.22); c.fillStyle = '#efe9d8'; c.fillRect(x + h * 0.02, y - h * 1.84, h * 0.14, h * 0.08); }
}

// ------------------------------------------------------------------ the painted backdrop
function paintBackdrop(detail, breached) {
  const X0 = -500, Y0 = -150, W = 2600, H = 1300, k = detail;
  const cv = canvas(W * k, H * k), c = cv.getContext('2d');
  c.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
  const n = noise2(7), R = rng(42);
  const rockFill = (poly, top, bottom, light = '#3b3a3d', dark = '#141417') => {
    c.save();
    c.beginPath(); poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    const g = c.createLinearGradient(0, top, 0, bottom); g.addColorStop(0, light); g.addColorStop(1, dark);
    c.fillStyle = g; c.fill(); c.clip();
    // strata and cracks
    for (let i = 0; i < 900; i++) {
      const x = R.range(-500, 2100), y = R.range(top, bottom), v = n(x / 140, y / 90);
      c.strokeStyle = v > 0.55 ? `rgba(170,170,180,${0.09 + (v - 0.55) * 0.45})` : `rgba(0,0,0,${0.14 + (0.55 - v) * 0.4})`;
      c.lineWidth = R.range(0.6, 2.2);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + R.range(-30, 30), y + R.range(-8, 18)); c.stroke();
    }
    c.restore();
  };
  // the mountains behind: the Thrihyrne on the left, the far side of the gorge on the right, the Deep between
  rockFill([[-500, -150], [-500, 470], [60, 470], [90, 300], [190, 150], [330, 60], [430, -40], [560, -150]], -150, 470, '#2d2c31', '#0f0f12');
  rockFill([[1280, -150], [1360, 40], [1420, 140], [1470, 300], [1520, 470], [2100, 520], [2100, -150]], -150, 520, '#2b2a2f', '#0e0e11');
  rockFill([[430, 340], [560, 120], [700, 40], [880, -10], [1060, 30], [1230, 110], [1340, 200], [1440, 340]], -20, 340, '#1c1c21', '#0b0b0d');
  // the gorge running back into the mountain, darker still
  c.fillStyle = 'rgba(4,4,6,.55)'; c.beginPath(); c.moveTo(760, 335); c.lineTo(880, 120); c.lineTo(980, 110); c.lineTo(1120, 335); c.closePath(); c.fill();

  // the coomb floor
  const gg = c.createLinearGradient(0, 430, 0, 1150); gg.addColorStop(0, '#272b2d'); gg.addColorStop(0.45, '#34352f'); gg.addColorStop(1, '#463f33');
  c.fillStyle = gg; c.fillRect(-500, 430, 2600, 720);
  for (let i = 0; i < 2600; i++) {
    const x = R.range(-500, 2100), y = R.range(440, 1150), s = sc(y), v = n(x / 90, y / 60);
    c.fillStyle = v > 0.5 ? `rgba(90,96,80,${(v - 0.5) * 0.35})` : `rgba(0,0,0,${(0.5 - v) * 0.4})`;
    c.fillRect(x, y, R.range(3, 14) * s, R.range(1, 3) * s);
  }
  // rocks strewn on the floor
  for (let i = 0; i < 90; i++) {
    const x = R.range(-300, 1900), y = R.range(470, 1100), s = sc(y) * R.range(4, 12);
    c.fillStyle = '#26262a'; c.beginPath(); c.ellipse(x, y, s * 1.4, s * 0.7, 0, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(160,160,170,.12)'; c.beginPath(); c.ellipse(x - s * 0.3, y - s * 0.25, s * 0.7, s * 0.25, 0, 0, 6.283); c.fill();
  }
  // the Deeping-stream, out of the culvert and down the coomb
  const stream = [[935, 440], [932, 520], [918, 620], [902, 720], [892, 810], [884, 900], [872, 1150]];
  for (const [w, col] of [[1, '#1a2730'], [0.6, '#2c4250'], [0.18, '#7d97a5']]) {
    c.strokeStyle = col; c.lineCap = 'round';
    for (let i = 0; i < stream.length - 1; i++) {
      const [ax, ay] = stream[i], [bx, by] = stream[i + 1];
      c.lineWidth = 34 * sc((ay + by) / 2) * w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
    }
  }
  // Helm's Dike: an earthen bank with a ditch in front, broken where the stream runs through
  const dy = DIKE.y;
  for (const [a, b] of [[-500, DIKE.gap0], [DIKE.gap1, 2100]]) {
    c.fillStyle = '#2a251d'; c.beginPath(); c.moveTo(a, dy + 24); c.lineTo(a, dy - 6);
    for (let x = a; x <= b; x += 40) c.lineTo(x, dy - 8 - n(x / 70, 3) * 10);
    c.lineTo(b, dy - 6); c.lineTo(b, dy + 24); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(a, dy + 18, b - a, 14);
    c.strokeStyle = '#4b3e2b'; c.lineWidth = 3;
    for (let x = a + 15; x < b; x += 46) { c.beginPath(); c.moveTo(x, dy - 4); c.lineTo(x + 6, dy - 30); c.stroke(); }
  }

  // the Deeping Wall
  const wallFace = () => { c.beginPath(); c.moveTo(WALL.x0, WALL.top); c.lineTo(WALL.x1, WALL.top); c.lineTo(WALL.x1, WALL.base); c.lineTo(WALL.x0, WALL.base); c.closePath(); };
  c.save(); wallFace(); c.clip();
  const wg = c.createLinearGradient(0, WALL.top, 0, WALL.base); wg.addColorStop(0, '#4d4c4f'); wg.addColorStop(1, '#2a292c');
  c.fillStyle = wg; c.fillRect(WALL.x0, WALL.top, WALL.x1 - WALL.x0, WALL.base - WALL.top);
  for (let row = 0, y = WALL.top + 14; y < WALL.base; row++, y += 13) {
    for (let x = WALL.x0 + (row % 2) * 17; x < WALL.x1; x += 34) {
      const v = n(x / 60, y / 30);
      c.fillStyle = `rgba(${v > 0.5 ? '200,200,205' : '0,0,0'},${Math.abs(v - 0.5) * 0.35})`;
      c.fillRect(x + 1, y + 1, 32, 11);
    }
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(WALL.x0, y, WALL.x1 - WALL.x0, 1.4);
  }
  c.restore();
  // battlements
  c.fillStyle = '#56555a';
  for (let x = WALL.x0; x < WALL.x1; x += 22) c.fillRect(x, WALL.top - 14, 13, 14);
  c.fillStyle = '#3c3b3f'; c.fillRect(WALL.x0, WALL.top - 2, WALL.x1 - WALL.x0, 4);
  // the culvert
  c.fillStyle = '#060607'; c.beginPath();
  c.moveTo(CULVERT.x - CULVERT.w / 2, WALL.base); c.lineTo(CULVERT.x - CULVERT.w / 2, WALL.base - CULVERT.h * 0.55);
  c.quadraticCurveTo(CULVERT.x, WALL.base - CULVERT.h * 1.25, CULVERT.x + CULVERT.w / 2, WALL.base - CULVERT.h * 0.55);
  c.lineTo(CULVERT.x + CULVERT.w / 2, WALL.base); c.closePath(); c.fill();
  c.strokeStyle = '#6a6a70'; c.lineWidth = 3; c.stroke();
  // the breach
  if (breached) {
    c.fillStyle = '#08080a'; c.beginPath(); BREACH.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
    for (let i = 0; i < 140; i++) {
      const x = R.range(840, 1040), y = R.range(420, 480), s = R.range(4, 13);
      c.fillStyle = R() < 0.5 ? '#3b3a3e' : '#2a292c'; c.beginPath(); c.ellipse(x, y, s, s * 0.6, R() * 3, 0, 6.283); c.fill();
    }
  }

  // the Hornburg: rock, outer wall and keep
  rockFill([[-500, 452], [470, 452], [520, 500], [610, 566], [560, 620], [380, 660], [-500, 720]], 452, 720, '#2f2e32', '#111114');
  // the causeway up to the gate
  c.fillStyle = '#3c3a38'; c.beginPath(); c.moveTo(434, 452); c.lineTo(612, 566); c.lineTo(640, 566); c.lineTo(452, 446); c.closePath(); c.fill();
  c.strokeStyle = '#57544f'; c.lineWidth = 3; c.beginPath(); c.moveTo(452, 446); c.lineTo(640, 566); c.stroke();
  // the keep, tall behind the outer wall
  const kg = c.createLinearGradient(KEEP.x0, 0, KEEP.x1, 0); kg.addColorStop(0, '#3e3d41'); kg.addColorStop(1, '#232226');
  c.fillStyle = kg; c.fillRect(KEEP.x0, KEEP.top, KEEP.x1 - KEEP.x0, HB.top - KEEP.top + 6);
  c.fillStyle = '#4a494e';
  for (let x = KEEP.x0 - 6; x < KEEP.x1 + 6; x += 18) c.fillRect(x, KEEP.top - 16, 11, 16);
  c.fillRect(KEEP.x0 - 8, KEEP.top - 3, KEEP.x1 - KEEP.x0 + 16, 6);
  for (let y = KEEP.top + 20; y < HB.top; y += 14) { c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(KEEP.x0, y, KEEP.x1 - KEEP.x0, 1.2); }
  // the outer wall
  const hg = c.createLinearGradient(0, HB.top, 0, HB.base); hg.addColorStop(0, '#525156'); hg.addColorStop(1, '#2c2b2f');
  c.fillStyle = hg; c.fillRect(HB.x0, HB.top, HB.x1 - HB.x0, HB.base - HB.top);
  for (let row = 0, y = HB.top + 12; y < HB.base; row++, y += 12) {
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(HB.x0, y, HB.x1 - HB.x0, 1.2);
    for (let x = HB.x0 + (row % 2) * 15; x < HB.x1; x += 30) c.fillRect(x, y - 11, 1.2, 11);
  }
  c.fillStyle = '#5c5b60';
  for (let x = HB.x0; x < HB.x1; x += 20) c.fillRect(x, HB.top - 13, 12, 13);
  // the gate arch (doors are drawn live, as they take damage)
  c.fillStyle = '#0a0909'; c.beginPath();
  c.moveTo(GATE.x0, GATE.base); c.lineTo(GATE.x0, GATE.top + 18); c.quadraticCurveTo(GATE.x, GATE.top - 12, GATE.x1, GATE.top + 18); c.lineTo(GATE.x1, GATE.base); c.closePath(); c.fill();
  c.strokeStyle = '#6b6a70'; c.lineWidth = 3; c.stroke();
  return { cv, X0, Y0, k };
}

function paintClouds() {
  const cv = canvas(800, 260), c = cv.getContext('2d'), n = noise2(3), img = c.createImageData(800, 260);
  for (let y = 0; y < 260; y++) for (let x = 0; x < 800; x++) {
    const v = n(x / 110, y / 55, 5), a = clamp((v - 0.42) * 2.4, 0, 1), i = (y * 800 + x) * 4;
    img.data[i] = 34 + v * 30; img.data[i + 1] = 38 + v * 30; img.data[i + 2] = 50 + v * 34; img.data[i + 3] = a * 235 * (1 - y / 330);
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// ------------------------------------------------------------------ the game
export function create(env) {
  const { stage, sound, ui } = env;
  const D = DIFF[env.difficulty] || DIFF.rider;
  const R = rng((Date.now() & 0xffff) + 7);
  const fx = new Particles(1600);
  const clouds = paintClouds();
  let art = null;
  let S = null;            // the state of the battle
  let checkpoint = null;   // a copy of S at the start of the current stage
  let L = null;            // the loop
  let pointer = null;
  let rain = [];
  let rafHud = 0;
  let uid = 1;

  function fresh() {
    return {
      phase: -1, pt: 0, clock: 0, over: false, paused: false, resolve: null,
      vcd: 0, vwarn: 0, morale: D.morale, arrows: D.arrows, gateHp: 100, gateBroken: 0, breached: false,
      sectors: SECTORS.map((s) => ({ ...s, cd: 0, fireAcc: 0, meleeAcc: 0, lost: false, flash: 0 })),
      dike: { men: 150, retreat: false, saved: 0, lostMen: 0, done: false },
      heroes: Object.fromEntries(Object.entries(HEROES).map(([id, h]) => [id, { id, ...h, count: 0, cd: 0, active: 0, down: false, shoot: 0, hit: 0 }])),
      culvert: { threat: 0, guard: null, fuse: 0, seen: false },
      foes: [], ladders: [], ram: null, shots: [], runners: [], riders: [], trees: [], gandalf: null, erk: [],
      sally: null, charge: null, horn: false, fallback: null,
      flash: 0, nextBolt: 6, bolt: null, rainK: 1, dawn: 0, shake: 0,
      sel: null, hover: null, mark: null,
      timers: { spawn: 0, ladder: 4, archer: 8, creep: 0 },
      stats: { kills: 0, volleys: 0, ladders: 0, rams: 0, sappers: 0, saved: 0, lostMen: 0, breachDelay: 0, eomerSaved: null, beechbone: null, trampled: 0, wood: 0, startMen: 0 },
      events: {}, later: [],
    };
  }

  // ---------------------------------------------------------------- helpers
  /** Run fn after `sec` seconds of battle time (paused time does not count). */
  const after = (sec, fn) => S.later.push({ t: sec, fn });
  const sector = (id) => S.sectors.find((s) => s.id === id);
  const active = () => S.sectors.filter((s) => !s.lost && (!S.breached || s.id === 'gate' || s.id === 'west'));
  const menTotal = () => active().reduce((a, s) => a + Math.max(0, s.men), 0);
  const sectorAt = (x) => S.sectors.find((s) => x >= s.x0 && x < s.x1);
  const heroAt = (sid) => Object.values(S.heroes).filter((h) => !h.down && h.at === sid);
  function credit(sid, n = 1, prefer) {
    // who struck the blow: the sector's heroes in proportion to their strength, else the Riders
    const hs = heroAt(sid).filter((h) => MELEE[h.id] > 0);
    const men = Math.max(0, sector(sid)?.men ?? 0) / 200 * 0.75;
    for (let i = 0; i < n; i++) {
      let r = R() * (men + hs.reduce((a, h) => a + MELEE[h.id] * (h.active > 0 ? 3 : 1), 0));
      let who = null;
      for (const h of hs) { r -= MELEE[h.id] * (h.active > 0 ? 3 : 1); if (r < 0) { who = h; break; } }
      if (prefer && S.heroes[prefer] && hs.includes(S.heroes[prefer])) who = S.heroes[prefer];
      if (who) who.count++; else S.stats.kills++;
    }
  }
  function kill(e, by) {
    if (e.dead) return;
    e.dead = true; e.fade = 0.6;
    if (by === 'legolas' || by === 'gimli') S.heroes[by].count++;
    else if (by !== 'none') S.stats.kills++;
    const s = sc(e.y);
    fx.burst(4, { x: e.x, y: e.y - 18 * s, rgb: '255,210,140', kind: 'dot', size: 2 * s, speed: 60 * s, life: 0.35, add: true });
    if (e.kind === 'sapper') sapperBurst(e);
  }
  function hurt(e, dmg, by) { e.hp -= dmg; if (e.hp <= 0) kill(e, by); }

  function spawn(kind, x, opts = {}) {
    const st = { orc: [1, 46], uruk: [2, 40], dun: [1, 50], archer: [1, 40], carrier: [1, 42], bearer: [2, 30], sapper: [2, 36], creep: [1, 46] }[kind];
    const e = {
      id: uid++, kind, x, y: opts.y ?? R.range(930, 980), hp: st[0], speed: st[1] * R.range(0.85, 1.15), path: opts.path ? [...opts.path] : [], role: opts.role || 'assault',
      sector: opts.sector || null, state: 'march', ph: R() * 10, face: x > 800 ? -1 : 1, torch: opts.torch ?? R() < 0.16, t: 0, shootT: R.range(1, 3), tx: opts.tx, ty: opts.ty,
    };
    S.foes.push(e);
    return e;
  }
  function assaultTarget(s) {
    if (s.id === 'gate') { const x = R.range(s.lad[0], s.lad[1]); return { path: [...GATE_PATH, [x, s.base + R.range(-2, 6)]] }; }
    const x = R.range(s.lad[0], s.lad[1]);
    return { path: [[x + R.range(-90, 90), R.range(600, 700)], [x, s.base + R.range(0, 14)]] };
  }
  function pickSector(weights) {
    const list = active().filter((s) => weights[s.id]);
    let tot = list.reduce((a, s) => a + weights[s.id], 0), r = R() * tot;
    for (const s of list) { r -= weights[s.id]; if (r <= 0) return s; }
    return list[0];
  }
  function spawnAssault(weights, n = 1) {
    for (let i = 0; i < n; i++) {
      const s = pickSector(weights); if (!s) return;
      const r = R(), kind = r < 0.38 ? 'uruk' : r < 0.62 ? 'dun' : 'orc';
      const { path } = assaultTarget(s);
      spawn(kind, s.id === 'gate' ? R.range(560, 860) : clamp(path[0][0] + R.range(-200, 200), 120, 1520), { path, sector: s.id, role: 'assault' });
    }
  }
  function spawnLadder(weights) {
    const s = pickSector(weights); if (!s) return;
    let x = R.range(s.lad[0], s.lad[1]);
    if (s.id === 'mid' && Math.abs(x - CULVERT.x) < 50) x += 80;
    const L = { id: uid++, x, y: 960, sector: s.id, top: s.top + 2, base: s.base, state: 'carried', raise: 0, push: 0, fall: 0, climbers: [], carriers: [], next: 0 };
    const path = s.id === 'gate' ? [...GATE_PATH, [x, s.base + 4]] : [[x + R.range(-60, 60), 660], [x, s.base + 6]];
    const sx = s.id === 'gate' ? R.range(600, 760) : clamp(x + R.range(-160, 160), 120, 1520);
    for (let i = 0; i < 4; i++) L.carriers.push(spawn('carrier', sx + (i - 1.5) * 14, { path: path.map(([px, py]) => [px + (i - 1.5) * 12, py]), sector: s.id, role: 'carrier', torch: false }));
    S.ladders.push(L);
    spawnAssault({ [s.id]: 1 }, 4);
  }
  function spawnArchers(n) {
    for (let i = 0; i < n; i++) {
      const s = pickSector({ west: 1, mid: 1, east: 1, gate: 0.6 }); if (!s) return;
      const x = clamp(s.cx + R.range(-220, 220), 150, 1500), y = R.range(570, 700);
      spawn('archer', x + R.range(-60, 60), { path: [[x, y]], sector: s.id, role: 'archer' });
    }
  }
  function spawnRam() {
    const bearers = [];
    for (let i = 0; i < 8; i++) bearers.push(spawn('bearer', 700 + (i % 2 ? 12 : -12), { y: 960 + i * 9, path: RAM_PATH.map(([x, y]) => [x + (i % 2 ? 9 : -9), y + Math.floor(i / 2) * 8]), role: 'bearer', sector: 'gate', torch: false }));
    S.ram = { bearers, x: 700, y: 960, hitT: 2, state: 'move', warned: false };
    for (let i = 0; i < 6; i++) spawn('uruk', 680 + R.range(-60, 60), { path: [...GATE_PATH, [R.range(470, 540), R.range(480, 520)]], role: 'guard', sector: 'gate' });
    ui.toast('A great ram is coming up the causeway!', 3400, 'red');
    sound.play('shout', 0.9);
  }
  function spawnSappers(n, escorts) {
    for (let i = 0; i < n; i++) spawn('sapper', CULVERT.x + R.range(-260, 260), { path: [[CULVERT.x + R.range(-120, 120), 640], [CULVERT.x + R.range(-8, 8), CULVERT.y + 6]], role: 'sapper', torch: false });
    for (let i = 0; i < escorts; i++) spawn('uruk', CULVERT.x + R.range(-280, 280), { path: [[CULVERT.x + R.range(-150, 150), 640], [CULVERT.x + R.range(-60, 60), WALL.base + R.range(4, 16)]], role: 'assault', sector: 'mid' });
    if (!S.culvert.seen) { S.culvert.seen = true; ui.toast('Bearers with a burning load, making for the culvert!', 3600, 'red'); }
  }
  function sapperBurst(e) {
    const s = sc(e.y);
    fx.burst(26, { x: e.x, y: e.y - 14 * s, rgb: '255,170,60', kind: 'glow', size: 14 * s, speed: 120 * s, life: 0.6, add: true });
    fx.burst(14, { x: e.x, y: e.y - 10 * s, rgb: '60,55,50', kind: 'smoke', size: 10 * s, grow: 30, speed: 40, life: 1.6 });
    sound.play('pop', 0.8);
    for (const o of S.foes) if (!o.dead && o !== e && dist(o.x, o.y, e.x, e.y) < 80 * s) kill(o, 'none');
    S.stats.sappers++;
  }

  // ---------------------------------------------------------------- volleys and arrows
  function shoot(x0, y0, x1, y1, dur, onLand, kind = 'arrow') { S.shots.push({ x0, y0, x1, y1, t: 0, dur, onLand, kind, arc: kind === 'bolt' ? 20 : 40 + Math.abs(y1 - y0) * 0.12 }); }
  function volley(x, y) {
    if (S.phase < 0 || S.phase > 3) return;
    const list = active().filter((s) => s.men > 15);
    if (!list.length) return;
    const near = list.slice().sort((a, b) => Math.abs(a.cx - x) - Math.abs(b.cx - x));
    const s = near[0];
    if (S.vcd > 0) { if (S.vwarn <= 0) { S.vwarn = 4; ui.toast('The archers are still drawing…', 1000); } return; }
    let n = Math.min(28, Math.floor(s.men / 7));
    const stones = S.arrows <= 0;
    if (!stones) { n = Math.min(n, S.arrows); S.arrows -= n; }
    S.vcd = D.cd * (stones ? 1.4 : 1);
    S.stats.volleys++;
    const R0 = (stones ? 36 : 62) * sc(y);
    for (let i = 0; i < (stones ? 8 : n); i++) {
      const sx = R.range(Math.max(s.x0, 80), Math.min(s.x1, 1420)), tx = x + R.range(-R0, R0), ty = y + R.range(-R0, R0) * 0.45;
      shoot(sx, s.top - 6, tx, ty, R.range(0.5, 0.68), null, stones ? 'stone' : 'arrow');
    }
    S.mark = { x, y, r: R0, t: 0.7, stones };
    sound.play('volley', stones ? 0.5 : 1);
    after(0.6, () => {
      const p = stones ? 0.4 : (S.flash > 0.25 ? 0.92 : 0.62 - S.rainK * 0.1);
      let hits = 0;
      for (const e of S.foes) {
        if (e.dead || e.state === 'top' || e.state === 'climb') continue;
        if (stones && e.y > 520) continue;
        if (dist(e.x, e.y, x, y) > R0 * 1.15) continue;
        const shield = e.kind === 'bearer' ? 0.28 : 1;
        if (R() < p * shield) { hurt(e, 1, 'men'); hits++; }
      }
      if (hits > 4) sound.play('clash', 0.5);
    });
  }
  function autoFire(s, dt) {
    if (S.arrows <= 0 || s.men <= 0) return;
    s.fireAcc += dt * (s.men / 150) * (1 - S.rainK * 0.15);
    while (s.fireAcc >= 1) {
      s.fireAcc -= 1;
      let best = null, bd = 1e9;
      for (let i = 0; i < 6; i++) {
        const e = S.foes[Math.floor(R() * S.foes.length)];
        if (!e || e.dead || e.state === 'top' || e.y > 780 || e.x < s.x0 - 260 || e.x > s.x1 + 260) continue;
        const d = (e.state === 'climb' ? 0 : 100) + (e.kind === 'sapper' ? -80 : 0) + (e.state === 'shoot' ? -60 : 0) + Math.abs(e.x - s.cx) * 0.3 + R() * 60;
        if (d < bd) { bd = d; best = e; }
      }
      if (!best) return;
      S.arrows--;
      const tx = best.x, ty = best.state === 'climb' ? best.y - 10 : best.y - 14 * sc(best.y), target = best;
      shoot(R.range(Math.max(s.x0, 80), Math.min(s.x1, 1420)), s.top - 6, tx, ty, R.range(0.4, 0.6), () => {
        const p = (target.state === 'climb' ? 0.5 : 0.3) * (target.kind === 'bearer' ? 0.25 : 1) + (S.flash > 0.25 ? 0.25 : 0);
        if (!target.dead && R() < p) hurt(target, 1, 'men');
      });
    }
  }

  // ---------------------------------------------------------------- heroes
  function useAbility(id) {
    const h = S.heroes[id];
    if (!h || h.down || h.cd > 0 || S.phase < 0 || S.phase > 3 || S.sally) return;
    h.cd = h.cdMax;
    if (id === 'legolas') { h.active = 4; ui.toast('Legolas draws faster than the eye can follow.', 2000, 'gold'); sound.play('bow'); }
    if (id === 'gimli') {
      h.active = 5; sound.play('clash'); sound.play('shout', 0.5);
      ui.toast(h.at === 'caves' ? 'Baruk Khazâd! Gimli’s axe in the caves.' : 'Baruk Khazâd! Khazâd ai-mênu!', 2200, 'gold');
      const L = S.ladders.find((l) => l.sector === h.at && l.state === 'up'); if (L) L.push = 1;
    }
    if (id === 'aragorn') {
      const foes = S.foes.filter((e) => !e.dead && e.state === 'top' && e.sector === h.at);
      for (const e of foes) { kill(e, 'none'); h.count++; }
      S.morale = clamp(S.morale + 10, 0, 100); h.active = 3;
      ui.toast('Andúril! Aragorn clears the wall, and hearts rise.', 2400, 'gold'); sound.play('clash');
    }
    if (id === 'eomer') {
      S.gateHp = clamp(S.gateHp + 18, 0, 100); S.morale = clamp(S.morale + 7, 0, 100); h.active = 3;
      const s = sector(h.at); if (s) for (const e of S.foes) if (!e.dead && e.state === 'top' && e.sector === s.id && R() < 0.6) { kill(e, 'none'); h.count++; }
      ui.toast('Éomer and his men brace the gate and clear the battlements.', 2400, 'gold'); sound.play('shout', 0.6);
    }
  }
  function placeHero(id, where) {
    const h = S.heroes[id];
    if (!h || h.down) return;
    if (where === 'caves') return;
    if (h.at === 'caves') { ui.toast('Gimli is cut off in the caves. He will fight on there.', 2200); return; }
    h.at = where;
    ui.toast(`${h.name} goes to ${where === 'culvert' ? 'the culvert' : sector(where).name.toLowerCase()}.`, 1600);
    sound.play('tick');
  }
  function updateHeroes(dt) {
    for (const h of Object.values(S.heroes)) {
      h.cd = Math.max(0, h.cd - dt); h.active = Math.max(0, h.active - dt); h.hit = Math.max(0, h.hit - dt);
      if (h.down) continue;
      if (h.id === 'legolas' && (h.at !== 'culvert')) {
        h.shoot -= dt;
        if (h.shoot <= 0) {
          h.shoot = h.active > 0 ? 0.45 : 3.6;
          const s = sector(h.at); if (!s || s.lost) continue;
          // the closest danger: a climber near the top, a sapper, then anything near the wall
          let best = null, bd = 1e9;
          for (const e of S.foes) {
            if (e.dead || e.state === 'top' || e.y > 820) continue;
            const dx = Math.abs(e.x - s.cx); if (dx > 520) continue;
            const d = (e.state === 'climb' ? -200 - e.h * 100 : 0) + (e.kind === 'sapper' ? -260 : 0) + (e.state === 'shoot' ? -120 : 0) + (e.role === 'bearer' ? -40 : 0) + dx * 0.5 + (e.y - 440) * 0.4;
            if (d < bd) { bd = d; best = e; }
          }
          if (best) {
            const target = best, sx = clamp(s.cx + 18, s.x0 + 10, s.x1 - 10);
            shoot(sx, s.top - 12, target.x, target.state === 'climb' ? target.y - 10 : target.y - 14 * sc(target.y), 0.32, () => { if (!target.dead) hurt(target, 2, 'legolas'); }, 'elf');
          }
        }
      }
      if (h.id === 'gimli' && h.at === 'caves' && S.phase <= 3) {
        h.shoot -= dt;
        if (h.shoot <= 0) { h.shoot = h.active > 0 ? 0.5 : R.range(2.4, 4); h.count++; }
      }
    }
  }

  // ---------------------------------------------------------------- the stages
  const DIKE_ROLE = (x) => (x > DIKE.gap0 && x < DIKE.gap1 ? 'slip' : 'dike');
  function beginPhase(i) {
    S.phase = i; S.pt = 0;
    const id = PHASES[i].id;
    S.timers = { spawn: 0, ladder: id === 'wall' ? 3 : 6, archer: 6, creep: 0 };
    sound.bed('rain', S.rainK); sound.bed('wind', 0.5);
    sound.bed('drums', [0.55, 0.8, 0.9, 1, 0][i]);
    if (id === 'culvert') { S.arrows += 1200; ui.toast('Arrows come up from the stores of the Hornburg: +1200.', 2800, 'gold'); }
    if (id === 'hornburg') { S.arrows += 600; ui.toast('The last arrows are shared out in the Hornburg: +600.', 2800, 'gold'); }
    buildHud();
    if (id === 'dawn') startDawn();
    const notes = { dike: [[6, 'helm'], [55, 'helms-dike']], wall: [[8, 'deeping-wall'], [60, 'uruk-hai'], [125, 'dunlendings']], culvert: [[10, 'timeline'], [95, 'fords']], hornburg: [[25, 'erkenbrand'], [100, 'gandalf']], dawn: [] }[id];
    for (const [t, entry] of notes) after(t, () => loreNote(entry));
  }
  function endPhase(result = 'next') { if (S.resolve) { const r = S.resolve; S.resolve = null; r(result); } }

  function updatePhase(dt) {
    const P = PHASES[S.phase], id = P.id, T = S.timers;
    S.pt += dt;
    if (id !== 'dawn') S.clock = PHASES.slice(0, S.phase).reduce((a, p) => a + p.dur, 0) + Math.min(S.pt, P.dur);

    if (id === 'dike') {
      if (!S.dike.retreat) {
        T.spawn += dt * 1.65 * D.spawn * (S.pt < 70 ? 1 : 0.5);
        while (T.spawn >= 1) {
          T.spawn -= 1;
          const x = R.range(90, 1500), r = R(), kind = r < 0.35 ? 'uruk' : r < 0.6 ? 'dun' : 'orc';
          const role = DIKE_ROLE(x);
          spawn(kind, x, { role, path: role === 'slip' ? [[x, DIKE.y + 20], [x, 640], [clamp(x, 790, 1080), WALL.base + 10]] : [[x, DIKE.y + 22]], sector: 'mid' });
        }
        if (S.pt > 95 || S.dike.men < 18) { if (!S.dike.retreat) startRetreat(S.dike.men < 18 ? 'auto' : 'late'); }
      }
      if (S.dike.retreat && !S.runners.length && !S.dike.done) { S.dike.done = true; after(1.2, () => endPhase()); }
    }

    if (id === 'wall' || id === 'culvert' || id === 'hornburg') {
      const W = id === 'hornburg' ? { gate: 1.1, west: 1 } : { gate: 0.5, west: 1, mid: 1.15, east: 0.8 };
      const rate = id === 'wall' ? 1.05 : id === 'culvert' ? 0.85 : 1.25;
      const ramp = id === 'hornburg' ? 1 + Math.min(S.pt, 150) / 300 : 1;
      T.spawn += dt * rate * D.spawn * ramp;
      while (T.spawn >= 1) { T.spawn -= 1; spawnAssault(W); }
      T.ladder -= dt;
      if (T.ladder <= 0) { T.ladder = id === 'wall' ? 12 : id === 'culvert' ? 15 : 10.5; spawnLadder(W); if (R() < 0.7 * D.spawn) spawnLadder(W); }
      T.archer -= dt;
      if (T.archer <= 0) { T.archer = id === 'hornburg' ? 14 : 17; spawnArchers(Math.round(3 * D.spawn)); }
      if (id === 'wall' && !S.events.ram1 && S.pt > 55) { S.events.ram1 = true; spawnRam(); }
      if (id === 'hornburg' && !S.events.ram2 && S.pt > 30) { S.events.ram2 = true; spawnRam(); }
      if (id === 'hornburg' && !S.events.ram3 && S.pt > 105) { S.events.ram3 = true; spawnRam(); }
    }

    if (id === 'culvert' && !S.breached) {
      if (S.pt > 6) {
        T.creep += dt * 0.42 * D.spawn;
        while (T.creep >= 1) { T.creep -= 1; spawn('creep', CULVERT.x + R.range(-300, 300), { path: [[CULVERT.x + R.range(-140, 140), 620], [CULVERT.x + R.range(-10, 10), CULVERT.y + 4]], role: 'creep', torch: false }); }
      }
      for (const [k, at, n, esc2] of [['s1', 28, 2, 4], ['s2', 64, 2, 6], ['s3', 98, 3, 6], ['s4', 124, 3, 10]]) {
        if (!S.events[k] && S.pt > at) { S.events[k] = true; spawnSappers(n, esc2); }
      }
      if (S.pt > P.dur) breach('fire');
    }

    if (id === 'hornburg') {
      S.dawn = clamp((S.pt - 120) / 45, 0, 1);
      S.rainK = 1 - S.dawn * 0.85; sound.bed('rain', S.rainK);
      if (!S.events.parley && S.pt > 116) { S.events.parley = true; parley(); }
      if (S.pt > P.dur) endPhase();
    }
    if (id === 'wall' && S.pt > P.dur) endPhase();
  }

  function startRetreat(why) {
    S.dike.retreat = true;
    ui.prompt('retreat', null);
    const n = Math.ceil(S.dike.men / 5);
    for (let i = 0; i < n; i++) {
      let x = R.range(120, 1480); if (x > DIKE.gap0 - 10 && x < DIKE.gap1 + 10) x += 120;
      S.runners.push({ x, y: DIKE.y - 6, men: 5, path: [[lerp(x, 640, 0.45), 680], [640, 610], [600, 566], [520, 506], [446, 462], [404, 450]], ph: R() * 10, speed: R.range(88, 105) });
    }
    S.dike.men = 0;
    for (const e of S.foes) if (!e.dead && (e.state === 'dike' || e.role === 'dike')) { e.role = 'chase'; e.state = 'chase'; e.speed *= 1.2; }
    ui.toast(why === 'auto' ? 'Gamling’s line breaks! The men run for the gate. Cover them!' : 'Gamling’s men fall back to the Hornburg. Cover them!', 3200, 'gold');
    sound.play('shout', 0.7);
  }

  function breach(cause) {
    if (S.breached) return;
    S.breached = true;
    S.stats.breachDelay = Math.round(S.pt);
    const x = CULVERT.x, y = WALL.base - 20;
    S.shake = 22; S.flash = 1.2;
    sound.play('boom', 1); sound.play('thunder', 0.6);
    fx.burst(60, { x, y, rgb: '255,180,80', kind: 'glow', size: 22, speed: 260, life: 0.9, add: true, g: 120 });
    fx.burst(70, { x, y: y - 40, rgb: '70,68,70', kind: 'chunk', size: 7, speed: 300, life: 1.6, g: 520, spin: 9 });
    fx.burst(40, { x, y: y - 50, rgb: '45,42,40', kind: 'smoke', size: 18, grow: 40, speed: 60, life: 3.2, vy: -30 });
    art = paintBackdrop(stage.detail, true);
    // the wall's centre and east are lost: what stands on them must run or die
    const lostMen = ['mid', 'east'].reduce((a, id) => a + Math.max(0, sector(id).men), 0);
    for (const id of ['mid', 'east']) { const s = sector(id); s.lost = true; s.men = 0; }
    for (const L of S.ladders) if (L.sector === 'mid' || L.sector === 'east') L.dead = true;
    for (const e of S.foes) {
      if (e.dead) continue;
      if ((e.sector === 'mid' || e.sector === 'east') && (e.state === 'top' || e.state === 'climb')) { e.dead = true; e.fade = 0.2; }
      else if (e.sector === 'mid' || e.sector === 'east' || e.role === 'creep' || e.role === 'sapper') { e.role = 'breach'; e.state = 'march'; e.path = [[clamp(e.x, 880, 990), 470], [935, 420]]; }
    }
    // heroes on the lost wall fall back, all but a dwarf by the culvert
    for (const h of Object.values(S.heroes)) {
      if (h.down) continue;
      if (h.id === 'gimli' && (h.at === 'culvert' || h.at === 'mid')) { h.at = 'caves'; ui.toast('Gimli is cut off behind the wall, fighting in the caves.', 3200, 'gold'); after(14, () => loreNote('aglarond')); }
      else if (h.at === 'mid' || h.at === 'east' || h.at === 'culvert') h.at = 'west';
    }
    S.culvert.threat = 0;
    S.morale = clamp(S.morale - 15, 0, 100);
    S.fallback = { t: 7, men: lostMen, done: false };
    ui.prompt('fallback', 'Fall back to the Hornburg!', 'Call the wall’s defenders in before they are cut off', () => fallBack(true), 'red');
    ui.toast(cause === 'fire' ? 'The culvert bursts with a flash and a roar. The wall is broken!' : 'The blasting fire bursts in the culvert. The wall is broken!', 3800, 'red');
    loreNote('blasting-fire');
  }
  function fallBack(quick) {
    const F = S.fallback; if (!F || F.done) return;
    F.done = true; ui.prompt('fallback', null);
    const saved = Math.round(F.men * (quick ? 0.75 : 0.32));
    sector('gate').men += Math.round(saved * 0.55); sector('west').men += saved - Math.round(saved * 0.55);
    S.stats.lostMen += F.men - saved;
    ui.toast(quick ? `${saved} men reach the Hornburg.` : `Too late: only ${saved} men reach the Hornburg.`, 2800, quick ? 'gold' : 'red');
    after(1.5, () => endPhase());
  }

  async function parley() {
    S.paused = true;
    await ui.card({ kicker: 'Before dawn', title: 'Aragorn on the gate-tower', html: `<p>In the last dark hour Aragorn stood above the gate and called down to the enemy to go while they could. They jeered at him and asked who he was to bid them. He told them that dawn was coming, and that none who stayed would be spared.</p><p>They laughed. But some of them looked over their shoulders. <b>Keep the gate a little longer.</b></p>` });
    if (S) S.paused = false;
  }

  // ---------------------------------------------------------------- dawn and the charge
  function startDawn() {
    S.dawn = 1; S.rainK = 0.1; sound.bed('rain', 0.1); sound.bed('drums', 0);
    for (const e of S.foes) if (!e.dead && (e.state === 'top' || e.state === 'climb')) { e.dead = true; e.fade = 0.3; }
    for (const L of S.ladders) L.dead = true;
    ui.prompt('horn', 'Sound the Horn of Helm', 'And ride out with the King', () => horn());
  }
  function horn() {
    if (S.horn) return;
    S.horn = true; ui.prompt('horn', null);
    sound.play('horn', 1);
    setTimeout(() => sound.play('horn', 0.6), 2600);
    S.flash = 0.6; S.shake = 6;
    ui.toast('The Horn of Helm! Its echoes roll from the mountains, as if a host stood in every cleft.', 4200, 'gold');
    S.hornBy = S.pt > 39.5 ? 'auto' : 'you'; loreNote('dawn');
    for (const e of S.foes) if (!e.dead) { e.state = 'cower'; e.cower = R.range(1.2, 2.6); }
    const lead = { x: 420, y: 462, vx: 30, vy: 20, face: 1, ph: 0, horse: '#e9e4d6', helm: '#e8c45a', color: '#2c5f2a', banner: true };
    S.riders = [lead];
    const names = ['aragorn', 'eomer'].filter((k) => !S.heroes[k].down);
    for (let i = 0; i < 22; i++) {
      const hero = names[i];
      S.riders.push({ x: 404, y: 452, slot: i, face: 1, ph: R() * 10, horse: hero ? '#2a211a' : R.pick(['#5a4532', '#3d2f22', '#6b5a48', '#7b6650']), helm: hero ? '#c9d2dc' : '#9a8a5a', color: hero === 'aragorn' ? '#2f3a46' : hero === 'eomer' ? '#5a4a1e' : '#2f5a2c', hero, banner: i === 3 });
    }
    S.charge = { t: 0, tx: 760, ty: 640, lead };
  }
  function updateCharge(dt) {
    const C = S.charge; if (!C) return;
    C.t += dt;
    const L = C.lead, s = sc(L.y);
    const ax = C.tx - L.x, ay = C.ty - L.y, d = Math.hypot(ax, ay) || 1, sp = 320 * s;
    L.vx = lerp(L.vx, (ax / d) * sp * Math.min(1, d / 60), dt * 3); L.vy = lerp(L.vy, (ay / d) * sp * Math.min(1, d / 60), dt * 3);
    L.x = clamp(L.x + L.vx * dt, 60, 1560); L.y = clamp(L.y + L.vy * dt, 452, 960);
    if (Math.abs(L.vx) > 5) L.face = Math.sign(L.vx);
    const ang = Math.atan2(L.vy, L.vx || 0.001);
    for (const r of S.riders) {
      if (r === L) continue;
      const row = Math.floor((r.slot + 1) / 2) + 1, side = r.slot % 2 ? 1 : -1, back = row * 26 * s, wide = row * 18 * s * side;
      const tx = L.x - Math.cos(ang) * back - Math.sin(ang) * wide, ty = L.y - Math.sin(ang) * back + Math.cos(ang) * wide;
      r.x = lerp(r.x, tx, dt * 4); r.y = lerp(r.y, clamp(ty, 450, 980), dt * 4); r.face = L.face;
    }
    for (const r of S.riders) for (const e of S.foes) {
      if (e.dead) continue;
      if (Math.abs(e.x - r.x) < 26 * sc(r.y) && Math.abs(e.y - r.y) < 16 * sc(r.y)) { kill(e, r.hero ? 'none' : 'none'); S.stats.trampled++; if (r.hero) S.heroes[r.hero].count++; if (R() < 0.15) sound.play('clash', 0.4); }
    }
    // the White Rider and Erkenbrand on the hill to the west of the coomb (the right of the field)
    if (C.t > 9 && !S.gandalf) {
      S.gandalf = { x: 1500, y: 470, t: 0 };
      for (let i = 0; i < 40; i++) S.erk.push({ x: 1560 + R.range(0, 160), y: R.range(470, 620), ph: R() * 10, speed: R.range(60, 80), face: -1, horse: R.pick(['#4a3a2a', '#5a4a3a']), helm: '#9aa0a8', color: '#3a4a5a' });
      ui.toast('On the ridge to the west, a rider in white: Gandalf has come, and Erkenbrand of the Westfold with him!', 4200, 'gold');
      sound.play('shout', 1);
    }
    if (S.gandalf) {
      const G = S.gandalf; G.t += dt;
      G.x = lerp(1500, 1180, Math.min(1, G.t / 9)); G.y = lerp(470, 720, Math.min(1, G.t / 9));
      for (const r of S.erk) { r.x -= r.speed * sc(r.y) * dt * 1.4; r.y += r.speed * 0.5 * sc(r.y) * dt; }
      for (const e of S.foes) {
        if (e.dead) continue;
        if (dist(e.x, e.y, G.x, G.y) < 120) { kill(e, 'none'); S.stats.trampled++; }
        if (e.state !== 'cower') { e.state = 'flee'; e.role = 'flee'; e.path = [[e.x + R.range(-80, 80), 990]]; }
        for (const r of S.erk) if (Math.abs(e.x - r.x) < 22 * sc(r.y) && Math.abs(e.y - r.y) < 14 * sc(r.y)) { kill(e, 'none'); break; }
      }
    }
    if (C.t > 13 && !S.trees.length) {
      for (let i = 0; i < 26; i++) S.trees.push({ x: -100 + i * 72 + R.range(-25, 25), y: R.range(850, 905), h: R.range(170, 260), grow: 0, ph: R() * 10, seed: R() });
      ui.toast('And across the mouth of the coomb stands a wood that was not there at dusk.', 4200, 'gold');
      loreNote('huorns');
      sound.play('whoosh', 0.9);
    }
    for (const t of S.trees) t.grow = Math.min(1, t.grow + dt * 0.25);
    if (S.trees.length) for (const e of S.foes) if (!e.dead && e.y > 820 && R() < dt * 2) { e.dead = true; e.fade = 0.8; e.wood = true; S.stats.wood++; fx.burst(6, { x: e.x, y: e.y - 20, rgb: '20,30,18', kind: 'smoke', size: 10, grow: 20, speed: 20, life: 1.2 }); }
    const left = S.foes.filter((e) => !e.dead).length;
    if ((C.t > 20 && left < 6) || C.t > 44) { if (!S.events.won) { S.events.won = true; after(2.5, () => endPhase()); } }
  }

  // ---------------------------------------------------------------- the sally
  function sally() {
    if (S.sally || !S.ram || S.ram.state === 'broken') return;
    const a = S.heroes.aragorn, e = S.heroes.eomer;
    if (a.down || e.down) { ui.toast('Aragorn and Éomer are both needed for the sally.', 2000); return; }
    ui.prompt('sally', null);
    S.sally = { t: 0, dur: 10, peril: null, at: { aragorn: [458, 482], eomer: [486, 496] }, strikes: 0 };
    a.at = 'sally'; e.at = 'sally';
    ui.toast('Out of the postern! Tap the enemy round the gate to strike.', 2600, 'gold');
    sound.play('shout', 0.9);
  }
  function updateSally(dt) {
    const X = S.sally; if (!X) return;
    X.t += dt;
    const near = S.foes.filter((e) => !e.dead && !e.peril && dist(e.x, e.y, 470, 490) < 190);
    X.auto = (X.auto || 0) + dt * 2.2;
    while (X.auto >= 1 && near.length) {
      X.auto -= 1;
      const e = near.shift(); kill(e, 'none'); (R() < 0.55 ? S.heroes.aragorn : S.heroes.eomer).count++;
      sound.play('clash', 0.6);
    }
    for (const [k, p] of Object.entries(X.at)) { const tgt = near[0] || { x: 480, y: 500 }; p[0] = lerp(p[0], tgt.x - (k === 'aragorn' ? 14 : -14), dt * 2); p[1] = lerp(p[1], tgt.y, dt * 2); }
    if (!X.peril && X.t > 3.5 && !S.heroes.eomer.down) {
      const [ex, ey] = X.at.eomer;
      X.peril = { t: 2.6, foes: [spawn('uruk', ex - 30, { y: ey + 10, path: [[ex - 8, ey]], role: 'peril' }), spawn('uruk', ex + 34, { y: ey + 6, path: [[ex + 8, ey]], role: 'peril' })] };
      for (const f of X.peril.foes) f.peril = true;
      const gimliHere = S.heroes.gimli.at === 'gate' && !S.heroes.gimli.down;
      if (gimliHere) {
        after(0.8, () => {
          if (!S.sally) return;
          for (const f of X.peril.foes) if (!f.dead) { kill(f, 'gimli'); }
          S.stats.eomerSaved = 'gimli';
          ui.toast('Two Orcs leap at Éomer — and Gimli is there. Baruk Khazâd! He hews them down.', 3400, 'gold');
          loreNote('gimli-legolas');
          sound.play('clash');
        });
      } else ui.toast('Éomer is beset by two Orcs! Strike them down, quickly!', 2400, 'red');
    }
    if (X.peril && X.peril.t > 0) {
      X.peril.t -= dt;
      if (X.peril.foes.every((f) => f.dead)) { if (!S.stats.eomerSaved) S.stats.eomerSaved = 'you'; X.peril.t = 0; }
      else if (X.peril.t <= 0) {
        S.heroes.eomer.down = true; S.stats.eomerSaved = 'no'; S.morale = clamp(S.morale - 10, 0, 100);
        ui.toast('Éomer is struck down and carried in, wounded. He will fight no more tonight.', 3200, 'red');
        for (const f of X.peril.foes) if (!f.dead) kill(f, 'none');
      }
    }
    const ram = S.ram;
    if (ram && ram.state !== 'broken' && ram.bearers.filter((b) => !b.dead).length <= 2) ramBroken();
    if (X.t > X.dur || (!near.length && X.t > 4 && (!X.peril || X.peril.t <= 0))) {
      S.sally = null;
      S.heroes.aragorn.at = 'gate'; if (!S.heroes.eomer.down) S.heroes.eomer.at = 'gate';
      ui.toast('Aragorn and Éomer are back inside the gate.', 1800);
    }
  }
  function ramBroken() {
    const ram = S.ram; ram.state = 'broken'; S.stats.rams++;
    for (const b of ram.bearers) if (!b.dead) { b.role = 'flee'; b.state = 'flee'; b.path = [[b.x + R.range(-40, 120), 990]]; }
    S.morale = clamp(S.morale + 8, 0, 100);
    ui.toast('The ram is down! Its bearers flee.', 2400, 'gold'); sound.play('crash', 0.8);
    ui.prompt('sally', null);
  }

  // ---------------------------------------------------------------- the world each frame
  function moveAlong(e, dt, sp) {
    const p = e.path[0]; if (!p) return true;
    const dx = p[0] - e.x, dy = p[1] - e.y, d = Math.hypot(dx, dy), step = sp * sc(e.y) * dt;
    if (Math.abs(dx) > 2) e.face = Math.sign(dx);
    if (d <= step) { e.x = p[0]; e.y = p[1]; e.path.shift(); return !e.path.length; }
    e.x += (dx / d) * step; e.y += (dy / d) * step;
    return false;
  }
  function updateFoes(dt) {
    const slow = S.sally ? 0.35 : 1;
    for (const e of S.foes) {
      if (e.dead) { e.fade -= dt; continue; }
      e.t += dt;
      if (e.state === 'cower') { e.cower -= dt; if (e.cower <= 0) { e.state = 'flee'; e.role = 'flee'; e.path = [[e.x + R.range(-100, 100), 990]]; } continue; }
      if (e.state === 'march' || e.state === 'chase' || e.state === 'flee') {
        if (e.state === 'chase') {
          let best = null, bd = 1e9;
          for (const r of S.runners) { const d = dist(r.x, r.y, e.x, e.y); if (d < bd) { bd = d; best = r; } }
          if (best && bd < 260) e.path = [[best.x, best.y]];
          else if (!e.path.length || e.path.length === 1 && e.path[0][1] > 700) { const s = pickSector({ west: 1, mid: 1, east: 0.6 }); e.sector = s.id; e.role = 'assault'; e.path = assaultTarget(s).path; e.state = 'march'; }
        }
        const done = moveAlong(e, dt, e.speed * slow * (e.state === 'flee' ? 1.5 : 1));
        if (done) arrive(e);
        if (e.state === 'flee' && e.y > 960) { e.dead = true; e.fade = 0; }
        continue;
      }
      if (e.state === 'dike') {
        e.x += Math.sin(e.t * 3 + e.ph) * 6 * dt;
        if (S.dike.men > 0) { S.dike.men -= dt * 0.085 * D.foe; S.dike.lostMen += dt * 0.085 * D.foe; }
        continue;
      }
      if (e.state === 'mill') {
        e.x += Math.sin(e.t * 1.7 + e.ph) * 9 * dt;
        if (e.role === 'guard' && S.gateBroken) { e.role = 'gaterush'; e.state = 'march'; e.path = [[GATE.x, GATE.base + 2]]; }
        continue;
      }
      if (e.state === 'climb') continue;      // moved by its ladder
      if (e.state === 'top') {
        const s = sector(e.sector);
        e.x += Math.sin(e.t * 5 + e.ph) * 10 * dt; e.y = s.top - 2;
        if (R() < dt * 3) { fx.add({ x: e.x + R.range(-6, 6), y: e.y - 16, rgb: '255,230,180', kind: 'glow', size: 6, life: 0.15, add: true }); if (R() < 0.15) sound.play('clash', 0.25); }
        continue;
      }
      if (e.state === 'shoot') {
        e.shootT -= dt * slow;
        if (e.shootT <= 0) {
          e.shootT = R.range(2, 2.8);
          const s = sector(e.sector);
          const tgt = s && !s.lost ? s : active()[0]; if (!tgt) continue;
          const tx = clamp(e.x + R.range(-120, 120), tgt.x0 + 10, tgt.x1 - 10), ty = tgt.top - 8;
          shoot(e.x, e.y - 24 * sc(e.y), tx, ty, 0.5, () => { if (!tgt.lost && R() < 0.24) { tgt.men -= D.foe; S.stats.lostMen += D.foe; tgt.flash = 0.3; S.morale = clamp(S.morale - 0.12, 0, 100); } }, 'bolt');
        }
      }
    }
    S.foes = S.foes.filter((e) => !e.dead || e.fade > 0);
  }
  function arrive(e) {
    if (e.role === 'dike') { e.state = 'dike'; return; }
    if (e.role === 'slip' || e.role === 'assault' || e.role === 'guard') {
      if (S.phase === 0 && e.role !== 'guard') { e.state = 'mill'; return; }
      e.state = 'mill'; return;
    }
    if (e.role === 'archer') { e.state = 'shoot'; return; }
    if (e.role === 'carrier') { e.state = 'mill'; return; }
    if (e.role === 'bearer') { e.state = 'mill'; return; }
    if (e.role === 'creep') { e.dead = true; e.fade = 0; S.culvert.threat += 1; return; }
    if (e.role === 'sapper') {
      e.dead = true; e.fade = 0;
      if (S.phase === 2 && S.pt > 20) { S.culvert.fuse = 2.2; ui.toast('The burning load is in the culvert!', 1800, 'red'); }
      return;
    }
    if (e.role === 'breach' || e.role === 'gaterush') { e.dead = true; e.fade = 0; if (e.role === 'gaterush') S.gateRush = (S.gateRush || 0) + 1; return; }
    if (e.role === 'chase') { const s = pickSector({ west: 1, mid: 1, east: 0.6, gate: 0.4 }); if (s) { e.role = 'assault'; e.sector = s.id; e.path = assaultTarget(s).path; e.state = 'march'; } else e.state = 'mill'; return; }
    if (e.role === 'peril') { e.state = 'mill'; return; }
    e.state = 'mill';
  }
  function updateLadders(dt) {
    for (const L of S.ladders) {
      if (L.dead) continue;
      const s = sector(L.sector);
      if (s.lost) { for (const c of L.climbers) if (!c.dead) { c.state = 'mill'; c.y = L.base; } L.dead = true; continue; }
      if (L.state === 'carried') {
        const alive = L.carriers.filter((c) => !c.dead);
        if (!alive.length) { L.dead = true; continue; }
        L.x = alive.reduce((a, c) => a + c.x, 0) / alive.length; L.y = alive.reduce((a, c) => a + c.y, 0) / alive.length;
        if (alive.every((c) => c.state === 'mill')) { L.state = 'raising'; L.x = alive[0].path?.[0]?.[0] ?? L.x; for (const c of alive) { c.role = 'assault'; } }
      } else if (L.state === 'raising') {
        L.raise += dt / 1.5;
        if (L.raise >= 1) { L.raise = 1; L.state = 'up'; sound.play('thud', 0.3); }
      } else if (L.state === 'up') {
        // climbers come from the crowd at its foot
        L.next -= dt;
        if (L.next <= 0 && L.climbers.length < 4) {
          L.next = R.range(0.8, 1.5);
          const c = S.foes.find((e) => !e.dead && e.state === 'mill' && e.role !== 'guard' && e.role !== 'bearer' && Math.abs(e.x - L.x) < 110 && Math.abs(e.y - L.base) < 50);
          if (c) { c.state = 'climb'; c.h = 0; c.x = L.x; c.y = L.base; c.ladder = L; L.climbers.push(c); }
        }
        for (const c of L.climbers) {
          if (c.dead) continue;
          c.h += dt * 0.15 * (c.kind === 'dun' ? 1.15 : 1);
          c.x = L.x + Math.sin(c.t * 8) * 1.5; c.y = lerp(L.base, L.top + 4, c.h);
          if (c.h >= 1) { c.state = 'top'; c.sector = L.sector; c.x = L.x + R.range(-14, 14); c.y = L.top - 2; c.ladder = null; }
        }
        L.climbers = L.climbers.filter((c) => !c.dead && c.state === 'climb');
        // the defenders try to throw it down
        const men = Math.max(0, s.men);
        L.push += dt * 0.03 * clamp(men / 200, 0, 1.3) * (heroAt(s.id).length ? 1.4 : 1);
        const py = pointer.y + CAM;
        if (pointer.down && Math.abs(pointer.x - L.x) < 30 && py < L.base + 10 && py > L.top - 30 && men > 8) L.push += dt * 0.9;
        if (L.push >= 1) { L.state = 'falling'; L.fall = 0; S.stats.ladders++; sound.play('crash', 0.6); for (const c of L.climbers) { kill(c, 'none'); } L.climbers = []; }
      } else if (L.state === 'falling') {
        L.fall += dt / 0.9;
        if (L.fall >= 1) { L.dead = true; fx.burst(10, { x: L.x + 40, y: L.base, rgb: '90,70,50', kind: 'chunk', size: 5, speed: 90, life: 0.8, g: 300 }); }
      }
    }
    S.ladders = S.ladders.filter((L) => !L.dead);
  }
  function updateSectors(dt) {
    for (const s of S.sectors) {
      s.cd = Math.max(0, s.cd - dt); s.flash = Math.max(0, s.flash - dt);
      if (s.lost) continue;
      if (S.breached && (s.id === 'mid' || s.id === 'east')) continue;
      if (S.phase >= 1 && S.phase <= 3) autoFire(s, dt);
      const foes = S.foes.filter((e) => !e.dead && e.state === 'top' && e.sector === s.id);
      if (foes.length) {
        const loss = foes.length * 0.5 * D.foe * dt;
        s.men -= loss; S.stats.lostMen += loss;
        S.morale = clamp(S.morale - foes.length * 0.2 * dt * (heroAt(s.id).some((h) => h.id === 'aragorn') ? 0.5 : 1), 0, 100);
        const heroRate = heroAt(s.id).reduce((a, h) => a + MELEE[h.id] * (h.active > 0 ? (h.id === 'gimli' ? 5 : 2) : 1), 0);
        s.meleeAcc += dt * ((Math.max(0, s.men) / 200) * 0.85 * (S.morale < 25 ? 0.7 : 1) + heroRate);
        while (s.meleeAcc >= 1 && foes.length) {
          s.meleeAcc -= 1;
          const e = foes.shift();
          e.dead = true; e.fade = 0.4;
          credit(s.id, 1);
          fx.burst(3, { x: e.x, y: e.y - 14, rgb: '255,220,160', kind: 'dot', size: 2, speed: 50, life: 0.3, add: true });
        }
      } else s.meleeAcc = Math.min(s.meleeAcc, 1);
      if (s.men <= 0 && !s.lost) {
        s.men = 0; s.lost = true; S.morale = clamp(S.morale - 20, 0, 100);
        ui.toast(`${s.name} is overrun!`, 3000, 'red'); sound.play('shout', 0.8);
        for (const h of heroAt(s.id)) { const alt = active()[0]; if (alt) h.at = alt.id; }
      }
    }
    // morale recovers a little when the walls are clear
    const onWall = S.foes.some((e) => !e.dead && e.state === 'top');
    if (!onWall && !(S.ram && S.ram.state === 'batter')) S.morale = clamp(S.morale + dt * 0.5, 0, 100);
  }
  function updateRam(dt) {
    const ram = S.ram; if (!ram) return;
    const alive = ram.bearers.filter((b) => !b.dead);
    if (ram.state !== 'broken' && alive.length <= 2) { ramBroken(); return; }
    if (ram.state === 'broken') { if (!alive.length || alive.every((b) => b.state === 'flee')) { if (alive.every((b) => b.y > 900 || b.dead)) S.ram = null; } return; }
    ram.x = alive.reduce((a, b) => a + b.x, 0) / alive.length; ram.y = alive.reduce((a, b) => a + b.y, 0) / alive.length;
    if (ram.state === 'move') {
      if (!ram.warned && dist(ram.x, ram.y, GATE.x, GATE.base) < 240) { ram.warned = true; }
      if (alive.every((b) => b.state === 'mill')) { ram.state = 'batter'; ram.hitT = 1.2; }
    }
    if (ram.state === 'batter') {
      ram.hitT -= dt * (S.sally ? 0.35 : 1);
      if (ram.hitT <= 0) {
        ram.hitT = 2.3;
        S.gateHp -= 6.5 * D.foe;
        S.shake = Math.max(S.shake, 6); sound.play('thud', 0.9);
        fx.burst(10, { x: GATE.x + 26, y: GATE.base - 30, rgb: '110,80,50', kind: 'chunk', size: 4, speed: 140, life: 0.7, g: 400 });
        if (S.gateHp <= 0 && !S.gateBroken) gateBreaks();
      }
    }
    const canSally = ram.state !== 'broken' && dist(ram.x, ram.y, GATE.x, GATE.base) < 260 && !S.sally && !S.heroes.aragorn.down && !S.heroes.eomer.down && S.phase <= 3;
    ui.prompt('sally', canSally ? 'Sally with Aragorn and Éomer' : null, 'Out of the postern to cut down the ram', () => sally());
  }
  function gateBreaks() {
    S.gateBroken = 25; S.gateHp = 0;
    if (S.ram) S.ram.state = 'broken';
    S.morale = clamp(S.morale - 18, 0, 100); S.shake = 14;
    ui.toast('The gate is broken! The enemy is in the gateway!', 3200, 'red'); sound.play('crash', 1); sound.play('shout', 0.9);
    for (const e of S.foes) if (!e.dead && (e.sector === 'gate') && e.state !== 'top' && e.state !== 'climb') { e.role = 'gaterush'; e.state = 'march'; e.path = [[GATE.x, GATE.base + 2]]; }
  }
  function updateGate(dt) {
    if (S.gateBroken > 0) {
      S.gateBroken -= dt;
      const g = sector('gate');
      const rush = S.gateRush || 0;
      const loss = (1.2 + rush * 0.35) * D.foe * dt; g.men -= loss; S.stats.lostMen += loss;
      S.gateRush = Math.max(0, rush - dt * (Math.max(0, g.men) / 120 + heroAt('gate').length * 0.8));
      if (S.gateBroken <= 0) { S.gateHp = 45; S.gateRush = 0; ui.toast('The defenders drive them out and block the gateway with stones and beams.', 3000, 'gold'); }
    }
  }
  function updateCulvert(dt) {
    const C = S.culvert;
    if (S.breached || S.phase !== 2) return;
    const g = C.guard ? S.heroes[C.guard] : null;
    const guards = Object.values(S.heroes).filter((h) => !h.down && h.at === 'culvert');
    if (C.threat > 0 && guards.length) {
      C.acc = (C.acc || 0) + dt * guards.reduce((a, h) => a + (MELEE[h.id] || 0.6) * (h.active > 0 ? 3 : 1), 0) * 1.1;
      while (C.acc >= 1 && C.threat >= 1) { C.acc -= 1; C.threat -= 1; const h = guards[Math.floor(R() * guards.length)]; h.count++; if (R() < 0.3) sound.play('clash', 0.4); }
    }
    if (C.threat > 0.5) {
      const mid = sector('mid'), loss = C.threat * 0.16 * D.foe * dt;
      mid.men -= loss; S.stats.lostMen += loss; S.morale = clamp(S.morale - C.threat * 0.05 * dt, 0, 100);
      if (!C.warned) { C.warned = true; ui.toast('Orcs are in the Deep, behind the wall! Send a hero to the culvert.', 3200, 'red'); }
    }
    if (C.fuse > 0) {
      C.fuse -= dt;
      if (R() < dt * 20) fx.add({ x: CULVERT.x + R.range(-12, 12), y: CULVERT.y - R.range(2, 20), rgb: '255,190,90', kind: 'glow', size: 7, life: 0.3, add: true, vy: -40 });
      if (C.fuse <= 0) breach('sappers');
    }
    void g;
  }
  function updateRunners(dt) {
    for (const r of S.runners) {
      const p = r.path[0];
      if (!p) { r.done = true; continue; }
      const dx = p[0] - r.x, dy = p[1] - r.y, d = Math.hypot(dx, dy), step = r.speed * sc(r.y) * dt;
      if (d <= step) { r.x = p[0]; r.y = p[1]; r.path.shift(); } else { r.x += (dx / d) * step; r.y += (dy / d) * step; }
      for (const e of S.foes) {
        if (e.dead || e.state === 'top') continue;
        if (Math.abs(e.x - r.x) < 13 * sc(r.y) && Math.abs(e.y - r.y) < 9 * sc(r.y) && R() < dt * 4) { r.dead = true; S.stats.lostMen += r.men; break; }
      }
      if (!r.path.length) { r.done = true; S.dike.saved += r.men; const s = R() < 0.5 ? sector('gate') : sector('west'); s.men += r.men; }
    }
    S.runners = S.runners.filter((r) => !r.done && !r.dead);
  }
  function updateShots(dt) {
    for (const p of S.shots) {
      p.t += dt;
      if (p.t >= p.dur && !p.landed) {
        p.landed = true; p.onLand?.();
        if (p.kind !== 'bolt' && R() < 0.4) fx.add({ x: p.x1, y: p.y1, rgb: '200,200,200', kind: 'dot', size: 1.5, life: 0.2 });
      }
    }
    S.shots = S.shots.filter((p) => p.t < p.dur + 0.05);
  }
  function updateDike(dt) {
    if (S.phase !== 0 || S.dike.retreat) return;
    const fighting = S.foes.filter((e) => !e.dead && e.state === 'dike');
    S.dike.acc = (S.dike.acc || 0) + dt * (S.dike.men / 150) * 1.55;
    while (S.dike.acc >= 1 && fighting.length) { S.dike.acc -= 1; const e = fighting.splice(Math.floor(R() * fighting.length), 1)[0]; kill(e, 'none'); if (R() < 0.3) sound.play('clash', 0.35); }
    if (!fighting.length) S.dike.acc = Math.min(S.dike.acc, 1);
    ui.prompt('retreat', 'Call Gamling’s men back', `${Math.max(0, Math.round(S.dike.men))} men at the Dike`, () => startRetreat('ordered'));
  }
  function weather(dt) {
    S.flash = Math.max(0, S.flash - dt * 2.2);
    S.vcd = Math.max(0, S.vcd - dt); S.vwarn = Math.max(0, S.vwarn - dt);
    S.shake = Math.max(0, S.shake - dt * 30);
    if (S.mark) { S.mark.t -= dt; if (S.mark.t <= 0) S.mark = null; }
    if (S.phase >= 0 && S.phase <= 3 && S.dawn < 0.6) {
      S.nextBolt -= dt;
      if (S.nextBolt <= 0) {
        S.nextBolt = R.range(9, 17);
        S.flash = 1;
        const x = R.range(300, 1300), pts = [[x, -60]];
        for (let i = 0; i < 9; i++) { const [px, py] = pts[pts.length - 1]; pts.push([px + R.range(-50, 50), py + R.range(25, 45)]); }
        S.bolt = { pts, t: 0.25 };
        setTimeout(() => sound.play('thunder', 0.9), R.range(300, 1300));
      }
    }
    if (S.bolt) { S.bolt.t -= dt; if (S.bolt.t <= 0) S.bolt = null; }
    const want = Math.round(420 * S.rainK);
    while (rain.length < want) rain.push({ x: R.range(-300, 1900), y: R.range(-200, 1000), v: R.range(700, 1000), l: R.range(10, 24) });
    if (rain.length > want) rain.length = want;
    for (const d of rain) { d.y += d.v * dt; d.x -= d.v * 0.18 * dt; if (d.y > 1000) { d.y = R.range(-260, -20); d.x = R.range(-300, 1900); if (R() < 0.15) fx.add({ x: d.x, y: R.range(470, 960), rgb: '150,160,180', kind: 'dot', size: 1.5, life: 0.18 }); } }
  }
  function checkDefeat() {
    if (S.phase < 0 || S.phase > 3 || S.over) return;
    const gate = sector('gate');
    let why = null;
    if (S.morale <= 0) why = 'Their hearts failed at last. The defenders broke and fled into the caves, and the Hornburg was taken.';
    else if (gate.lost || gate.men <= 0) why = 'The Hornburg itself was overrun. The King’s last stronghold fell before dawn.';
    else if (menTotal() < 30) why = 'Too few were left on the walls to hold them.';
    else if (S.phase <= 2 && !S.breached && ['west', 'mid', 'east'].filter((id) => sector(id).lost).length >= 2) why = 'The Deeping Wall was overrun along most of its length.';
    if (why) { S.defeat = why; endPhase('defeat'); }
  }

  function update(dt) {
    if (!S || S.paused || S.phase < 0 || ui.cardOpen()) return;
    if (S.phase <= 3) updatePhase(dt);
    else { S.pt += dt; updateCharge(dt); if (!S.horn && S.pt > 40) horn(); }
    updateDike(dt);
    updateRunners(dt);
    updateFoes(dt);
    updateLadders(dt);
    updateRam(dt);
    updateGate(dt);
    updateSally(dt);
    updateCulvert(dt);
    updateSectors(dt);
    updateHeroes(dt);
    updateShots(dt);
    if (S.fallback && !S.fallback.done) { S.fallback.t -= dt; if (S.fallback.t <= 0) fallBack(false); }
    for (const l of S.later) { l.t -= dt; if (l.t <= 0 && !l.done) { l.done = true; l.fn(); if (!S) return; } }
    S.later = S.later.filter((l) => !l.done);
    checkDefeat();
  }

  // ---------------------------------------------------------------- drawing each frame
  function render(t) {
    const shx = S && S.shake ? (Math.random() - 0.5) * S.shake : 0, shy = S && S.shake ? (Math.random() - 0.5) * S.shake : 0;
    const c = stage.begin('#06070a', shx, shy - CAM), V0 = stage.view, V = { x0: V0.x0, x1: V0.x1, y0: V0.y0 + CAM, y1: V0.y1 + CAM };
    const dawn = S ? S.dawn : 0, flash = S ? S.flash : 0;
    // sky
    const sg = c.createLinearGradient(0, V.y0, 0, 420);
    sg.addColorStop(0, `rgb(${lerp(6, 120, dawn) | 0},${lerp(8, 96, dawn) | 0},${lerp(16, 96, dawn) | 0})`);
    sg.addColorStop(1, `rgb(${lerp(18, 230, dawn) | 0},${lerp(22, 170, dawn) | 0},${lerp(34, 120, dawn) | 0})`);
    c.fillStyle = sg; c.fillRect(V.x0, V.y0, V.x1 - V.x0, 440 - V.y0);
    c.globalAlpha = 0.9 - dawn * 0.4;
    const off = (t * 6) % 800;
    for (let i = -1; i < 3; i++) c.drawImage(clouds, V.x0 + i * 800 - off, V.y0 - 10, 800, 300);
    c.globalAlpha = 1;
    if (flash > 0) { c.fillStyle = `rgba(200,210,255,${flash * 0.35})`; c.fillRect(V.x0, V.y0, V.x1 - V.x0, 460 - V.y0); }
    if (S?.bolt) {
      c.strokeStyle = `rgba(235,240,255,${S.bolt.t * 4})`; c.lineWidth = 3; c.beginPath();
      S.bolt.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    }
    // the painted land
    if (art) c.drawImage(art.cv, art.X0, art.Y0, art.cv.width / art.k, art.cv.height / art.k);
    if (!S) return;
    drawLive(c, t);
    // night: darken, then add the lights
    const dark = (0.24 - dawn * 0.22) * (1 - Math.min(1, flash) * 0.7);
    c.fillStyle = `rgba(4,6,14,${dark})`; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
    if (dawn > 0) { c.fillStyle = `rgba(255,190,120,${dawn * 0.1})`; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
    c.globalCompositeOperation = 'lighter';
    drawLights(c, t);
    fx.draw(c, true);
    c.globalCompositeOperation = 'source-over';
    // rain in front of everything
    if (S.rainK > 0.02) {
      c.strokeStyle = 'rgba(170,180,205,.28)'; c.lineWidth = 1.1; c.beginPath();
      for (const d of rain) { c.moveTo(d.x, d.y); c.lineTo(d.x - d.l * 0.18, d.y - d.l); }
      c.stroke();
    }
    drawMarks(c, t);
  }

  function drawLive(c, t) {
    // the gate's doors
    if (S.gateHp > 0) {
      const dmg = 1 - S.gateHp / 100;
      c.fillStyle = '#3e2a18'; c.fillRect(GATE.x0 + 3, GATE.top + 16, GATE.x1 - GATE.x0 - 6, GATE.base - GATE.top - 16);
      c.strokeStyle = '#1a120a'; c.lineWidth = 2;
      for (let x = GATE.x0 + 10; x < GATE.x1; x += 9) { c.beginPath(); c.moveTo(x, GATE.top + 16); c.lineTo(x, GATE.base); c.stroke(); }
      c.strokeStyle = '#5c5f63'; c.lineWidth = 3;
      for (const y of [GATE.top + 26, GATE.base - 14]) { c.beginPath(); c.moveTo(GATE.x0 + 3, y); c.lineTo(GATE.x1 - 3, y); c.stroke(); }
      if (dmg > 0.2) { c.strokeStyle = '#0a0806'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < dmg * 8; i++) { const x = GATE.x0 + 8 + ((i * 37) % 40); c.moveTo(x, GATE.top + 22 + ((i * 13) % 20)); c.lineTo(x + 6, GATE.top + 40 + ((i * 17) % 18)); } c.stroke(); }
    }
    // defenders on the battlements
    for (const s of S.sectors) {
      if (s.lost || (S.breached && (s.id === 'mid' || s.id === 'east'))) continue;
      const n = clamp(Math.round(s.men / 11), 0, 24), x0 = Math.max(s.x0 + 14, s.id === 'gate' ? 80 : s.x0), x1 = s.x1 - 14;
      for (let i = 0; i < n; i++) {
        const x = lerp(x0, x1, (i + 0.5) / n) + Math.sin(i * 7.3) * 6;
        drawDefender(c, x, s.top + 2, 0.62, t, i, (Math.sin(t * 2 + i) > 0.85) && S.phase >= 1 && S.phase <= 3, s.flash > 0 && i % 3 === 0 ? '#5a2a2a' : '#2b3a2b');
      }
    }
    // the King's banner over the gate-tower
    c.strokeStyle = '#3a3a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(212, KEEP.top - 16); c.lineTo(212, KEEP.top - 70); c.stroke();
    const wave = Math.sin(t * 3) * 4;
    c.fillStyle = '#2f6a2c'; c.beginPath(); c.moveTo(212, KEEP.top - 70); c.quadraticCurveTo(236, KEEP.top - 74 + wave, 262, KEEP.top - 66 + wave); c.lineTo(262, KEEP.top - 44 + wave); c.quadraticCurveTo(236, KEEP.top - 50 + wave, 212, KEEP.top - 46); c.fill();
    c.fillStyle = '#efe9d8'; c.beginPath(); c.ellipse(236, KEEP.top - 58 + wave * 0.5, 9, 4, -0.3, 0, 6.283); c.fill();
    // heroes on the wall
    for (const h of Object.values(S.heroes)) {
      if (h.down || h.at === 'sally' || h.at === 'caves') continue;
      let x, y;
      if (h.at === 'culvert') { x = CULVERT.x + (h.id === 'gimli' ? -16 : 16); y = WALL.base - 2; }
      else { const s = sector(h.at); if (!s) continue; const k = ['legolas', 'gimli', 'aragorn', 'eomer'].indexOf(h.id); x = s.cx + (k - 1.5) * 34; y = s.top + 2; }
      drawGlow(c, x, y - 10, 26 + (h.active > 0 ? 14 : 0), h.id === 'legolas' ? '170,230,140' : h.id === 'gimli' ? '240,170,90' : h.id === 'aragorn' ? '150,190,240' : '240,220,140', h.active > 0 ? 0.9 : 0.35);
      drawDefender(c, x, y, h.id === 'gimli' ? 0.72 : 0.92, t, 0, false, h.color);
      c.fillStyle = '#efe5cf'; c.font = '600 13px Fraunces, Georgia, serif'; c.textAlign = 'center';
      c.fillText(h.face, x, y - 30);
    }
    // the sally, out in front of the gate
    if (S.sally) for (const [k, [x, y]] of Object.entries(S.sally.at)) {
      if (S.heroes[k].down) continue;
      drawGlow(c, x, y - 14, 30, k === 'aragorn' ? '150,190,240' : '240,220,140', 0.6);
      drawDefender(c, x, y, 1.05, t, 0, false, HEROES[k].color);
      if (Math.sin(t * 12 + (k === 'eomer' ? 1 : 0)) > 0.6) { c.strokeStyle = '#e8eef8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 20); c.lineTo(x + 20, y - 40); c.stroke(); }
    }
    // everything on the ground, far to near
    const things = [];
    for (const e of S.foes) things.push([e.state === 'top' ? 0 : e.y, 0, e]);
    for (const L of S.ladders) things.push([L.state === 'carried' ? L.y + 0.5 : L.base - 1, 1, L]);
    for (const r of S.runners) things.push([r.y, 2, r]);
    for (const r of S.riders) things.push([r.y, 3, r]);
    for (const r of S.erk) things.push([r.y, 3, r]);
    if (S.ram && S.ram.state !== 'broken') things.push([S.ram.y + 1, 4, S.ram]);
    things.sort((a, b) => a[0] - b[0]);
    for (const [, k, o] of things) {
      if (k === 0) {
        if (o.dead) { if (o.fade <= 0) continue; c.globalAlpha = clamp(o.fade / 0.6, 0, 1); }
        const s = o.state === 'top' ? 0.5 : o.state === 'climb' ? sc(o.ladder?.base ?? WALL.base) * 0.92 : sc(o.y);
        drawFoe(c, o, s, t);
        if (o.peril && !o.dead) { c.strokeStyle = '#ff6a50'; c.lineWidth = 2.5; c.beginPath(); c.arc(o.x, o.y - 18 * s, 22 * s, 0, 6.283); c.stroke(); }
        c.globalAlpha = 1;
      } else if (k === 1) drawLadder(c, o);
      else if (k === 2) { const s = sc(o.y); drawDefender(c, o.x, o.y, s * 1.1, t, 0, false, '#3a4a32'); }
      else if (k === 3) drawRider(c, o, t, o.color);
      else if (k === 4) drawRam(c, o, t);
    }
    // Gandalf on Shadowfax
    if (S.gandalf) {
      const G = S.gandalf, g = { x: G.x, y: G.y, face: -1, ph: 0, horse: '#f4f2ec', helm: '#f8f6f0', color: '#f1efe8' };
      drawGlow(c, G.x, G.y - 30, 160, '255,255,240', 0.5);
      drawRider(c, g, t, '#f1efe8');
    }
    // the Huorns
    for (const tr of S.trees) drawHuorn(c, tr, t);
  }

  function drawRam(c, ram, t) {
    const alive = ram.bearers.filter((b) => !b.dead); if (!alive.length) return;
    const s = sc(ram.y), dx = GATE.x - ram.x, dy = GATE.base - ram.y, d = Math.hypot(dx, dy) || 1;
    const back = ram.state === 'batter' ? Math.max(0, Math.sin((2.3 - ram.hitT) * 2.7)) * 16 * s : 0;
    const hx = ram.x + (dx / d) * (46 * s - back), hy = ram.y - 26 * s + (dy / d) * (40 * s - back);
    const tx = ram.x - (dx / d) * 60 * s, ty = ram.y - 22 * s - (dy / d) * 50 * s;
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 13 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = '#4b4e52'; c.beginPath(); c.arc(hx, hy, 9 * s, 0, 6.283); c.fill();
    // the roof of shields
    for (let i = -3; i <= 3; i++) {
      const px = ram.x + i * 13 * s, py = ram.y - 40 * s - Math.abs(i) * 1.5 * s;
      c.fillStyle = '#0c0b0a'; c.beginPath(); c.ellipse(px, py, 12 * s, 8 * s, 0, 0, 6.283); c.fill();
      c.fillStyle = '#e9e4d8'; c.beginPath(); c.arc(px, py, 2.4 * s, 0, 6.283); c.fill();
    }
  }
  function drawHuorn(c, tr, t) {
    const g = tr.grow; if (g <= 0) return;
    const h = tr.h * g, x = tr.x + Math.sin(t * 0.7 + tr.ph) * 4, y = tr.y;
    c.globalAlpha = Math.min(1, g * 1.5);
    c.fillStyle = '#0e140c';
    c.beginPath(); c.moveTo(x - 16, y); c.quadraticCurveTo(x - 6, y - h * 0.5, x - 10, y - h * 0.75); c.lineTo(x + 10, y - h * 0.75); c.quadraticCurveTo(x + 6, y - h * 0.5, x + 18, y); c.closePath(); c.fill();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI - Math.PI, r = h * (0.22 + ((tr.seed * 7 + i) % 1) * 0.1);
      c.beginPath(); c.arc(x + Math.cos(a) * h * 0.22, y - h * 0.8 + Math.sin(a) * h * 0.2, r, 0, 6.283); c.fill();
    }
    c.strokeStyle = '#0e140c'; c.lineWidth = 5; c.beginPath();
    c.moveTo(x - 6, y - h * 0.55); c.quadraticCurveTo(x - h * 0.3, y - h * 0.6, x - h * 0.38, y - h * 0.4 + Math.sin(t * 1.3 + tr.ph) * 8);
    c.moveTo(x + 6, y - h * 0.5); c.quadraticCurveTo(x + h * 0.3, y - h * 0.62, x + h * 0.4, y - h * 0.38 + Math.sin(t * 1.1 + tr.ph) * 8); c.stroke();
    c.globalAlpha = 1;
  }

  function drawLights(c, t) {
    const fl = (i) => 0.85 + Math.sin(t * 13 + i * 3.1) * 0.1 + Math.sin(t * 7.7 + i) * 0.05;
    // torches on the wall and the Hornburg
    for (let x = WALL.x0 + 40, i = 0; x < WALL.x1; x += 120, i++) {
      if (S.breached && x > 840 && x < 1430) continue;
      drawGlow(c, x, WALL.top - 20, 60, '255,150,60', 0.55 * fl(i)); drawGlow(c, x, WALL.top - 22, 12, '255,220,150', 0.9 * fl(i));
    }
    for (const [x, y] of [[120, HB.top - 20], [300, HB.top - 20], [GATE.x0 - 12, GATE.top + 6], [GATE.x1 + 12, GATE.top + 6]]) { drawGlow(c, x, y, 64, '255,150,60', 0.55 * fl(x)); drawGlow(c, x, y, 12, '255,220,150', 0.9); }
    for (let y = KEEP.top + 40; y < HB.top - 20; y += 52) for (const x of [180, 240]) drawGlow(c, x, y, 16, '255,190,110', 0.45 * fl(y + x));
    // the enemy's torches
    for (const e of S.foes) if (e.torch && !e.dead && e.state !== 'top') { const s = sc(e.y); drawGlow(c, e.x - e.face * 8 * s, e.y - 35 * s, 46 * s, '255,140,50', 0.45 * fl(e.id)); }
    // the burning load of the sappers
    for (const e of S.foes) if (e.kind === 'sapper' && !e.dead) { const s = sc(e.y); drawGlow(c, e.x, e.y - 32 * s, 40 * s, '255,120,40', 0.8 + Math.sin(t * 20) * 0.2); if (Math.random() < 0.4) fx.add({ x: e.x + (Math.random() - 0.5) * 10 * s, y: e.y - 32 * s, rgb: '255,200,100', kind: 'dot', size: 2, vy: -40, vx: (Math.random() - 0.5) * 30, life: 0.4, add: true }); }
    // danger at the culvert
    if (!S.breached && S.culvert.threat > 0.5) drawGlow(c, CULVERT.x, CULVERT.y - 14, 50 + S.culvert.threat * 3, '255,60,40', 0.3 + Math.sin(t * 6) * 0.1);
    if (S.culvert.fuse > 0) drawGlow(c, CULVERT.x, CULVERT.y - 14, 70, '255,180,60', 0.9);
    // the lost wall burns after the breach
    if (S.breached) for (let i = 0; i < 7; i++) { const x = 880 + i * 82; drawGlow(c, x, WALL.top + 10 + (i % 3) * 30, 70, '255,110,40', 0.32 + Math.sin(t * 5 + i * 2) * 0.12); if (Math.random() < 0.08) fx.add({ x: x + (Math.random() - 0.5) * 30, y: WALL.top + 10, rgb: '255,170,80', kind: 'dot', size: 2, vy: -50, vx: (Math.random() - 0.5) * 20, life: 1.2, add: true }); }
    if (S.dawn > 0) drawGlow(c, 1300, 200, 600, '255,200,140', S.dawn * 0.35);
  }

  function drawMarks(c, t) {
    // the volley's landing ring
    if (S.mark) { const m = S.mark; c.strokeStyle = m.stones ? 'rgba(200,200,200,.7)' : `rgba(232,185,106,${0.4 + m.t})`; c.lineWidth = 2; c.beginPath(); c.ellipse(m.x, m.y, m.r * (1.4 - m.t * 0.5), m.r * 0.45 * (1.4 - m.t * 0.5), 0, 0, 6.283); c.stroke(); }
    // arrows and bolts in flight
    for (const p of S.shots) {
      const u = clamp(p.t / p.dur, 0, 1), x = lerp(p.x0, p.x1, u), y = lerp(p.y0, p.y1, u) - Math.sin(u * Math.PI) * p.arc;
      const u2 = clamp(u - 0.05, 0, 1), x2 = lerp(p.x0, p.x1, u2), y2 = lerp(p.y0, p.y1, u2) - Math.sin(u2 * Math.PI) * p.arc;
      c.strokeStyle = p.kind === 'elf' ? 'rgba(200,255,190,.95)' : p.kind === 'bolt' ? 'rgba(40,30,25,.9)' : p.kind === 'stone' ? 'rgba(120,120,120,.9)' : 'rgba(225,210,180,.85)';
      c.lineWidth = p.kind === 'stone' ? 4 : 1.6; c.beginPath(); c.moveTo(x2, y2); c.lineTo(x, y); c.stroke();
    }
    // ladders being pushed: a ring that fills
    for (const L of S.ladders) if (L.state === 'up' && L.push > 0.05) {
      c.strokeStyle = 'rgba(232,185,106,.9)'; c.lineWidth = 3; c.beginPath();
      c.arc(L.x, L.top - 16, 11, -Math.PI / 2, -Math.PI / 2 + L.push * 6.283); c.stroke();
    }
    // where a hero may go
    if (S.sel) {
      for (const s of active()) {
        c.fillStyle = 'rgba(232,185,106,.13)'; c.strokeStyle = 'rgba(232,185,106,.8)'; c.lineWidth = 2;
        c.fillRect(s.x0 + 4, s.top - 40, s.x1 - s.x0 - 8, 56); c.strokeRect(s.x0 + 4, s.top - 40, s.x1 - s.x0 - 8, 56);
      }
      if (S.phase === 2 && !S.breached) { c.strokeStyle = 'rgba(255,120,90,.9)'; c.beginPath(); c.arc(CULVERT.x, CULVERT.y - 16, 36, 0, 6.283); c.stroke(); }
    }
    // names and numbers over each stretch of wall
    c.font = '600 15px Fraunces, Georgia, serif'; c.textAlign = 'center';
    for (const s of S.sectors) {
      if (S.breached && (s.id === 'mid' || s.id === 'east')) continue;
      const text = s.lost ? `${s.name} · overrun` : `${s.name} · ${Math.max(0, Math.round(s.men))}`;
      const y = s.top - (s.id === 'gate' ? 30 : 52), x = s.id === 'gate' ? 330 : s.cx;
      c.fillStyle = 'rgba(8,6,4,.55)'; const w = c.measureText(text).width + 16; c.fillRect(x - w / 2, y - 15, w, 21);
      c.fillStyle = s.lost ? '#ff9a88' : s.flash > 0 ? '#ffb4a0' : '#efe5cf'; c.fillText(text, x, y);
    }
    if (!S.breached && S.phase === 2 && S.culvert.threat > 0.5) {
      c.fillStyle = '#ffb4a0'; c.fillText(`${Math.round(S.culvert.threat)} Orcs in the Deep`, CULVERT.x, CULVERT.y + 26);
    }
    if (S.phase === 0 && !S.dike.retreat) {
      c.fillStyle = '#efe5cf'; c.fillText(`Helm’s Dike · ${Math.max(0, Math.round(S.dike.men))} men`, 440, DIKE.y - 46);
      // the men on the Dike
      const n = clamp(Math.round(S.dike.men / 6), 0, 26);
      for (let i = 0; i < n; i++) { let x = 120 + i * 52; if (x > DIKE.gap0 - 20 && x < DIKE.gap1 + 20) x += 110; drawDefender(c, x, DIKE.y - 6, sc(DIKE.y) * 1.05, t, i, false, '#3a4a32'); }
    }
    if (S.charge && !S.events.won) {
      c.strokeStyle = 'rgba(232,185,106,.6)'; c.lineWidth = 2; c.setLineDash([6, 6]);
      c.beginPath(); c.moveTo(S.charge.lead.x, S.charge.lead.y); c.lineTo(S.charge.tx, S.charge.ty); c.stroke(); c.setLineDash([]);
    }
    void t;
  }

  // ---------------------------------------------------------------- the HUD
  let H = {};
  function buildHud() {
    const P = PHASES[S.phase];
    const top = `<div class="chipset">
      <div class="chip title"><span class="k">${esc(P.kicker)}</span><span class="v">${esc(P.name)} · <span id="hd-clock"></span></span></div>
      <div class="chip"><span class="k">Until dawn</span><div class="bar"><i id="hd-dawn"></i></div></div>
      <div class="chip"><span class="k">Hope</span><div class="bar morale" id="hd-mbar"><i id="hd-morale"></i></div></div>
      <div class="chip"><span class="k">Men on the walls</span><span class="v" id="hd-men"></span></div>
      <div class="chip"><span class="k">Arrows</span><span class="v" id="hd-arrows"></span></div>
      <div class="chip"><span class="k">The tally</span><span class="v tally">Gimli <b id="hd-gimli">0</b> Legolas <b id="hd-legolas">0</b></span></div>
    </div>`;
    const bottom = Object.values(S.heroes).map((h) => `<div class="hero" id="hc-${h.id}" style="--c:${h.color}">
      <button type="button" class="pick" data-pick="${h.id}" aria-label="Send ${esc(h.name)} somewhere"><span class="face">${esc(h.face)}</span><span class="nm">${esc(h.name)}</span><span class="at" id="ha-${h.id}"></span></button>
      <button type="button" class="ab" data-ab="${h.id}"><i id="hcd-${h.id}"></i><span>${esc(h.ability)}</span></button></div>`).join('');
    ui.hud(top, S.phase <= 3 ? bottom : '');
    H = {};
    for (const id of ['clock', 'dawn', 'morale', 'mbar', 'men', 'arrows', 'gimli', 'legolas']) H[id] = document.getElementById(`hd-${id}`);
    for (const h of Object.values(S.heroes)) { H[`a-${h.id}`] = document.getElementById(`ha-${h.id}`); H[`cd-${h.id}`] = document.getElementById(`hcd-${h.id}`); H[`c-${h.id}`] = document.getElementById(`hc-${h.id}`); }
    const bottomEl = document.getElementById('bottom');
    bottomEl.onclick = (e) => {
      const ab = e.target.closest('[data-ab]'); if (ab) { useAbility(ab.dataset.ab); return; }
      const pk = e.target.closest('[data-pick]'); if (pk) { const id = pk.dataset.pick; S.sel = S.sel === id ? null : id; sound.play('tick'); if (S.sel) ui.toast(`Now tap where ${S.heroes[id].name} should go.`, 1600); }
    };
  }
  function updateHud() {
    if (!S || S.phase < 0 || !H.clock) return;
    const hours = 21 + (9 * Math.min(S.clock, NIGHT)) / NIGHT, hh = Math.floor(hours) % 24, mm = Math.floor((hours % 1) * 60);
    ui.setText(H.clock, S.phase === 4 ? 'dawn' : `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh >= 12 && hh < 24 ? 'pm' : 'am'}`);
    ui.setBar(H.dawn, Math.min(S.clock, NIGHT) / NIGHT);
    ui.setBar(H.morale, S.morale / 100);
    H.mbar?.classList.toggle('danger', S.morale < 25);
    ui.setText(H.men, String(Math.round(menTotal())));
    ui.setText(H.arrows, S.arrows > 0 ? String(Math.round(S.arrows)) : 'none · stones');
    ui.setText(H.gimli, String(S.heroes.gimli.count)); ui.setText(H.legolas, String(S.heroes.legolas.count));
    for (const h of Object.values(S.heroes)) {
      const where = h.down ? 'Wounded' : h.at === 'culvert' ? 'At the culvert' : h.at === 'caves' ? 'In the caves' : h.at === 'sally' ? 'Outside the gate!' : sector(h.at)?.name ?? '';
      ui.setText(H[`a-${h.id}`], where);
      ui.setBar(H[`cd-${h.id}`], h.cd / h.cdMax);
      H[`c-${h.id}`]?.classList.toggle('sel', S.sel === h.id);
      H[`c-${h.id}`]?.classList.toggle('down', h.down);
    }
  }

  // ---------------------------------------------------------------- input
  function tap(x, y) {
    if (!S || S.paused || ui.cardOpen() || S.phase < 0) return;
    if (S.charge) { S.charge.tx = clamp(x, 60, 1560); S.charge.ty = clamp(y, 455, 960); return; }
    if (S.sel) {
      const id = S.sel;
      if (S.phase === 2 && !S.breached && dist(x, y, CULVERT.x, CULVERT.y - 16) < 70) { placeHero(id, 'culvert'); S.sel = null; return; }
      const s = active().find((q) => x >= q.x0 && x < q.x1 && y > q.top - 90 && y < q.base + 40);
      if (s) { placeHero(id, s.id); S.sel = null; return; }
      S.sel = null;
    }
    if (S.sally) {
      let best = null, bd = 60;
      for (const e of S.foes) { if (e.dead) continue; const d = dist(e.x, e.y - 14 * sc(e.y), x, y); if (d < bd) { bd = d; best = e; } }
      if (best) { kill(best, 'none'); (R() < 0.5 ? S.heroes.aragorn : S.heroes.eomer).count++; sound.play('clash', 0.7); fx.burst(6, { x: best.x, y: best.y - 16, rgb: '230,240,255', kind: 'glow', size: 8, speed: 90, life: 0.3, add: true }); }
      return;
    }
    const L = S.ladders.find((l) => l.state === 'up' && Math.abs(l.x - x) < 34 && y < l.base + 16 && y > l.top - 34);
    if (L) { if (sector(L.sector).men > 8) { L.push += 0.36; sound.play('tick', 0.6); } else ui.toast('Too few men there to throw it down.', 1400); return; }
    if (y > WALL.base - 6 || (x < 640 && y > 455)) volley(x, y);
  }
  function drag(x, y) { if (S?.charge) { S.charge.tx = clamp(x, 60, 1560); S.charge.ty = clamp(y, 455, 960); } }

  // ---------------------------------------------------------------- flow
  function snapshot() {
    checkpoint = JSON.parse(JSON.stringify({ ...S, later: [], foes: [], ladders: [], ram: null, shots: [], runners: [], riders: [], trees: [], erk: [], gandalf: null, sally: null, charge: null, fallback: null, resolve: null, bolt: null, mark: null }));
  }
  async function run(from) {
    for (let i = from; i < PHASES.length; i++) {
      const P = PHASES[i];
      const go = await ui.card({ kicker: P.kicker, title: P.name, html: STORY[P.id], buttons: [{ label: i === 4 ? 'Ride at dawn' : 'To the walls', value: true, primary: true }] });
      if (!S || go === undefined) return;
      S.phase = i;
      snapshot();
      beginPhase(i);
      const res = await new Promise((r) => (S.resolve = r));
      if (!S) return;
      if (res === 'defeat') return defeat(i);
      if (res === 'abort') return;
    }
    victory();
  }
  function restore() {
    S = { ...fresh(), ...JSON.parse(JSON.stringify(checkpoint)) };
    S.paused = false; S.over = false;
    art = paintBackdrop(stage.detail, S.breached);
  }
  async function defeat(i) {
    S.over = true; ui.prompt('sally', null); ui.prompt('retreat', null); ui.prompt('fallback', null); ui.prompt('horn', null);
    sound.bed('drums', 0.3);
    const v = await ui.card({ kicker: 'Defeat', title: 'The Hornburg has fallen', html: `<p>${esc(S.defeat || 'The defence failed.')}</p><p>In the book the defenders held until dawn, and the Horn of Helm sounded. Try again from the start of this stage: <b>${esc(PHASES[i].name)}</b>.</p>`, buttons: [{ label: `Try “${PHASES[i].name}” again`, value: 'retry', primary: true }, { label: 'Start over', value: 'restart' }, { label: 'Back to the battles', value: 'exit' }] });
    if (!S) return;
    if (v === 'retry') { restore(); S.phase = -1; runFrom(i); }
    else if (v === 'restart') { S = fresh(); art = paintBackdrop(stage.detail, false); runFrom(0); }
    else if (v === 'exit') env.exit();
  }
  async function victory() {
    S.over = true; sound.bed('drums', 0); sound.bed('rain', 0); sound.bed('wind', 0.3);
    const st = S.stats, g = S.heroes.gimli.count, l = S.heroes.legolas.count;
    const men = Math.round(menTotal()), start = st.startMen || 950;
    const glory = Math.round(st.kills + st.trampled * 0.5 + st.ladders * 15 + st.rams * 60 + st.sappers * 25 + S.dike.saved * 2 + men * 1.5 + (st.eomerSaved && st.eomerSaved !== 'no' ? 80 : 0) + st.breachDelay);
    const contest = g > l ? `Gimli wins the contest, ${g} to ${l}.` : g < l ? `Legolas wins this time, ${l} to ${g}.` : `They are level, ${g} each.`;
    const v = await ui.card({
      kicker: 'Victory · 4 March 3019', title: 'The Hornburg holds',
      html: `<p>The Orcs fled down the coomb into the wood that was not there at dusk, and none of them came out. Théoden rode to meet Gandalf on the field.</p>
      <div class="stats">
        <div class="stat"><b>${men}</b><span>men still standing, of about ${start}</span></div>
        <div class="stat"><b>${S.dike.saved}</b><span>of Gamling’s men brought back from the Dike</span></div>
        <div class="stat"><b>${st.ladders}</b><span>ladders thrown down</span></div>
        <div class="stat"><b>${st.rams}</b><span>rams broken</span></div>
        <div class="stat"><b>${st.sappers}</b><span>bearers of the blasting fire shot down</span></div>
        <div class="stat"><b>${st.trampled + st.wood}</b><span>routed at dawn, ${st.wood} of them into the wood</span></div>
        <div class="stat"><b>${glory}</b><span>glory</span></div>
      </div>
      <p><b>${esc(contest)}</b></p>
      ${comparison([
        ['Gimli’s count', String(g), '42'],
        ['Legolas’s count', String(l), '41'],
        ['Éomer at the gate', st.eomerSaved === 'gimli' ? 'saved by Gimli' : st.eomerSaved === 'you' ? 'saved by your sally' : st.eomerSaved === 'no' ? 'wounded and carried in' : 'no sally made', 'saved by Gimli, his first two kills'],
        ['The Deeping Wall', S.breached ? 'broken by the blasting fire' : 'held all night', 'broken at the culvert by the blasting fire'],
        ['The Horn of Helm', S.hornBy === 'you' ? 'sounded at your word' : 'sounded at the last moment', 'sounded at dawn at Théoden’s word'],
        ['The rout', `${st.trampled + st.wood} routed, ${st.wood} into the wood`, 'none who fled into the wood came out'],
      ])}`,
      buttons: [{ label: 'March on Isengard next', value: 'next', primary: true }, { label: 'Read the codex', value: 'codex' }, { label: 'Defend Helm’s Deep again', value: 'again' }, { label: 'Back to the battles', value: 'exit' }],
    });
    if (!S) return;
    if (v === 'codex') { await openCodex({ battle: 'helms-deep', focus: 'game-hd' }); if (S) victory(); return; }
    if (v === 'next') env.next('isengard');
    else if (v === 'again') { S = fresh(); art = paintBackdrop(stage.detail, false); runFrom(0); }
    else if (v === 'exit') env.exit();
  }
  function runFrom(i) {
    S.stats.startMen = S.stats.startMen || SECTORS.reduce((a, s) => a + s.men, 0) + 150;
    run(i).catch((e) => console.error(e));
  }

  async function togglePause() {
    if (!S || S.over || ui.cardOpen()) return;
    S.paused = true;
    const i = Math.max(0, S.phase);
    const v = await ui.card({ kicker: 'Paused', title: 'Helm’s Deep', html: `<p>The battle waits. ${S.phase >= 0 ? `Stage: <b>${esc(PHASES[i].name)}</b>.` : ''}</p>`, buttons: [{ label: 'Back to the battle', value: 'resume', primary: true }, { label: 'Open the codex', value: 'codex' }, { label: 'Restart this stage', value: 'retry' }, { label: 'Back to the battles', value: 'exit' }] });
    if (!S) return;
    if (v === 'codex') { await openCodex({ battle: 'helms-deep' }); if (!S) return; S.paused = false; togglePause(); return; }
    if (v === 'retry' && checkpoint) { const res = S.resolve; restore(); S.resolve = null; res?.('abort'); S.phase = -1; runFrom(i); return; }
    if (v === 'exit') { env.exit(); return; }
    S.paused = false;
  }

  return {
    start() {
      S = fresh();
      art = paintBackdrop(stage.detail, false);
      stage.onResize = () => { if (S) art = paintBackdrop(stage.detail, S.breached); };
      pointer = new Pointer(stage, { tap: (x, y) => tap(x, y + CAM), drag: (x, y) => drag(x, y + CAM), down: (x, y) => drag(x, y + CAM) });
      L = loop((dt, t) => {
        if (S) { update(dt); weather(dt); fx.update(dt); }
        render(t);
        rafHud = (rafHud + 1) % 4; if (!rafHud) updateHud();
      });
      sound.bed('rain', 1); sound.bed('wind', 0.5);
      (async () => {
        const v = await ui.card({ kicker: 'The Two Towers · Book III, chapter 7', title: 'Helm’s Deep', html: STORY.intro, buttons: [{ label: 'Begin', value: true, primary: true }, { label: 'Back to the battles', value: 'exit' }] });
        if (!S) return;
        if (v === 'exit') { env.exit(); return; }
        sound.start(); sound.bed('rain', 1); sound.bed('wind', 0.5);
        runFrom(0);
      })();
    },
    stop() {
      L?.stop(); pointer?.destroy(); stage.onResize = null;
      ui.prompt('sally', null); ui.prompt('retreat', null); ui.prompt('fallback', null); ui.prompt('horn', null);
      if (S?.resolve) { const r = S.resolve; S.resolve = null; r('abort'); }
      S = null;
    },
    togglePause,
    pause(on) { if (on && S && !S.paused && !ui.cardOpen()) togglePause(); },
    key(e) {
      if (!S) return;
      const ids = ['legolas', 'gimli', 'aragorn', 'eomer'];
      if (e.key >= '1' && e.key <= '4') { S.sel = ids[+e.key - 1]; ui.toast(`Now tap where ${S.heroes[S.sel].name} should go.`, 1400); }
      if ('qwer'.includes(e.key.toLowerCase()) && e.key.length === 1) useAbility(ids['qwer'.indexOf(e.key.toLowerCase())]);
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (S.charge || pointer.y + CAM < WALL.base - 6) return; volley(pointer.x, pointer.y + CAM); }
    },
    // for testing: jump ahead
    debug: {
      state: () => S,
      step(n, dt) { for (let i = 0; i < n && S; i++) { update(dt); if (S) { weather(dt); fx.update(dt); } } },
      tap, volley, useAbility, sally, horn, fallBack: () => fallBack(true), retreat: () => startRetreat('ordered'), placeHero,
    },
  };
}

/** A still picture of the field for the menu. */
export function preview(cv) {
  const c = cv.getContext('2d'), k = cv.width / VW;
  const art = paintBackdrop(0.5, false), clouds = paintClouds();
  c.setTransform(k, 0, 0, k, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, 440); g.addColorStop(0, '#06080f'); g.addColorStop(1, '#1a1f2c');
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  c.drawImage(clouds, 0, -10, 1600, 300);
  c.drawImage(art.cv, art.X0, art.Y0, art.cv.width / art.k, art.cv.height / art.k);
  const R = rng(5);
  for (let i = 0; i < 160; i++) {
    const x = R.range(120, 1500), y = R.range(520, 880), s = sc(y);
    drawFoe(c, { kind: R.pick(['orc', 'uruk', 'dun']), x, y, face: 1, ph: R() * 9, state: 'march', torch: R() < 0.2 }, s, R() * 9);
  }
  c.fillStyle = 'rgba(4,6,14,.35)'; c.fillRect(0, 0, VW, VH);
  c.globalCompositeOperation = 'lighter';
  for (let x = WALL.x0 + 40; x < WALL.x1; x += 120) drawGlow(c, x, WALL.top - 20, 60, '255,150,60', 0.6);
  for (let i = 0; i < 40; i++) drawGlow(c, R.range(150, 1500), R.range(520, 880), 30, '255,140,50', 0.4);
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = 'rgba(170,180,205,.25)'; c.beginPath();
  for (let i = 0; i < 300; i++) { const x = R.range(0, 1600), y = R.range(0, 900); c.moveTo(x, y); c.lineTo(x - 3, y - 18); }
  c.stroke();
}
