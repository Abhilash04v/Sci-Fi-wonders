// THE FALL OF ISENGARD: the Ents' assault on the night of 2 March 3019, the flooding of the ring on 3 March,
// and the Voice of Saruman on 5 March, as The Two Towers (Book III, chapters 9 and 10) tells them.
//
// The ring of Isengard is seen from above and a little to the south, so the ring-wall looks oval and Orthanc
// rises out of its middle. Three stages: breaking Isengard, the flood, and the Voice of Saruman.

import { VW, clamp, lerp, dist, rng, noise2, canvas, drawGlow, Particles, loop, Pointer, esc } from './core.js';
import { loreNote, openCodex, comparison } from './codex.js';

export const meta = { id: 'isengard', title: 'Isengard' };

// ------------------------------------------------------------------ the ground
const RING = { x: 800, y: 500, rx: 380, ry: 255 };
const RIVER = [[1060, -30], [1110, 90], [1180, 190], [1250, 320], [1275, 480], [1255, 640], [1200, 780], [1150, 940]];
const LAKE = { x: 1150, y: 100, rx: 115, ry: 72 };             // the hollow where the dammed Isen gathers
const DAM = { x: 1180, y: 192, ux: 0.5, uy: 0.866 };            // (ux, uy): the river's direction there
const NSEG = 24, GATE_SEG = 6, NEAR_SEG = 21;           // segment 21 is the stretch of wall nearest the lake                                    // segment 6 faces due south
const TAU = Math.PI * 2;
const rho = (x, y) => Math.hypot((x - RING.x) / RING.rx, (y - RING.y) / RING.ry);
const angOf = (x, y) => Math.atan2((y - RING.y) / RING.ry, (x - RING.x) / RING.rx);
const segOf = (x, y) => ((Math.round(angOf(x, y) / (TAU / NSEG)) % NSEG) + NSEG) % NSEG;
const onRing = (a, k = 1) => [RING.x + Math.cos(a) * RING.rx * k, RING.y + Math.sin(a) * RING.ry * k];
const segDiff = (a, b) => { const d = Math.abs(a - b) % NSEG; return Math.min(d, NSEG - d); };
const polar = (deg, k) => onRing((deg * Math.PI) / 180, k);
function riverPoint(x, y) {
  let best = 1e9, bp = RIVER[0];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1], dx = bx - ax, dy = by - ay;
    const u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1), px = ax + u * dx, py = ay + u * dy, d = Math.hypot(x - px, y - py);
    if (d < best) { best = d; bp = [px, py]; }
  }
  return [bp[0], bp[1], best];
}
const riverDist = (x, y) => riverPoint(x, y)[2];

const DIFF = {
  squire: { label: 'Squire', foe: 0.7, fire: 0.75, hp: 1.3, will: 1.25 },
  rider: { label: 'Rider', foe: 1, fire: 1, hp: 1, will: 1 },
  marshal: { label: 'Marshal', foe: 1.35, fire: 1.25, hp: 0.85, will: 0.82 },
};

const ENTS = [
  { id: 'treebeard', name: 'Treebeard', face: 'T', color: '#9fb38a', hp: 170, speed: 50, dps: 22, r: 28, h: 118, ability: 'Hoom! Rally', cdMax: 40, leaf: '#55684a', bark: '#5d5244', beard: '#8a9a78' },
  { id: 'quickbeam', name: 'Quickbeam', face: 'Q', color: '#e07a5a', hp: 115, speed: 72, dps: 16, r: 22, h: 104, ability: 'Hasty!', cdMax: 26, leaf: '#4f6e3a', bark: '#8a7b68', berry: '#d8442c' },
  { id: 'beechbone', name: 'Beechbone', face: 'B', color: '#c98a4a', hp: 125, speed: 54, dps: 19, r: 24, h: 110, ability: 'Stamp', cdMax: 20, leaf: '#9a6a32', bark: '#7c7468' },
  { id: 'oak', name: 'An oak-Ent', face: 'O', color: '#7fa05a', hp: 150, speed: 46, dps: 24, r: 27, h: 114, ability: 'Uproot', cdMax: 30, leaf: '#3d5a2a', bark: '#4e4236' },
];

const FORGES = [polar(210, 0.62), polar(330, 0.62), polar(30, 0.62), polar(150, 0.62), polar(115, 0.62), polar(65, 0.62)];
const BARRACKS = [polar(180, 0.72), polar(0, 0.72), polar(250, 0.62), polar(290, 0.62)];
const VENTS = [0, 45, 90, 135, 180, 225, 270, 315].map((d) => polar(d, 0.4));
const PITS = [15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345].map((d) => polar(d, 0.84));
const STONES = [[905, 176], [960, 215], [1040, 252], [1020, 172], [1330, 232], [1395, 292], [1350, 365], [1425, 430], [700, 176], [1470, 520]];

const STORY = {
  intro: `<p>On the afternoon of 2 March the Entmoot ended. The Ents came out of Derndingle with a great shout and marched on Isengard, singing, with the dark Huorns behind them. Saruman’s army had already gone south to Helm’s Deep. What was left in the ring was his fire, his forges, a garrison of Orcs — and Saruman.</p>
  <ul><li><b>Pick an Ent</b> (below, or tap it), then <b>tap the ground</b> to walk, or <b>tap a building, an Orc or the wall</b> to attack it. Ents crush any Orc they walk into.</li><li><b>Saruman’s fire</b> bursts from the vents: watch for a glowing ring and step away. A burning Ent must reach the river.</li><li>Each Ent has a power, and once you may call the <b>Huorns</b> down on a crowd of Orcs.</li></ul>`,
  break: `<p>Tear down the <b>gate</b>, smash the six <b>forges</b> and the four <b>barracks</b> of the Orcs before dawn (in six minutes). Break fewer than half of them and the attack fails. The walls crack like crusts in an Ent’s hands; Orthanc will not. Keep your Ents out of the fire: Ents fear fire above all things.</p>`,
  flood: `<p>Saruman has shut himself in Orthanc, and his fires still roar in the pits. Treebeard has a better weapon than hands.</p><ol><li><b>Dam the Isen</b>: tap a boulder to send an Ent to carry it to the dam on the river.</li><li><b>Drag a channel</b> from the lake behind the dam to a gap in the ring-wall. The Ents will dig it.</li><li><b>Let the river go</b>, and drown the fires.</li></ol><p>Orcs from the caves will try to choke your channels with rubble.</p>`,
  voice: `<p>5 March. Théoden, Gandalf and their company ride into the drowned ring and stand under Orthanc. Saruman comes out on a balcony high above, and speaks; and his voice is the most perilous thing left in him.</p><p>As he speaks, his <b>honeyed words</b> (gold) and <b>barbs</b> (red) drift down towards the listeners. <b>Tap them</b> before they reach the company. If too many get through, the company’s will fails.</p>`,
};

// The speeches are this game's own words, not the book's.
const SPEECHES = [
  { to: 'To Théoden', text: 'Théoden, my *friend*, why come you to my door with spears? *Peace* was ever my wish for Rohan. Long have I given your house *counsel*, and *gladly* would I give it again. Take my hand in *friendship*, and I will *heal* what has been harmed.' },
  { to: 'To the Riders', text: 'You are weary, and your losses *grieve* me. It need not have been so. I am *patient*, and *merciful* to those who come to me in *wisdom*. *Choose* well, men of the Mark: *safety* and *honour* are offered to you this day.' },
  { to: 'To Théoden', text: 'Gandalf has led you to ruin with his wandering, as he leads all who *trust* him. I alone have studied the *ancient* arts long enough to *save* you. Stay with me, King, and you shall be *strong* again, *rich* in horses and in *glory*.' },
  { to: 'In anger', text: 'Go back to your thatched hall, little king, and sit among your !dogs. What is the House of Eorl but !herdsmen playing at !lords? Your !brats will !beg at my gate before the !year is out!' },
  { to: 'To Gandalf', text: 'Gandalf, old *friend*. We are of an *ancient* order, you and I, the *wise* of the world. Why spend our *wisdom* on squabbling kings? Come up, and let us take *counsel* *together*, as once we did, and set all things *right*.' },
];
const REPLIES = [
  { who: 'Gimli', text: 'Gimli growls that this wizard’s words stand on their heads: in his speech “help” means ruin and “saving” means slaying.' },
  { who: 'Éomer', text: 'Éomer warns the King: they have won a victory at great cost, and now this old liar would have them make peace with the one who began the war.' },
  { who: 'Théoden', text: 'Théoden answers at last, in his own voice. There will be peace between them, he says, when Saruman and all his works have perished — and not before. He is the son of kings, and he will not bow to a wizard who burns his people.' },
  { who: 'Gandalf', text: 'Gandalf laughs. He offers Saruman his freedom: give up the key of Orthanc and his staff, and come down. Saruman’s face twists with hate; he turns to go back inside.' },
];
const STEPS = ['s0', 'r0', 's1', 'r1', 's2', 'r2', 's3', 's4', 'fin'];

// ------------------------------------------------------------------ drawing
function drawEnt(c, e, t, sel) {
  const x = e.x, y = e.y, h = e.h, sway = Math.sin(t * 1.6 + e.ph) * 3, step = e.moving ? Math.sin(t * 5 + e.ph) * 5 : 0;
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y, e.r * 1.2, e.r * 0.45, 0, 0, TAU); c.fill();
  if (sel) { c.strokeStyle = 'rgba(232,185,106,.95)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y, e.r * 1.45, e.r * 0.6, 0, 0, TAU); c.stroke(); }
  if (e.down) {
    c.fillStyle = '#2a221a'; c.beginPath(); c.ellipse(x, y - 8, e.r * 1.8, e.r * 0.5, 0.2, 0, TAU); c.fill();
    c.fillStyle = '#1a1512'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x - e.r + i * e.r * 0.5, y - 12, 4, 0, TAU); c.fill(); }
    return;
  }
  c.strokeStyle = e.bark; c.lineCap = 'round';
  c.lineWidth = e.r * 0.42;
  c.beginPath(); c.moveTo(x - e.r * 0.35, y - h * 0.32); c.lineTo(x - e.r * 0.45 - step, y); c.moveTo(x + e.r * 0.35, y - h * 0.32); c.lineTo(x + e.r * 0.45 + step, y); c.stroke();
  c.fillStyle = e.bark;
  c.beginPath(); c.moveTo(x - e.r * 0.5, y - h * 0.3); c.lineTo(x - e.r * 0.36 + sway * 0.3, y - h * 0.86); c.lineTo(x + e.r * 0.36 + sway * 0.3, y - h * 0.86); c.lineTo(x + e.r * 0.5, y - h * 0.3); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,240,210,.1)'; c.beginPath(); c.moveTo(x - e.r * 0.5, y - h * 0.3); c.lineTo(x - e.r * 0.36 + sway * 0.3, y - h * 0.86); c.lineTo(x - e.r * 0.1 + sway * 0.3, y - h * 0.86); c.lineTo(x - e.r * 0.18, y - h * 0.3); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 1.5; c.beginPath();
  for (let i = -2; i <= 2; i++) { c.moveTo(x + i * e.r * 0.16, y - h * 0.32); c.lineTo(x + i * e.r * 0.13 + sway * 0.3, y - h * 0.84); }
  c.stroke();
  const swing = e.swing > 0 ? Math.sin(e.swing * 12) : 0;
  const lx = x - e.r * 1.3 - swing * 10, ly = y - h * 0.42 - swing * 30, rx = x + e.r * 1.3 + swing * 10, ry = y - h * 0.42 + swing * 26;
  c.strokeStyle = e.bark; c.lineWidth = e.r * 0.26;
  c.beginPath();
  c.moveTo(x - e.r * 0.36, y - h * 0.74); c.quadraticCurveTo(x - e.r * 1.2, y - h * 0.62 - swing * 18, lx, ly);
  c.moveTo(x + e.r * 0.36, y - h * 0.74); c.quadraticCurveTo(x + e.r * 1.2, y - h * 0.62 + swing * 18, rx, ry);
  c.stroke();
  c.lineWidth = 2; c.beginPath();
  for (const [hx, hy, s] of [[lx, ly, -1], [rx, ry, 1]]) for (let k = -1; k <= 1; k++) { c.moveTo(hx, hy); c.lineTo(hx + s * 7 + k * 4, hy + 9); }
  c.stroke();
  const fy = y - h * 0.78, fx0 = x + sway * 0.3;
  c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(fx0 - 7, fy, 4, 3, 0, 0, TAU); c.ellipse(fx0 + 7, fy, 4, 3, 0, 0, TAU); c.fill();
  c.fillStyle = e.fury > 60 ? '#ffcf6a' : '#b8d48a'; c.beginPath(); c.arc(fx0 - 7, fy, 1.7, 0, TAU); c.arc(fx0 + 7, fy, 1.7, 0, TAU); c.fill();
  if (e.beard) { c.fillStyle = e.beard; c.beginPath(); c.moveTo(fx0 - 10, fy + 6); c.quadraticCurveTo(fx0, fy + 40, fx0 + 10, fy + 6); c.fill(); }
  const cy = y - h * 0.92 + sway * 0.2;
  c.fillStyle = e.leaf;
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + e.ph; c.beginPath(); c.arc(x + sway + Math.cos(a) * e.r * 0.7, cy - 10 + Math.sin(a) * e.r * 0.42, e.r * 0.62, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,255,220,.1)'; c.beginPath(); c.arc(x + sway - e.r * 0.3, cy - 18, e.r * 0.5, 0, TAU); c.fill();
  if (e.berry) { c.fillStyle = e.berry; for (let i = 0; i < 9; i++) { const a = i * 2.39 + e.ph; c.beginPath(); c.arc(x + sway + Math.cos(a) * e.r * 0.9, cy - 8 + Math.sin(a) * e.r * 0.5, 2.6, 0, TAU); c.fill(); } }
}

function drawOrc(c, o, t) {
  const x = o.x, y = o.y, h = 18, sw = o.moving ? Math.sin(t * 11 + o.ph) * 2 : 0;
  if (o.onWall < 0) { c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y, 6, 2.5, 0, 0, TAU); c.fill(); }
  c.strokeStyle = '#191613'; c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 2, y - h * 0.4); c.lineTo(x - 3 - sw, y); c.moveTo(x + 2, y - h * 0.4); c.lineTo(x + 3 + sw, y); c.stroke();
  c.fillStyle = '#191613'; c.beginPath(); c.moveTo(x - 4.5, y - h * 0.82); c.lineTo(x + 4.5, y - h * 0.82); c.lineTo(x + 3.5, y - h * 0.38); c.lineTo(x - 3.5, y - h * 0.38); c.closePath(); c.fill();
  c.beginPath(); c.arc(x, y - h * 0.92, 2.8, 0, TAU); c.fill();
  c.fillStyle = '#8a8e94'; c.beginPath(); c.arc(x, y - h * 0.95, 3, Math.PI, 0); c.fill();
  c.fillStyle = '#e8e4da'; c.fillRect(x - 1, y - h * 0.7, 2, 2);                // the White Hand on the shield
  if (o.kind === 'torch') { c.strokeStyle = '#3a2a18'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 4, y - h * 0.6); c.lineTo(x + 6, y - h * 1.15); c.stroke(); c.fillStyle = '#ffb347'; c.beginPath(); c.ellipse(x + 6, y - h * 1.22, 2, 3.5, 0, 0, TAU); c.fill(); }
  else if (o.kind === 'sab') { c.strokeStyle = '#6b5a44'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 5, y - h * 0.5); c.lineTo(x + 7, y - h * 1.1); c.stroke(); c.fillStyle = '#4a4038'; c.beginPath(); c.arc(x - 4, y - h * 0.62, 4, 0, TAU); c.fill(); }
  else { c.strokeStyle = '#6b6258'; c.lineWidth = 1.2; c.beginPath(); c.arc(x + 4, y - h * 0.7, 5, -1.2, 1.2); c.stroke(); }
}

function drawOrthanc(c, t, light) {
  const x = RING.x, y = RING.y, top = 130, w = 46;
  c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x + 46, y + 8, 76, 22, 0.1, 0, TAU); c.fill();
  const g = c.createLinearGradient(x - w, 0, x + w, 0);
  g.addColorStop(0, '#16161a'); g.addColorStop(0.35, '#34353d'); g.addColorStop(0.5, '#0b0b0d'); g.addColorStop(0.75, '#25262d'); g.addColorStop(1, '#0a0a0c');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.82, top + 40); c.lineTo(x + w * 0.82, top + 40); c.lineTo(x + w, y); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(160,170,190,.2)'; c.lineWidth = 1.2; c.beginPath();
  for (let i = -3; i <= 3; i++) { c.moveTo(x + i * w * 0.27, y); c.lineTo(x + i * w * 0.23, top + 40); }
  c.stroke();
  const horns = [[-36, 72], [-12, 94], [12, 90], [36, 70]];
  c.fillStyle = '#0d0d10';
  for (const [dx, hh] of horns) { c.beginPath(); c.moveTo(x + dx - 9, top + 44); c.lineTo(x + dx * 1.18, top + 44 - hh); c.lineTo(x + dx + 9, top + 44); c.closePath(); c.fill(); }
  c.strokeStyle = 'rgba(200,210,230,.28)'; c.beginPath(); for (const [dx, hh] of horns) { c.moveTo(x + dx - 4, top + 40); c.lineTo(x + dx * 1.18, top + 44 - hh); } c.stroke();
  c.fillStyle = '#050506'; c.beginPath(); c.moveTo(x - 10, y - 4); c.lineTo(x - 10, y - 34); c.quadraticCurveTo(x, y - 46, x + 10, y - 34); c.lineTo(x + 10, y - 4); c.fill();
  c.fillStyle = '#26272c'; for (let i = 0; i < 5; i++) c.fillRect(x - 16 + i * 1.5, y + i * 3, 32 - i * 3, 3);
  drawGlow(c, x, top + 110, 14, '255,210,140', light);
}

function paintGround(detail) {
  const X0 = -400, Y0 = -200, W = 2400, H = 1300, k = detail;
  const cv = canvas(W * k, H * k), c = cv.getContext('2d');
  c.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
  const n = noise2(17), R = rng(9);
  // the Wizard's Vale: a waste of weeds, stones and stumps
  const gg = c.createLinearGradient(0, -200, 0, 1100); gg.addColorStop(0, '#22251f'); gg.addColorStop(1, '#34312a');
  c.fillStyle = gg; c.fillRect(X0, Y0, W, H);
  for (let i = 0; i < 3500; i++) {
    const x = R.range(X0, X0 + W), y = R.range(Y0, Y0 + H), v = n(x / 120, y / 80);
    c.fillStyle = v > 0.52 ? `rgba(90,100,64,${(v - 0.52) * 0.55})` : `rgba(0,0,0,${(0.52 - v) * 0.3})`;
    c.fillRect(x, y, R.range(4, 16), R.range(2, 6));
  }
  for (let i = 0; i < 170; i++) {          // the stumps of the trees Saruman felled for his fires
    const x = R.range(X0, X0 + W), y = R.range(Y0, Y0 + H); if (rho(x, y) < 1.12 || riverDist(x, y) < 40) continue;
    c.fillStyle = '#3a3026'; c.beginPath(); c.ellipse(x, y, 5, 3, 0, 0, TAU); c.fill();
    c.fillStyle = '#7a6850'; c.beginPath(); c.ellipse(x, y - 1, 3.4, 1.8, 0, 0, TAU); c.fill();
  }
  // the roots of Methedras to the north
  const mg = c.createLinearGradient(0, -200, 0, 120); mg.addColorStop(0, '#0e0e11'); mg.addColorStop(1, 'rgba(25,25,28,0)');
  c.fillStyle = mg; c.fillRect(X0, Y0, W, 320);
  c.fillStyle = '#16161a'; c.beginPath(); c.moveTo(X0, 40);
  for (let x = X0; x <= X0 + W; x += 60) c.lineTo(x, 20 - n(x / 200, 2) * 140);
  c.lineTo(X0 + W, Y0); c.lineTo(X0, Y0); c.closePath(); c.fill();
  // the hollow north of the dam, and the river's bed
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, TAU); c.fill();
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#191b18'; c.lineWidth = 70; c.beginPath(); RIVER.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  c.strokeStyle = '#403e35'; c.lineWidth = 50; c.stroke();
  c.strokeStyle = '#2b2b27'; c.lineWidth = 34; c.stroke();
  // the floor inside the ring: paved, with roads running in to Orthanc
  c.save(); c.beginPath(); c.ellipse(RING.x, RING.y, RING.rx * 0.95, RING.ry * 0.95, 0, 0, TAU); c.clip();
  c.fillStyle = '#2b2b30'; c.fillRect(RING.x - 400, RING.y - 280, 800, 560);
  for (let i = 0; i < 1800; i++) { const x = R.range(400, 1200), y = R.range(230, 770), v = n(x / 60, y / 40); c.fillStyle = `rgba(${v > 0.5 ? '160,160,170' : '0,0,0'},${Math.abs(v - 0.5) * 0.25})`; c.fillRect(x, y, R.range(8, 22), R.range(5, 12)); }
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1;
  for (let y = 240; y < 780; y += 16) { c.beginPath(); c.moveTo(400, y); c.lineTo(1200, y); c.stroke(); }
  for (let a = 0; a < TAU - 0.01; a += TAU / 8) {
    const [x1, y1] = onRing(a, 0.93);
    c.strokeStyle = '#3a3a41'; c.lineWidth = 14; c.beginPath(); c.moveTo(RING.x, RING.y); c.lineTo(x1, y1); c.stroke();
    c.fillStyle = '#52525a';                  // the pillars that lined the roads, linked with chains
    for (let k2 = 0.22; k2 < 0.92; k2 += 0.12) { const [px, py] = onRing(a, k2); c.beginPath(); c.arc(px + 10, py, 2.4, 0, TAU); c.arc(px - 10, py, 2.4, 0, TAU); c.fill(); }
  }
  c.restore();
  for (const [x, y] of PITS) { c.fillStyle = '#060506'; c.beginPath(); c.ellipse(x, y, 18, 11, 0, 0, TAU); c.fill(); c.strokeStyle = '#43434a'; c.lineWidth = 2; c.stroke(); }
  for (const [x, y] of VENTS) { c.fillStyle = '#0d0c0c'; c.beginPath(); c.ellipse(x, y, 13, 8, 0, 0, TAU); c.fill(); c.strokeStyle = '#5a5048'; c.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 4, y - 7); c.lineTo(x + i * 4, y + 7); c.stroke(); } }
  return { cv, X0, Y0, k };
}

// ------------------------------------------------------------------ the water
// A height field of 10-unit cells and the water standing on it; water moves to whichever neighbour's
// surface is lower. The ring's floor is a basin: the only ways in are channels the Ents dig.
const GW = 160, GH = 90, CELL = 10, SRC_I = 107;
function makeWater() {
  const H = new Float32Array(GW * GH), W = new Float32Array(GW * GH), base = new Float32Array(GW * GH), dam = [];
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, k = j * GW + i, r = rho(x, y);
    let h = 60 - y * 0.02 + (y < 90 ? (90 - y) * 0.8 : 0);
    const dr = riverDist(x, y);
    if (dr < 30) h = Math.min(h, 14 - y * 0.008 + (dr / 30) * 6);
    const dl = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry);
    if (dl < 1) h = Math.min(h, 18 + dl * 12);
    if (r < 0.93) h = 12;
    if (r >= 0.93 && r <= 1.04) h = 130;
    if (Math.hypot((x - RING.x) / 50, (y - RING.y) / 22) < 1) h = 200;          // Orthanc
    for (const [px, py] of PITS) if (Math.hypot((x - px) / 20, (y - py) / 13) < 1) h = 2;
    for (const [px, py] of VENTS) if (Math.hypot((x - px) / 15, (y - py) / 10) < 1) h = 6;
    H[k] = h; base[k] = h;
    if (dr < 24 && r > 1.1) W[k] = 1.2;
    const a = (x - DAM.x) * DAM.ux + (y - DAM.y) * DAM.uy, p = (x - DAM.x) * DAM.uy - (y - DAM.y) * DAM.ux;
    if (Math.abs(a) < 18 && Math.abs(p) < 62) dam.push(k);
  }
  return { H, W, base, dam, isFast: new Uint8Array(GW * GH), fast: [] };
}
const cellOf = (x, y) => clamp(Math.floor(y / CELL), 0, GH - 1) * GW + clamp(Math.floor(x / CELL), 0, GW - 1);

// ------------------------------------------------------------------ the game
export function create(env) {
  const { stage, sound, ui } = env;
  const D = DIFF[env.difficulty] || DIFF.rider;
  const R = rng((Date.now() & 0xffff) + 3);
  const fx = new Particles(1600);
  let art = null, S = null, checkpoint = null, L = null, pointer = null, hudTick = 0, uid = 1;
  const waterImg = canvas(GW, GH), wctx = waterImg.getContext('2d'), wdata = wctx.createImageData(GW, GH);

  function fresh() {
    return {
      phase: -1, pt: 0, over: false, paused: false, resolve: null, later: [], events: {}, shake: 0,
      ents: ENTS.map((e, i) => ({ ...e, hpMax: e.hp * D.hp, hp: e.hp * D.hp, x: 960 + i * 55, y: 772 + (i % 2) * 16, tx: null, ty: null, path: [], target: null, after: null, fury: 0, burn: 0, peril: false, down: false, cd: 0, active: 0, ph: R() * 6, swing: 0, moving: false, carry: null, dig: null, count: 0 })),
      sel: 'treebeard', all: false,
      segs: Array.from({ length: NSEG }, (_, k) => ({ k, a: (k * TAU) / NSEG, hp: k === GATE_SEG ? 700 : 720, hpMax: k === GATE_SEG ? 700 : 720, broken: false, gate: k === GATE_SEG })),
      builds: [
        ...FORGES.map(([x, y], i) => ({ id: `forge${i}`, kind: 'forge', x, y, hp: 600, hpMax: 600, broken: false, r: 36 })),
        ...BARRACKS.map(([x, y], i) => ({ id: `barracks${i}`, kind: 'barracks', x, y, hp: 500, hpMax: 500, broken: false, r: 38, spawn: 3 + i * 1.5 })),
      ],
      vents: VENTS.map(([x, y]) => ({ x, y, state: 'idle', t: 0 })),
      fires: [...PITS.map(([x, y]) => ({ x, y, kind: 'pit', out: false })), ...VENTS.map(([x, y]) => ({ x, y, kind: 'vent', out: false }))],
      orcs: [], shots: [], huorns: 1, shadow: null, saruman: null, ventT: 7, pitT: 60,
      boulders: [], dam: 0, channels: [], rubble: [], drawing: null, released: false, releaseT: 0, water: null, flowT: 0, sabT: 0,
      voice: null,
      stats: { forges: 0, barracks: 0, walls: 0, gate: false, orcs: 0, huorn: 0, beechbone: 'alive', burns: 0, firesOut: 0, firesTotal: 0, will: 0, staff: false, stone: null, rubble: 0, sabs: 0 },
    };
  }
  const after = (sec, fn) => S.later.push({ t: sec, fn });
  const ent = (id) => S.ents.find((e) => e.id === id);
  const alive = () => S.ents.filter((e) => !e.down);
  const selected = () => (S.all ? alive() : [ent(S.sel)].filter((e) => e && !e.down));
  const segPos = (s, k = 1) => onRing(s.a, k);
  const isOpen = (k) => S.segs[((k % NSEG) + NSEG) % NSEG].broken;
  const depthAt = (x, y) => (S.water ? S.water.W[cellOf(x, y)] : 0);

  // ---------------------------------------------------------------- routes
  // The way around the outside of the ring, if a straight line from a to b would cut through it.
  function detour(ax, ay, bx, by, rr = 1.17, dir = 0) {
    let dips = false;
    for (let t = 0.05; t < 1; t += 0.05) if (rho(lerp(ax, bx, t), lerp(ay, by, t)) < 1.08) { dips = true; break; }
    if (!dips) return [];
    const a0 = angOf(ax, ay); let da = angOf(bx, by) - a0;
    while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    if (dir && Math.sign(da) !== dir) da += dir * TAU;
    const n = Math.max(2, Math.ceil(Math.abs(da) / (Math.PI / 8)));
    const pts = []; for (let i = 1; i < n; i++) pts.push(onRing(a0 + (da * i) / n, rr));
    return pts;
  }
  function crossing(ax, ay, bx, by) {
    const inside = rho(ax, ay) < 1;
    for (let t = 0.02; t <= 1; t += 0.02) { const x = lerp(ax, bx, t), y = lerp(ay, by, t); if ((rho(x, y) < 1) !== inside) return segOf(x, y); }
    return -1;
  }
  /** Send an Ent to (x, y), round the ring or through a gap in it. Without `urgent`, an Ent breaks through
   *  the wall rather than walk a long way round to a gap. */
  function routeTo(e, x, y, urgent = false) {
    const pts = [];
    const in0 = rho(e.x, e.y) < 0.97, in1 = rho(x, y) < 0.97;
    if (!in0 && !in1) pts.push(...detour(e.x, e.y, x, y));
    else if (in0 !== in1) {
      const k = crossing(e.x, e.y, x, y);
      let g = null;
      if (k >= 0 && isOpen(k)) g = S.segs[k];
      else if (k >= 0) {
        const gaps = S.segs.filter((s) => s.broken).sort((a, b) => segDiff(a.k, k) - segDiff(b.k, k));
        if (gaps[0] && (urgent || segDiff(gaps[0].k, k) <= 4)) g = gaps[0];
      }
      if (g) {
        const [ox, oy] = segPos(g, 1.16), [ix, iy] = segPos(g, 0.8);
        if (in0) pts.push([ix, iy], [ox, oy], ...detour(ox, oy, x, y));
        else pts.push(...detour(e.x, e.y, ox, oy), [ox, oy], [ix, iy]);
      }
    }
    pts.push([x, y]);
    e.path = pts; [e.tx, e.ty] = e.path.shift();
  }
  function nearestWater(x, y) {
    if (!S.water) { const [px, py] = riverPoint(x, y); return [px, py]; }
    let best = null, bd = 1e9;
    for (let j = 1; j < GH - 2; j += 2) for (let i = 1; i < GW - 1; i += 2) {
      if (S.water.W[j * GW + i] < 1.6) continue;
      const px = (i + 0.5) * CELL, py = (j + 0.5) * CELL, d = dist(px, py, x, y);
      if (d < bd) { bd = d; best = [px, py]; }
    }
    return best || riverPoint(x, y);
  }
  function quench(e) {
    if (!e || e.down) return;
    const [wx, wy] = nearestWater(e.x, e.y);
    e.target = null; e.after = null; e.dig = null;
    routeTo(e, wx, wy, true);
    sound.play('low', 0.6);
  }

  // ---------------------------------------------------------------- orders
  function pick(x, y) {
    if (S.phase === 1) {
      const rb = S.rubble.find((q) => dist(q.x, q.y, x, y) < 28);
      if (rb) return { kind: 'rubble', ref: rb };
      const b = S.boulders.find((q) => !q.placed && dist(q.x, q.y - 8, x, y) < 30);
      if (b) return { kind: 'boulder', ref: b };
      for (const ch of S.channels) if (!ch.done && ch.pts.some((p) => dist(p[0], p[1], x, y) < 18)) return { kind: 'dig', ref: ch };
    }
    let o = null, od = 26;
    for (const q of S.orcs) { const d = dist(q.x, q.y - 9, x, y); if (d < od) { od = d; o = q; } }
    if (o) return { kind: 'orc', ref: o };
    const b = S.builds.find((q) => !q.broken && Math.abs(q.x - x) < q.r && y < q.y + 12 && y > q.y - 60);
    if (b) return { kind: 'build', ref: b };
    if (Math.abs(x - RING.x) < 46 && y < RING.y + 10 && y > 120) return { kind: 'orthanc' };
    const r = rho(x, y + 20);
    if (r > 0.9 && r < 1.1) { const s = S.segs[segOf(x, y + 20)]; if (!s.broken) return { kind: 'seg', ref: s }; }
    return null;
  }
  function order(x, y) {
    const ents = selected(); if (!ents.length) return;
    const target = pick(x, y);
    const free = S.boulders.filter((q) => !q.placed && !q.carrier && !S.ents.some((e) => e.target?.ref === q));
    for (const [i, e] of ents.entries()) {
      e.target = target; e.after = null; e.dig = null;
      const off = ents.length > 1 ? [(i - (ents.length - 1) / 2) * 40, (i % 2) * 20] : [0, 0];
      const T = target;
      if (!T) { routeTo(e, x + off[0], y + off[1]); continue; }
      if (T.kind === 'seg') { e.path = []; [e.tx, e.ty] = segPos(T.ref, rho(e.x, e.y) > 1 ? 1.12 : 0.86); }
      else if (T.kind === 'build') routeTo(e, T.ref.x + off[0] * 0.6, T.ref.y + 30 + off[1] * 0.3);
      else if (T.kind === 'orc') { const o = T.ref; if (o.onWall >= 0) { e.path = []; [e.tx, e.ty] = segPos(S.segs[o.onWall], rho(e.x, e.y) > 1 ? 1.12 : 0.86); } else routeTo(e, o.x, o.y); }
      else if (T.kind === 'orthanc') routeTo(e, RING.x + off[0], RING.y + 56);
      else if (T.kind === 'rubble') routeTo(e, T.ref.x + off[0] * 0.5, T.ref.y + 14);
      else if (T.kind === 'dig') { e.target = null; e.dig = T.ref; }
      else if (T.kind === 'boulder') {
        if (e.carry) { e.target = null; routeTo(e, DAM.x - 40, DAM.y + 40); continue; }
        // with several Ents, each takes a different stone
        let b = T.ref;
        if (i > 0 || T.ref.carrier) { const f = free.filter((q) => q !== T.ref).sort((p, q) => dist(p.x, p.y, e.x, e.y) - dist(q.x, q.y, e.x, e.y)); b = f[0] || null; if (b) free.splice(free.indexOf(b), 1); }
        if (!b) { e.target = null; continue; }
        e.target = { kind: 'boulder', ref: b }; routeTo(e, b.x, b.y + 12);
      }
    }
    sound.play('low', 0.6);
    S.mark = { x, y, t: 0.5 };
  }

  function useAbility(id) {
    const e = ent(id); if (!S || !e || e.down || e.cd > 0 || S.phase > 1 || S.phase < 0 || S.over) return;
    e.cd = e.cdMax; e.active = id === 'quickbeam' ? 7 : id === 'oak' ? 6 : 1.5;
    if (!S.events[`ab-${id}`]) { S.events[`ab-${id}`] = true; if (id === 'treebeard' || id === 'quickbeam') after(3, () => loreNote(id)); }
    if (id === 'treebeard') { for (const o of alive()) { o.fury = Math.min(100, o.fury + 30); o.hp = Math.min(o.hpMax, o.hp + 22); } sound.play('hoom', 1); ui.toast('Hoom! Hom! Treebeard’s call rolls round the ring, and the Ents’ anger kindles.', 2800, 'gold'); }
    if (id === 'quickbeam') { sound.play('hoom', 0.6); ui.toast('Quickbeam, hasty for an Ent, strides ahead.', 2000, 'gold'); }
    if (id === 'beechbone') {
      sound.play('smash', 1); S.shake = 8;
      let n = 0; for (const o of S.orcs) if (!o.dead && o.onWall < 0 && dist(o.x, o.y, e.x, e.y) < 120) { killOrc(o, e); n++; }
      fx.burst(20, { x: e.x, y: e.y, rgb: '120,100,70', kind: 'smoke', size: 10, grow: 30, speed: 90, life: 1, flat: 0.4 });
      ui.toast(n ? `Beechbone stamps: ${n} Orc${n > 1 ? 's' : ''} crushed.` : 'Beechbone stamps, and the ground shakes.', 1800, 'gold');
    }
    if (id === 'oak') { sound.play('crack', 1); ui.toast('The oak-Ent sets its roots and heaves: it tears stone three times as fast.', 2200, 'gold'); }
  }
  function huorns(x, y) {
    if (!S || S.huorns <= 0 || S.phase !== 0) return;
    S.huorns = 0; S.shadow = { x, y, t: 0 }; S.huornAim = false;
    ui.toast('A darkness moves among the Orcs: the Huorns have come.', 2800, 'gold'); sound.play('whoosh', 1);
    loreNote('huorns');
    ui.prompt('huorns', null);
  }

  // ---------------------------------------------------------------- the stages
  function beginPhase(i) {
    S.phase = i; S.pt = 0; S.mark = null;
    const tb = document.getElementById('toasts'); if (tb) tb.innerHTML = '';     // no stale news from the last stage
    buildHud();
    if (i === 0) {
      sound.bed('fire', 0.4); sound.bed('wind', 0.35);
      S.saruman = { x: 780, y: 700, t: 0 };
      after(1.5, () => ui.toast('A tall figure in white runs for the tower: Saruman, flying from the Ents.', 3200));
      for (let n = 0; n < Math.round(14 * D.foe); n++) spawnOrc(true);
    }
    if (i === 1) {
      // in the book the gates were torn down; whatever the player left, the gate is open now
      const g = S.segs[GATE_SEG]; if (!g.broken) { g.broken = true; g.hp = 0; }
      for (const o of S.orcs) o.dead = true;
      S.orcs = []; S.shots = [];
      for (const b of S.builds) if (!b.broken && b.kind === 'barracks') b.broken = true;
      for (const b of S.builds) if (!b.broken && b.kind === 'forge' && !S.fires.some((f) => f.x === b.x && f.y === b.y)) S.fires.push({ x: b.x, y: b.y, kind: 'forge', out: false });
      S.water = makeWater();
      for (const s of S.segs) if (s.broken) openSeg(s);
      S.boulders = STONES.map(([x, y], k) => ({ id: k, x, y, carrier: null, placed: false }));
      S.channels = []; S.rubble = []; S.dam = 0; S.released = false; S.releaseT = 0; S.sabT = 24;
      for (const e of alive()) { e.target = null; e.after = null; e.tx = null; e.path = []; e.burn = 0; e.peril = false; if (rho(e.x, e.y) < 1.1 || e.y < 190) { const [x, y] = [[880, 205], [950, 212], [1020, 222], [810, 200]][S.ents.indexOf(e)]; e.x = x; e.y = y; } }
      S.stats.firesTotal = S.fires.length;
      sound.bed('water', 0.5); sound.bed('fire', 0.5);
      after(2, () => ui.toast('Tap a boulder: the selected Ent will carry it to the dam.', 3200));
    }
    if (i === 2) startVoice();
    const notes = [[[9, 'saruman'], [40, 'orthanc'], [80, 'ents'], [190, 'uruk-hai'], [250, 'nan-curunir']], [[6, 'nan-curunir'], [150, 'merry-pippin']], [[3, 'voice']]][i];
    for (const [t, entry] of notes) after(t, () => loreNote(entry));
  }
  function endPhase(res = 'next') { if (S && S.resolve) { const r = S.resolve; S.resolve = null; r(res); } }

  function spawnOrc(garrison) {
    let x, y, onWall = -1;
    const barracks = S.builds.filter((b) => b.kind === 'barracks' && !b.broken);
    if (garrison && R() < 0.4) {
      const walls = S.segs.filter((q) => !q.broken && !q.gate); if (!walls.length) return;
      const s = walls[Math.floor(R() * walls.length)];
      [x, y] = segPos(s, 0.985 + R.range(-0.01, 0.01)); y -= 42; onWall = s.k;
    } else if (barracks.length) { const b = barracks[Math.floor(R() * barracks.length)]; x = b.x + R.range(-20, 20); y = b.y + 18; }
    else return;
    S.orcs.push({ id: uid++, x, y, kind: R() < 0.3 ? 'torch' : 'bow', cd: R.range(1, 3), ph: R() * 6, onWall, moving: false, dead: false });
  }
  function fromPits() {
    const pits = PITS.slice().sort(() => R() - 0.5).slice(0, 2);
    const n = Math.round(R.range(4, 6) * D.foe);
    for (let k = 0; k < n && S.orcs.length < 40; k++) { const [px, py] = pits[k % 2]; S.orcs.push({ id: uid++, x: px + R.range(-14, 14), y: py + R.range(-6, 8), kind: R() < 0.35 ? 'torch' : 'bow', cd: R.range(1.5, 3), ph: R() * 6, onWall: -1, moving: false, dead: false }); }
    for (const [px, py] of pits) fx.burst(12, { x: px, y: py - 6, rgb: '255,140,60', kind: 'glow', size: 8, speed: 80, life: 0.6, add: true });
    ui.toast('Orcs come boiling up out of the shafts under Isengard!', 2400, 'red'); sound.play('shout', 0.4);
  }
  function killOrc(o, by) { if (o.dead) return; o.dead = true; S.stats.orcs++; if (by) by.count++; fx.burst(5, { x: o.x, y: o.y - 8, rgb: '60,50,40', kind: 'smoke', size: 4, grow: 10, speed: 40, life: 0.6 }); }

  function hurtEnt(e, dmg, fire) {
    if (e.down || S.over) return;
    e.hp -= dmg; e.fury = Math.min(100, e.fury + dmg * 0.6);
    if (fire && e.burn <= 0 && R() < fire) setBurning(e, 7);
    if (e.id === 'treebeard' && e.hp < e.hpMax * 0.3 && !S.events.tbLow) { S.events.tbLow = true; ui.toast('Treebeard is sorely hurt! If he falls, the Ents will give up the fight. Get him to the river.', 3600, 'red'); }
    if (e.hp > e.hpMax * 0.6 && e.id === 'treebeard') S.events.tbLow = false;
    if (e.hp <= 0) {
      e.hp = 0; e.down = true; e.burn = 0; e.target = null; e.dig = null;
      if (e.carry) { e.carry.carrier = null; e.carry.y += e.h * 0.95; e.carry = null; }
      sound.play('crash', 0.8);
      if (e.id === 'beechbone') { S.stats.beechbone = 'burned'; ui.toast('Beechbone is caught in Saruman’s fire and burns like a torch. So it was in the book.', 4200, 'red'); }
      else ui.toast(`${e.name} falls, burned and broken.`, 3200, 'red');
      for (const o of alive()) o.fury = Math.min(100, o.fury + 40);
    }
  }
  function setBurning(e, sec) {
    if (e.down) return;
    if (e.burn <= 0) { S.stats.burns++; ui.toast(`${e.name} is burning! Get to the water!`, 2200, 'red'); sound.play('whoosh', 0.5); }
    e.burn = Math.max(e.burn, sec);
  }

  function smash(e, dt) {
    const T = e.target; if (!T) return;
    const mult = (1 + e.fury / 200) * (e.active > 0 && e.id === 'oak' ? 3 : 1) * (e.active > 0 && e.id === 'quickbeam' ? 1.5 : 1);
    e.swing += dt * 1.5;
    if (T.kind === 'build') {
      const b = T.ref; if (b.broken) { e.target = null; return; }
      b.hp -= e.dps * mult * dt;
      if (R() < dt * 3) { fx.burst(3, { x: b.x + R.range(-20, 20), y: b.y - R.range(10, 40), rgb: '90,80,70', kind: 'chunk', size: 4, speed: 100, life: 0.7, g: 300 }); sound.play('crack', 0.35); }
      if (b.hp <= 0) {
        b.broken = true; e.target = null; S.shake = 8; sound.play('smash', 1);
        fx.burst(30, { x: b.x, y: b.y - 20, rgb: '255,160,60', kind: 'glow', size: 16, speed: 160, life: 0.8, add: true });
        fx.burst(26, { x: b.x, y: b.y - 20, rgb: '70,64,60', kind: 'chunk', size: 6, speed: 200, life: 1.2, g: 400 });
        if (b.kind === 'forge') {
          S.stats.forges++; S.fires.push({ x: b.x, y: b.y, kind: 'forge', out: false });
          for (const o of alive()) if (dist(o.x, o.y, b.x, b.y) < 70 && R() < 0.2) setBurning(o, 4);
          ui.toast(`A forge bursts apart in fire. (${S.stats.forges} of 6)`, 2000, 'gold');
        } else {
          S.stats.barracks++; for (const o of S.orcs) if (!o.dead && dist(o.x, o.y, b.x, b.y) < 70) killOrc(o, e);
          ui.toast(`The Orcs’ barracks are torn down. (${S.stats.barracks} of 4)`, 2000, 'gold');
        }
      }
    } else if (T.kind === 'seg') {
      const s = T.ref; if (s.broken) { e.target = e.after; e.after = null; return; }
      s.hp -= e.dps * mult * dt;
      if (R() < dt * 3) { const [sx, sy] = segPos(s); fx.burst(3, { x: sx, y: sy - 24, rgb: '70,68,74', kind: 'chunk', size: 5, speed: 110, life: 0.8, g: 300 }); sound.play('crack', 0.45); }
      if (s.hp <= 0) breakSeg(s, e);
    } else if (T.kind === 'orthanc') {
      if (!S.events.orthanc) { S.events.orthanc = true; ui.toast('Orthanc does not crack. Its black stone shrugs off even an Ent’s fury, and they bruise their hands upon it.', 3800, 'red'); }
      if (R() < dt) hurtEnt(e, 3, 0);
    } else if (T.kind === 'rubble') {
      const rb = T.ref; if (rb.cleared) { e.target = null; return; }
      rb.hp -= e.dps * mult * dt;
      if (R() < dt * 4) fx.add({ x: rb.x + R.range(-10, 10), y: rb.y - 6, rgb: '110,90,60', kind: 'chunk', size: 4, vy: -90, vx: R.range(-60, 60), g: 300, life: 0.6 });
      if (rb.hp <= 0) clearRubble(rb, e);
    }
  }
  function breakSeg(s, e) {
    s.broken = true; s.hp = 0; S.shake = 10; sound.play('crash', 1);
    const [sx, sy] = segPos(s);
    fx.burst(40, { x: sx, y: sy - 20, rgb: '70,68,74', kind: 'chunk', size: 7, speed: 220, life: 1.4, g: 420 });
    fx.burst(20, { x: sx, y: sy - 10, rgb: '90,86,82', kind: 'smoke', size: 14, grow: 30, speed: 50, life: 2 });
    for (const o of S.orcs) if (!o.dead && o.onWall === s.k) killOrc(o, e);
    if (s.gate) { S.stats.gate = true; ui.toast('The gates of Isengard are torn down!', 2600, 'gold'); sound.play('shout', 0.7); }
    else { S.stats.walls++; if (S.stats.walls === 1) ui.toast('The wall cracks like a crust in their hands.', 2400, 'gold'); }
    if (e) { e.target = e.after; e.after = null; }
    if (S.water) openSeg(s);
  }
  function openSeg(s) {
    const Wt = S.water; if (!Wt) return;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, r = rho(x, y);
      if (r >= 0.92 && r <= 1.06 && segOf(x, y) === s.k) { const k = j * GW + i; Wt.base[k] = 11; Wt.H[k] = 11; }
    }
  }

  function updateEnts(dt) {
    const live = alive();
    for (const e of S.ents) {
      e.cd = Math.max(0, e.cd - dt); e.active = Math.max(0, e.active - dt);
      e.fury = Math.max(0, e.fury - dt * 1.5); e.swing = Math.max(0, e.swing - dt * 0.5);
      if (e.down) continue;
      // fire, and water to put it out
      if (e.burn > 0) {
        e.burn -= dt; hurtEnt(e, 4.5 * dt, 0);
        if (e.burn <= 0 && e.peril) e.peril = false;
        if (R() < dt * 16) fx.add({ x: e.x + R.range(-e.r, e.r), y: e.y - e.h * R.range(0.5, 1), rgb: '255,150,50', kind: 'glow', size: 14, vy: -70, life: 0.6, add: true });
        if (!e.target && e.tx === null && !e.dig) quench(e);           // Ents fear fire: an idle one makes for the water
        if (e.down) continue;
      }
      const wet = S.water ? depthAt(e.x, e.y) > 1.2 : riverDist(e.x, e.y) < 30;
      if (wet) {
        if (e.burn > 0) {
          e.burn = 0; ui.toast(`${e.name} quenches the fire in the water.`, 1800, 'gold'); sound.play('hiss', 0.8);
          fx.burst(14, { x: e.x, y: e.y - e.h * 0.7, rgb: '210,210,220', kind: 'smoke', size: 10, grow: 20, speed: 40, life: 1.4, vy: -40 });
          if (e.peril) { e.peril = false; S.stats.beechbone = 'saved'; ui.toast('Beechbone is saved! In the book he was not.', 3000, 'gold'); }
        }
        e.hp = Math.min(e.hpMax, e.hp + dt * 8);
      } else if (e.burn <= 0) e.hp = Math.min(e.hpMax, e.hp + dt * 1.5);
      // a target that moves, or is gone
      const T = e.target;
      if (T?.kind === 'orc') { if (T.ref.dead) { e.target = null; if (!e.path.length) e.tx = null; } else if (T.ref.onWall < 0 && !e.path.length) { e.tx = T.ref.x; e.ty = T.ref.y; } }
      if (T?.kind === 'seg' && T.ref.broken) { e.target = e.after; e.after = null; }
      // walk
      e.moving = false;
      if (e.tx !== null) {
        const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
        const sp = e.speed * (e.active > 0 && e.id === 'quickbeam' ? 2 : 1) * (e.burn > 0 ? 1.5 : 1) * (1 + e.fury / 300) * (e.carry ? 0.85 : 1) * dt;
        if (d > 5) {
          let mx = (dx / d) * Math.min(sp, d), my = (dy / d) * Math.min(sp, d);
          // slide round Orthanc
          if (Math.hypot((e.x + mx - RING.x) / 64, (e.y + my - RING.y) / 32) < 1) {
            const nx = (e.x - RING.x) / (64 * 64), ny = (e.y - RING.y) / (32 * 32), nl = Math.hypot(nx, ny) || 1;
            let tx2 = -ny / nl, ty2 = nx / nl; if (tx2 * dx + ty2 * dy < 0) { tx2 = -tx2; ty2 = -ty2; }
            mx = tx2 * sp; my = ty2 * sp;
          }
          const nx = e.x + mx, ny = e.y + my;
          // the ring-wall stops them, unless it is broken there; then they set about breaking it
          const r0 = rho(e.x, e.y), r1 = rho(nx, ny), k = segOf(nx, ny);
          const into = (r1 > 0.91 && r1 < 1.06) && (r0 <= 0.91 || r0 >= 1.06 || segOf(e.x, e.y) !== k);
          if (into && !isOpen(k)) {
            if (!e.target || e.target.kind !== 'seg') { e.after = e.target; e.target = { kind: 'seg', ref: S.segs[k] }; }
            else if (e.target.ref !== S.segs[k]) e.target = { kind: 'seg', ref: S.segs[k] };
          } else {
            e.x = nx; e.y = ny; e.moving = true;
            if (e.carry) { e.carry.x = e.x; e.carry.y = e.y - e.h * 0.95; }
          }
        } else if (e.path.length) [e.tx, e.ty] = e.path.shift();
        else e.tx = null;
      }
      // an Ent that has not moved for a while gives up and lets its orders be renewed
      if (e.tx !== null && !e.moving && !e.target) { e.stuck = (e.stuck || 0) + dt; if (e.stuck > 4) { e.tx = null; e.path = []; e.stuck = 0; } } else e.stuck = 0;
      // reach the target
      const T2 = e.target;
      if (T2) {
        if (T2.kind === 'build') { if (dist(e.x, e.y, T2.ref.x, T2.ref.y + 20) < T2.ref.r + e.r + 14) smash(e, dt); }
        else if (T2.kind === 'orthanc') { if (dist(e.x, e.y, RING.x, RING.y + 50) < 80) smash(e, dt); }
        else if (T2.kind === 'seg') { const [sx, sy] = segPos(T2.ref); if (dist(e.x, e.y, sx, sy) < 66) smash(e, dt); else if (e.tx === null) { e.path = []; [e.tx, e.ty] = segPos(T2.ref, rho(e.x, e.y) > 1 ? 1.12 : 0.86); } }
        else if (T2.kind === 'rubble') { if (dist(e.x, e.y, T2.ref.x, T2.ref.y) < 50) smash(e, dt); else if (e.tx === null) routeTo(e, T2.ref.x, T2.ref.y + 14); }
        else if (T2.kind === 'boulder') {
          const b = T2.ref;
          if (b.placed || (b.carrier && b.carrier !== e)) e.target = null;
          else if (dist(e.x, e.y, b.x, b.y + 12) < 32) { b.carrier = e; e.carry = b; e.target = null; routeTo(e, DAM.x - 46 + R.range(-16, 16), DAM.y + 34); ui.toast(`${e.name} heaves up a great stone and carries it to the dam.`, 1600); sound.play('low', 0.8); }
          else if (e.tx === null) routeTo(e, b.x, b.y + 12);
        }
      }
      if (e.carry && !e.target && dist(e.x, e.y, DAM.x, DAM.y) < 92) dropStone(e);          // within reach of the dam: no need to queue for one spot
      else if (e.carry && e.tx === null && !e.target) routeTo(e, DAM.x - 46, DAM.y + 34);
      // an idle Ent breaks whatever is next to it
      if (!e.target && e.tx === null && !e.carry && !e.dig && S.phase === 0) {
        const near = S.builds.find((b) => !b.broken && dist(e.x, e.y, b.x, b.y + 20) < 95);
        if (near) e.target = { kind: 'build', ref: near };
      }
      // crush Orcs underfoot, and pluck them off the walls
      for (const o of S.orcs) {
        if (o.dead) continue;
        if (o.onWall < 0) { if (dist(o.x, o.y, e.x, e.y) < e.r + 10) { killOrc(o, e); e.fury = Math.min(100, e.fury + 2); if (R() < 0.3) sound.play('thud', 0.4); } }
        else if (R() < dt * 1.3) { const [sx, sy] = segPos(S.segs[o.onWall]); if (dist(e.x, e.y, sx, sy) < 80 && Math.abs(o.x - e.x) < 60) { killOrc(o, e); sound.play('thud', 0.4); } }
      }
      if (e.dig) digStep(e, dt);
    }
    // Ents do not stand inside one another
    for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
      const p = live[a], q = live[b], d = dist(p.x, p.y, q.x, q.y), m = (p.r + q.r) * 0.85;
      if (d < m && d > 0.01) { const push = (m - d) / 2, ux = (q.x - p.x) / d, uy = (q.y - p.y) / d; p.x -= ux * push; p.y -= uy * push; q.x += ux * push; q.y += uy * push; }
    }
  }
  function dropStone(e) {
    const b = e.carry; if (!b) return;
    const idx = S.boulders.filter((q) => q.placed).length;
    const p = (idx - (S.boulders.length - 1) / 2) * 11;
    b.placed = true; b.carrier = null; e.carry = null;
    b.x = DAM.x + DAM.uy * p + R.range(-3, 3); b.y = DAM.y - DAM.ux * p + R.range(-3, 3);
    S.dam = (idx + 1) / S.boulders.length;
    sound.play('smash', 0.8); S.shake = 6;
    fx.burst(18, { x: b.x, y: b.y, rgb: '190,200,210', kind: 'dot', size: 3, speed: 120, life: 0.6, g: 200 });
    if (S.dam >= 1) { ui.toast('The dam is built, and the Isen backs up into the hollow. Now drag a channel from the lake to a gap in the wall.', 4600, 'gold'); sound.play('hoom', 0.8); if (!S.events.damNote) { S.events.damNote = true; loreNote('real-trees'); } }
    else ui.toast(`The dam rises: ${idx + 1} of ${S.boulders.length} stones.`, 1500);
  }

  function updateOrcs(dt) {
    const ents = alive();
    for (const o of S.orcs) {
      if (o.dead) continue;
      o.moving = false;
      if (o.kind === 'sab') { updateSab(o, dt); continue; }
      if (o.kind === 'flee') { updateFlee(o, dt); continue; }
      o.cd -= dt;
      let near = null, nd = 1e9;
      for (const e of ents) { const d = dist(o.x, o.y, e.x, e.y); if (d < nd) { nd = d; near = e; } }
      if (!near) continue;
      if (o.onWall < 0) {
        // keep a bowshot away, and run from an Ent that comes too close
        const want = o.kind === 'torch' ? 80 : 150;
        if (nd < want * 0.75 || nd > want * 1.7) {
          const dir = nd < want * 0.75 ? -1 : 1, ux = (near.x - o.x) / nd, uy = (near.y - o.y) / nd;
          const nx = o.x + ux * dir * 40 * dt, ny = o.y + uy * dir * 40 * dt;
          if (rho(nx, ny) < 0.88 && Math.hypot((nx - RING.x) / 64, (ny - RING.y) / 32) > 1) { o.x = nx; o.y = ny; o.moving = true; }
          else if (dir < 0) { const s = o.id % 2 ? 1 : -1, nx2 = o.x - uy * s * 40 * dt, ny2 = o.y + ux * s * 40 * dt; if (rho(nx2, ny2) < 0.88 && Math.hypot((nx2 - RING.x) / 64, (ny2 - RING.y) / 32) > 1) { o.x = nx2; o.y = ny2; o.moving = true; } }
        }
      }
      if (o.cd <= 0 && nd < (o.kind === 'torch' ? 140 : 270)) {
        o.cd = R.range(2, 3.5) / D.foe;
        const target = near, torch = o.kind === 'torch';
        S.shots.push({ x0: o.x, y0: o.y - 14, x1: target.x + R.range(-10, 10), y1: target.y - target.h * 0.6, t: 0, dur: torch ? 0.7 : 0.45, kind: o.kind, onLand: () => { if (!target.down) hurtEnt(target, torch ? 1.5 : 0.5, torch ? 0.025 * D.fire : 0); } });
        if (R() < 0.15) sound.play('bow', 0.4);
      }
    }
    S.orcs = S.orcs.filter((o) => !o.dead);
    if (S.phase === 0) for (const b of S.builds) {
      if (b.kind !== 'barracks' || b.broken) continue;
      b.spawn -= dt * D.foe;
      if (b.spawn <= 0) { b.spawn = R.range(6, 9); if (S.orcs.length < 36) spawnOrc(false); }
    }
  }
  const ventLit = (v) => !S.fires.some((f) => f.kind === 'vent' && f.x === v.x && f.y === v.y && f.out);
  function updateVents(dt) {
    if (S.phase > 1) return;
    S.ventT -= dt * D.fire * (S.phase === 1 ? 0.6 : 1);
    if (S.ventT <= 0) {
      S.ventT = lerp(9, 5, Math.min(1, S.pt / 240));
      const inside = alive().filter((e) => rho(e.x, e.y) < 0.95);
      const idle = S.vents.filter((v) => v.state === 'idle' && ventLit(v));
      let v = null;
      if (inside.length && idle.length) { const e = inside[Math.floor(R() * inside.length)]; v = idle.slice().sort((a, b) => dist(a.x, a.y, e.x, e.y) - dist(b.x, b.y, e.x, e.y))[0]; }
      else if (idle.length) v = idle[Math.floor(R() * idle.length)];
      if (v) { v.state = 'warn'; v.t = 2.2; }
    }
    for (const v of S.vents) {
      if (v.state === 'warn') { v.t -= dt; if (v.t <= 0) { if (!ventLit(v)) { v.state = 'idle'; continue; } v.state = 'jet'; v.t = 2.4; sound.play('whoosh', 0.8); sound.play('boom', 0.3); S.shake = Math.max(S.shake, 4); } }
      else if (v.state === 'jet') {
        v.t -= dt;
        for (const e of alive()) if (dist(e.x, e.y, v.x, v.y) < 50) hurtEnt(e, 16 * D.fire * dt, dt * 0.7 * D.fire);
        for (const o of S.orcs) if (o.onWall < 0 && dist(o.x, o.y, v.x, v.y) < 42) killOrc(o, null);
        if (R() < dt * 30) fx.add({ x: v.x + R.range(-10, 10), y: v.y - R.range(0, 30), rgb: '255,140,40', kind: 'glow', size: 18, vy: -200, vx: R.range(-20, 20), life: 0.6, add: true });
        if (v.t <= 0) v.state = 'idle';
      }
    }
  }
  function blast() {
    let n = 0;
    for (const v of S.vents) if (v.state === 'idle' && ventLit(v)) { v.state = 'warn'; v.t = 2.8; n++; }
    if (n) { ui.toast('The ground shudders: Saruman’s fire is rising in every shaft at once! Get the Ents clear of the vents!', 3400, 'red'); sound.play('boom', 0.8); S.shake = 6; }
  }

  // ---------------------------------------------------------------- the flood
  function carve(x, y) {
    const Wt = S.water; if (!Wt) return;
    const i0 = Math.floor(x / CELL), j0 = Math.floor(y / CELL);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= GW || j >= GH) continue;
      const k = j * GW + i, cx = (i + 0.5) * CELL, cy = (j + 0.5) * CELL, r = rho(cx, cy);
      if (r >= 0.92 && r <= 1.06 && !isOpen(segOf(cx, cy))) continue;      // no digging through standing wall
      if (Math.hypot((cx - RING.x) / 50, (cy - RING.y) / 22) < 1) continue;
      if (Wt.base[k] > 10 && !Wt.dam.includes(k)) { Wt.base[k] = 10; Wt.H[k] = 10; }
      if (!Wt.isFast[k] && Wt.base[k] <= 12) { Wt.isFast[k] = 1; Wt.fast.push(k); }
    }
  }
  function digStep(e, dt) {
    const ch = e.dig;
    if (!ch || ch.done) { e.dig = null; return; }
    const at = Math.min(ch.pts.length - 1, Math.floor(ch.progress));
    const p = ch.pts[at];
    const reach = dist(e.x, e.y, p[0], p[1] + 8);
    if (reach > 64 || (reach > 30 && e.tx !== null)) { if (e.tx === null || dist(e.tx, e.ty, p[0], p[1] + 8) > 30) routeTo(e, p[0], p[1] + 8); if (reach > 64 || e.moving) return; }
    e.tx = null; e.path = [];
    ch.progress += dt * 0.15 * (1 + e.fury / 200) * (e.id === 'quickbeam' && e.active > 0 ? 2 : 1) * (e.id === 'oak' && e.active > 0 ? 2 : 1);
    e.swing += dt;
    const k = Math.min(ch.pts.length, Math.floor(ch.progress));
    for (let i = ch.dug; i < k; i++) if (i >= ch.lip + 3 || S.released) carve(ch.pts[i][0], ch.pts[i][1]);
    ch.dug = Math.max(ch.dug, k);
    if (R() < dt * 4) fx.add({ x: p[0] + R.range(-10, 10), y: p[1], rgb: '100,86,62', kind: 'chunk', size: 4, vy: -90, vx: R.range(-50, 50), g: 280, life: 0.6 });
    if (R() < dt * 1.2) sound.play('thud', 0.25);
    if (ch.progress >= ch.pts.length) {
      ch.done = true; ch.dug = ch.pts.length;
      for (const o of S.ents) if (o.dig === ch) { o.dig = null; o.tx = null; o.path = []; }
      ui.toast(S.released ? 'The channel is dug, and the water pours along it.' : 'A channel is dug. When you are ready, let the river go!', 3000, 'gold'); sound.play('hoom', 0.6);
    }
  }
  const lakeCell = (x, y) => { const k = cellOf(x, y); return S.water.base[k] < 40 && rho(x, y) > 1.1 && ((x - DAM.x) * DAM.ux + (y - DAM.y) * DAM.uy) < -18; };
  function startChannel(x, y) {
    if (!S || S.phase !== 1 || S.released || !S.water) return false;
    // snap to the lake (or the river above the dam) if the drag began just beside it
    let best = null, bd = 90;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const px = (i + 0.5) * CELL, py = (j + 0.5) * CELL; if (Math.abs(px - x) > 90 || Math.abs(py - y) > 90) continue;
      if (!lakeCell(px, py)) continue; const d = dist(px, py, x, y); if (d < bd) { bd = d; best = [px, py]; }
    }
    if (!best) return false;
    S.drawing = { pts: [best] };
    if (dist(best[0], best[1], x, y) > 8) S.drawing.pts.push([x, y]);
    return true;
  }
  function finishChannel() {
    const d = S.drawing; S.drawing = null;
    if (!d || d.pts.length < 3) return false;
    // resample every 12 units
    const pts = [d.pts[0]];
    for (const p of d.pts) { const q = pts[pts.length - 1]; const L2 = dist(q[0], q[1], p[0], p[1]); if (L2 >= 12) { const n = Math.floor(L2 / 12); for (let i = 1; i <= n; i++) pts.push([lerp(q[0], p[0], i / n), lerp(q[1], p[1], i / n)]); } }
    const inside = pts.findIndex((p) => rho(p[0], p[1]) < 0.88);
    if (inside < 0) { ui.toast('A channel must run into the ring through a gap in the wall: the broken gate, or a stretch the Ents tore down.', 3400, 'red'); return false; }
    const trimmed = pts.slice(0, inside + 2);
    if (trimmed.some((p) => { const r = rho(p[0], p[1]); return r > 0.91 && r < 1.06 && !isOpen(segOf(p[0], p[1])); })) { ui.toast('That channel runs into standing wall. Draw it through a gap, or break the wall there first.', 3400, 'red'); return false; }
    const lip = Math.max(0, trimmed.findIndex((p) => !lakeCell(p[0], p[1])));
    if (trimmed.slice(lip).some(crossesRiver)) { ui.toast('That channel would cross the Isen below the dam, and the water would run away down the old bed. Keep it on the near side of the river.', 3800, 'red'); return false; }
    const ch = { id: uid++, pts: trimmed, progress: lip, dug: lip, lip, done: false };
    S.channels.push(ch);
    const diggers = selected().filter((e) => !e.carry);
    for (const e of (diggers.length ? diggers : alive().filter((q) => !q.carry).slice(0, 2))) { e.dig = ch; e.target = null; e.after = null; }
    ui.toast(`The Ents begin to dig, ${(trimmed.length - lip) * 12} yards of it. More Ents dig faster: tap the channel to set another to work.`, 3200);
    return true;
  }
  /** The channel the game suggests: from the lake to the nearest gap. */
  function suggest() {
    let best = null, bl = 1e9;
    for (const g of S.segs.filter((s) => s.broken)) {
      const [ox, oy] = segPos(g, 1.16), [ix, iy] = segPos(g, 0.8);
      for (const dir of [1, -1]) {
        const way0 = detour(LAKE.x, LAKE.y, ox, oy, 1.17, dir);
        const aim = way0[0] || [ox, oy];
        const a = Math.atan2(aim[1] - LAKE.y, aim[0] - LAKE.x), sx = LAKE.x + Math.cos(a) * LAKE.rx * 0.6, sy = LAKE.y + Math.sin(a) * LAKE.ry * 0.6;
        const way = [[sx, sy], ...detour(sx, sy, ox, oy, 1.17, dir), [ox, oy], [ix, iy]];
        const pts = [way[0]];
        for (let w = 1; w < way.length; w++) { const [ax, ay] = way[w - 1], [bx, by] = way[w], n = Math.max(1, Math.round(dist(ax, ay, bx, by) / 10)); for (let i = 1; i <= n; i++) pts.push([lerp(ax, bx, i / n), lerp(ay, by, i / n)]); }
        if (pts.some(crossesRiver)) continue;
        const len = pts.length; if (len < bl) { bl = len; best = pts; }
      }
    }
    return best;
  }
  // a point on the Isen below the dam: a channel there would lose its water down the old bed
  function crossesRiver(p) { return riverDist(p[0], p[1]) < 44 && ((p[0] - DAM.x) * DAM.ux + (p[1] - DAM.y) * DAM.uy) > 10; }
  function release() {
    if (!S || S.released || S.phase !== 1) return;
    if (!S.channels.some((c) => c.done)) { ui.toast('Dig at least one channel to a gap in the wall first.', 2400); return; }
    S.released = true; S.releaseT = 0;
    ui.prompt('release', null);
    for (const ch of S.channels) for (let i = ch.lip; i < Math.min(ch.dug, ch.lip + 3); i++) carve(ch.pts[i][0], ch.pts[i][1]);
    ui.toast('Treebeard breaks the last bank with his hands, and the Isen pours down the channel into Isengard!', 3600, 'gold');
    loreNote('flood'); after(45, () => loreNote('real-floods'));
    sound.play('whoosh', 1); sound.play('hoom', 1); sound.bed('water', 1);
    S.shake = 8;
  }
  function spawnSabs() {
    const chs = S.channels.filter((c) => c.dug - c.lip > 6);
    const placed = S.boulders.filter((q) => q.placed).length;
    let ch = null, i = -1;
    if (chs.length && (placed < 2 || S.released || R() < 0.65)) {
      ch = chs[Math.floor(R() * chs.length)];
      const outside = [];
      for (let k = ch.lip + 3; k < ch.dug; k++) if (rho(ch.pts[k][0], ch.pts[k][1]) > 1.12) outside.push(k);
      if (!outside.length) ch = null; else i = outside[Math.floor(R() * outside.length)];
    }
    if (!ch && (placed < 2 || S.released)) return;
    const n = Math.round(lerp(2, 4, R()) * Math.sqrt(D.foe));
    const side = R(), sx = side < 0.4 ? R.range(80, 300) : side < 0.7 ? R.range(320, 620) : R.range(1480, 1560), sy = side < 0.4 ? R.range(200, 420) : side < 0.7 ? R.range(110, 150) : R.range(110, 260);
    for (let k = 0; k < n; k++) S.orcs.push({ id: uid++, x: sx + R.range(-20, 20), y: sy + R.range(-14, 14), kind: 'sab', ph: R() * 6, onWall: -1, moving: false, dead: false, ch, i, work: 0, path: [], routed: false });
    ui.toast(ch ? 'Orcs are creeping out of the caves with picks and baskets, to choke the channel! Crush them.' : 'Orcs are creeping down to the dam, to pull its stones out! Crush them.', 3200, 'red');
    sound.play('shout', 0.3);
  }
  function updateSab(o, dt) {
    const ch = o.ch, p = ch ? ch.pts[o.i] : [DAM.x - 56, DAM.y + 22];
    if (!p) { o.dead = true; return; }
    if (depthAt(o.x, o.y) > 2.4) { killOrc(o, null); S.stats.sabs++; return; }      // swept away
    const d = dist(o.x, o.y, p[0], p[1]);
    if (d > 16) {
      if (!o.routed) { o.routed = true; o.path = [...detour(o.x, o.y, p[0], p[1], 1.2), [p[0] + R.range(-8, 8), p[1] + R.range(-6, 6)]]; }
      const [wx, wy] = o.path[0] || p, wd = dist(o.x, o.y, wx, wy);
      if (wd < 6 && o.path.length > 1) o.path.shift();
      const sp = 36 * D.foe * dt; o.x += ((wx - o.x) / (wd || 1)) * Math.min(sp, wd); o.y += ((wy - o.y) / (wd || 1)) * Math.min(sp, wd); o.moving = true;
      return;
    }
    o.work += dt;
    if (R() < dt * 3) fx.add({ x: p[0] + R.range(-8, 8), y: p[1] - 4, rgb: '110,90,60', kind: 'chunk', size: 3, vy: -60, vx: R.range(-30, 30), g: 260, life: 0.5 });
    if (!ch) {
      // at the dam: prise out the last stone laid, then the next
      if (o.work > 5) {
        o.work = 0;
        const placed = S.boulders.filter((q) => q.placed);
        const b = placed[placed.length - 1];
        if (!b) return;
        b.placed = false; b.x = DAM.x - 110 + R.range(-30, 30); b.y = DAM.y + 70 + R.range(-20, 20);
        S.dam = (placed.length - 1) / S.boulders.length; S.stats.pulled = (S.stats.pulled || 0) + 1;
        ui.toast('The Orcs have dragged a stone out of the dam! Crush them, and carry it back.', 3000, 'red'); sound.play('crash', 0.5);
      }
      return;
    }
    if (o.work > 4 && !S.rubble.some((r) => !r.cleared && r.ch === ch && Math.abs(r.i - o.i) < 3)) {
      const rb = { id: uid++, ch, i: o.i, x: p[0], y: p[1], hp: 70, hpMax: 70, cleared: false, cells: [] };
      const Wt = S.water, i0 = Math.floor(p[0] / CELL), j0 = Math.floor(p[1] / CELL);
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= GW || j >= GH) continue; const k = j * GW + i; if (Wt.base[k] > 30) continue; rb.cells.push([k, Wt.base[k]]); Wt.base[k] = 70; Wt.H[k] = 70; }
      S.rubble.push(rb); S.stats.rubble++;
      ui.toast('The Orcs have choked a channel with rubble! Tap it to send an Ent to clear it.', 3200, 'red'); sound.play('crash', 0.6);
      for (const q of S.orcs) if (q.kind === 'sab' && q.ch === ch && Math.abs(q.i - o.i) < 3) q.dead = true;
    }
  }
  // Orcs driven up out of a flooding shaft run for the nearest gap in the wall
  function flee(f) {
    const n = Math.round(R.range(2, 4) * D.foe);
    for (let k = 0; k < n; k++) {
      const a = R() * TAU, x = f.x + Math.cos(a) * 28, y = f.y + Math.sin(a) * 16;
      const gaps = S.segs.filter((q) => q.broken).sort((p, q) => dist(...segPos(p), x, y) - dist(...segPos(q), x, y));
      if (!gaps[0]) return;
      const [gx, gy] = segPos(gaps[0], 1.2);
      S.orcs.push({ id: uid++, x, y, kind: 'flee', ph: R() * 6, onWall: -1, moving: true, dead: false, gx, gy, mid: segPos(gaps[0], 0.85) });
    }
    if (!S.events.fleeToast) { S.events.fleeToast = true; ui.toast('Orcs are fleeing the flooded shafts! Catch them before they reach the gaps.', 3200, 'red'); }
  }
  function updateFlee(o, dt) {
    if (depthAt(o.x, o.y) > 3.2) { killOrc(o, null); S.stats.drowned = (S.stats.drowned || 0) + 1; return; }
    const [wx, wy] = o.mid && dist(o.x, o.y, o.mid[0], o.mid[1]) > 10 ? o.mid : [o.gx, o.gy];
    if (!(o.mid && dist(o.x, o.y, o.mid[0], o.mid[1]) > 10)) o.mid = null;
    const d = dist(o.x, o.y, wx, wy), sp = 44 * dt;
    if (d < 8 && !o.mid) { o.dead = true; S.stats.escaped = (S.stats.escaped || 0) + 1; return; }
    o.x += ((wx - o.x) / (d || 1)) * Math.min(sp, d); o.y += ((wy - o.y) / (d || 1)) * Math.min(sp, d); o.moving = true;
  }
  function clearRubble(rb, e) {
    rb.cleared = true; const Wt = S.water;
    for (const [k, b] of rb.cells) { Wt.base[k] = b; Wt.H[k] = b; }
    S.rubble = S.rubble.filter((q) => !q.cleared);
    if (e) e.target = null;
    ui.toast('The channel is clear again.', 1600, 'gold'); sound.play('smash', 0.6);
  }
  function updateWater(dt) {
    const Wt = S.water; if (!Wt) return;
    const { H, W, base } = Wt;
    const damH = 28 * S.dam;
    for (const k of Wt.dam) H[k] = base[k] + damH;
    // the Isen comes in from the north and runs out to the south
    const src = (110 * (S.released ? 1.3 : 1) * dt) / 10;
    for (let di = -2; di <= 2; di++) { W[SRC_I + di] += src; W[GW + SRC_I + di] += src; }
    const drain = Math.min(1, dt * 12);
    for (let j = GH - 2; j < GH; j++) for (let i = 0; i < GW; i++) W[j * GW + i] *= 1 - drain;
    const K = 0.22, passes = clamp(Math.round(dt * 180), 1, 9);
    for (let pass = 0; pass < passes; pass++) {
      const flip = pass % 2;
      for (let jj = 0; jj < GH; jj++) {
        const j = flip ? GH - 1 - jj : jj;
        for (let ii = 0; ii < GW; ii++) {
          const i = flip ? GW - 1 - ii : ii, k = j * GW + i;
          if (i + 1 < GW) { const n = k + 1, d = H[k] + W[k] - H[n] - W[n]; let f = d * K; if (f > 0) f = Math.min(f, W[k] * 0.25); else f = Math.max(f, -W[n] * 0.25); W[k] -= f; W[n] += f; }
          if (j + 1 < GH) { const n = k + GW, d = H[k] + W[k] - H[n] - W[n]; let f = d * K; if (f > 0) f = Math.min(f, W[k] * 0.25); else f = Math.max(f, -W[n] * 0.25); W[k] -= f; W[n] += f; }
        }
      }
    }
    // water in a dug channel runs, rather than seeps: extra passes along the channel cells
    for (let pass = 0; pass < passes * 3; pass++) {
      for (const k of Wt.fast) for (const n of [k + 1, k - 1, k + GW, k - GW]) {
        const d = H[k] + W[k] - H[n] - W[n]; let f = d * K;
        if (f > 0) f = Math.min(f, W[k] * 0.25); else f = Math.max(f, -W[n] * 0.25);
        W[k] -= f; W[n] += f;
      }
    }
    S.flowT -= dt;
    if (S.flowT <= 0) {
      S.flowT = 0.25;
      for (const f of S.fires) {
        if (f.out) continue;
        if (depthAt(f.x, f.y) > 1.4) {
          f.out = true; S.stats.firesOut++;
          fx.burst(24, { x: f.x, y: f.y - 6, rgb: '215,220,228', kind: 'smoke', size: 14, grow: 36, speed: 50, life: 2.4, vy: -60 });
          sound.play('hiss', 0.7);
          const v = S.vents.find((q) => q.x === f.x && q.y === f.y); if (v) v.state = 'idle';
          if (f.kind === 'pit') flee(f);
        }
      }
      for (const f of S.fires) if (!f.out && depthAt(f.x, f.y) > 0.3 && R() < 0.5) fx.add({ x: f.x + R.range(-10, 10), y: f.y - 4, rgb: '220,224,232', kind: 'smoke', size: 8, grow: 24, vy: -50, life: 1.6 });
    }
  }

  // ---------------------------------------------------------------- the Voice of Saruman
  function startVoice() {
    sound.bed('fire', 0); sound.bed('water', 0.15); sound.bed('wind', 0.25);
    S.voice = { step: -1, speech: 0, words: [], line: [], tokens: [], t: 0, will: 70, spawnT: 0, idx: 0, state: 'wait', stage: 'speeches', staff: false, ball: null, pippin: { x: 636, tx: 636 }, saruman: { x: 800 }, staffT: 0 };
    sound.bed('voice', 0.9);
    after(1, () => nextStep());
  }
  function nextStep() {
    const V = S.voice; V.step++;
    const st = STEPS[V.step];
    if (!st) return;
    if (st[0] === 's') queueSpeech(+st.slice(1));
    else if (st[0] === 'r') replyCard(REPLIES[+st.slice(1)]);
    else if (st === 'fin') finale();
  }
  function queueSpeech(n) {
    const V = S.voice, sp = SPEECHES[n];
    V.speech = n; V.idx = 0; V.state = 'speak'; V.spawnT = 0;
    V.tokens = sp.text.split(/\s+/).map((w) => ({ w: w.replace(/^[*!]/, '').replace(/\*/g, ''), kind: w[0] === '*' ? 'honey' : w[0] === '!' ? 'barb' : 'plain' }));
    V.line = [];
    sound.bed('voice', 0.9);
  }
  function updateVoice(dt) {
    const V = S.voice; if (!V) return;
    V.t += dt;
    if (V.stage === 'speeches') {
      if (V.state === 'speak') {
        V.spawnT -= (dt * (2 + V.speech * 0.35)) / D.will;
        if (V.spawnT <= 0 && V.idx < V.tokens.length) {
          V.spawnT = 1;
          const tk = V.tokens[V.idx++];
          V.line.push(tk.w);
          if (tk.kind !== 'plain') V.words.push({ id: uid++, w: tk.w.replace(/[,.;:?!]+$/, ''), kind: tk.kind, x: 800 + R.range(-230, 230), y: 410, vx: R.range(-30, 30), vy: (36 + V.speech * 7) / Math.sqrt(D.will), wob: R() * 6 });
        }
        if (V.idx >= V.tokens.length && !V.words.length) { V.state = 'wait'; sound.bed('voice', 0.3); after(1.2, () => nextStep()); }
      }
      for (const w of V.words) {
        w.x = clamp(w.x + (w.vx + Math.sin(V.t * 2 + w.wob) * 34) * dt, 320, 1280); w.y += w.vy * dt;
        if (w.y > 700 && !w.done) {
          w.done = true; V.will -= w.kind === 'barb' ? 6 : 7;
          S.shake = 3; sound.play('low', 0.7);
          fx.burst(10, { x: w.x, y: w.y, rgb: w.kind === 'barb' ? '255,110,90' : '255,215,120', kind: 'glow', size: 10, speed: 70, life: 0.6, add: true });
        }
      }
      V.words = V.words.filter((w) => !w.done);
      V.will = clamp(V.will, 0, 100);
      if (V.will <= 0 && !S.events.swayed) { S.events.swayed = true; S.defeat = 'Saruman’s voice wove its spell. Théoden stepped forward and took the wizard’s offered hand, and Rohan became Isengard’s servant.'; endPhase('defeat'); }
    }
    if (V.stage === 'staff') { V.staffT += dt; if (V.staffT > 20) breakStaff(); }
    if (V.stage === 'ball') {
      const B = V.ball;
      if (!B.landed) { B.vy += 900 * dt; B.x += B.vx * dt; B.y += B.vy * dt; if (B.y >= 690) { B.y = 690; B.landed = true; B.vx = 160; sound.play('crack', 1); S.shake = 6; fx.burst(12, { x: B.x, y: 690, rgb: '120,120,130', kind: 'chunk', size: 4, speed: 140, life: 0.6, g: 400 }); ui.toast('It strikes the stair, cracks the stone and rolls away towards a pool!', 2200, 'red'); } }
      else if (!B.caught) { B.x += B.vx * dt; B.vx *= 1 - dt * 0.25; }
      V.pippin.x += clamp(V.pippin.tx - V.pippin.x, -300 * dt, 300 * dt);
      if (!B.caught && B.landed && Math.abs(V.pippin.x - B.x) < 26 && (loreNote('palantir'), true)) { B.caught = true; S.stats.stone = 'caught'; ui.toast('Pippin snatches it up: a heavy ball of dark crystal, with a fire glowing in its heart.', 3400, 'gold'); sound.play('chime'); after(3, () => endPhase()); }
      if (!B.caught && B.x > 1140 && (loreNote('palantir'), true)) { B.caught = true; S.stats.stone = 'pool'; ui.toast('It rolls into the pool. Pippin wades in after it and lifts it out, dripping.', 3400); after(3, () => endPhase()); }
    }
  }
  async function replyCard(reply) {
    S.paused = true;
    const note = { Gimli: 'gimli-legolas', Éomer: 'eomer', Théoden: 'theoden' }[reply.who];
    const v = await ui.card({ kicker: 'The Voice of Saruman', title: reply.who, html: `<p>${esc(reply.text)}</p><p class="mute">The company takes heart: their will rises.</p>`, buttons: [{ label: 'Listen on', value: true, primary: true }] });
    if (!S || v === undefined || !S.voice) return;
    S.paused = false; S.voice.will = Math.min(100, S.voice.will + 12);
    if (note) loreNote(note);
    after(0.8, () => nextStep());
  }
  async function finale() {
    const V = S.voice; V.stage = 'finale';
    S.paused = true; sound.bed('voice', 0);
    const v = await ui.card({ kicker: 'The Voice of Saruman', title: 'Gandalf', html: `<p>${esc(REPLIES[3].text)}</p><p>Then Gandalf’s voice rings out, and Saruman is dragged back to the rail as if against his will.</p>`, buttons: [{ label: 'Saruman, come back!', value: true, primary: true }] });
    if (!S || v === undefined || !S.voice) return;
    S.paused = false;
    V.stage = 'staff'; V.staffT = 0; sound.play('low', 1);
    ui.prompt('staff', 'Break his staff', 'Gandalf casts him out of the order of wizards', () => breakStaff());
  }
  function breakStaff() {
    const V = S?.voice; if (!V || V.staff || V.stage !== 'staff') return;
    V.staff = true; S.stats.staff = true; V.stage = 'broken'; ui.prompt('staff', null);
    sound.play('staff', 1); S.shake = 10;
    fx.burst(30, { x: V.saruman.x + 28, y: 250, rgb: '230,235,255', kind: 'glow', size: 14, speed: 200, life: 0.8, add: true });
    ui.toast('“Saruman, your staff is broken.” It splits and falls in pieces at his feet, and he crawls away inside.', 3800, 'gold');
    after(3.6, () => {
      V.stage = 'ball';
      V.ball = { x: 760, y: 220, vx: 30, vy: 0, landed: false, caught: false };
      ui.toast('Something heavy is hurled from a high window: Wormtongue’s parting gift! Tap to send Pippin after it.', 3600, 'red');
      loreNote('grima');
      sound.play('whoosh', 0.7);
    });
  }

  // ---------------------------------------------------------------- update
  function update(dt) {
    if (!S || S.paused || S.phase < 0 || S.over || ui.cardOpen()) return;
    S.pt += dt;
    if (S.phase <= 1) {
      updateEnts(dt); updateOrcs(dt); updateVents(dt);
      for (const p of S.shots) { p.t += dt; if (p.t >= p.dur && !p.landed) { p.landed = true; p.onLand?.(); } }
      S.shots = S.shots.filter((p) => p.t < p.dur + 0.05);
      if (S.saruman) { const Sa = S.saruman; Sa.t += dt; Sa.y = lerp(700, RING.y + 20, Math.min(1, Sa.t / 7)); Sa.x = lerp(780, RING.x, Math.min(1, Sa.t / 7)); if (Sa.t > 7) { ui.toast('Saruman slips into Orthanc a stride ahead of Treebeard, and the door is shut.', 3000); S.saruman = null; } }
      if (S.shadow) { S.shadow.t += dt; if (S.shadow.t > 1.4 && !S.shadow.done) { S.shadow.done = true; for (const o of S.orcs) if (o.onWall < 0 && dist(o.x, o.y, S.shadow.x, S.shadow.y) < 220) { killOrc(o, null); S.stats.huorn++; } } if (S.shadow.t > 4) S.shadow = null; }
      for (const e of S.ents) ui.prompt(`q-${e.id}`, e.burn > 0 && !e.down ? `Quench ${e.name}!` : null, 'Send to the nearest water', () => quench(e), 'red');
    }
    if (S.phase === 0) {
      for (const [k, at] of [[1, 60], [2, 140], [3, 220], [4, 300]]) if (S.pt > at && !S.events[`blast${k}`]) { S.events[`blast${k}`] = true; blast(); }
      S.pitT -= dt * D.foe;
      if (S.pitT <= 0) { S.pitT = R.range(35, 45); fromPits(); }
      const bb = ent('beechbone');
      if (S.pt > 100 && !S.events.peril && !bb.down) {
        S.events.peril = true; bb.peril = true; setBurning(bb, 14);
        ui.toast('A hidden pipe spits liquid fire over Beechbone! He is burning like a torch: get him to the river, now!', 4200, 'red');
        loreNote('beechbone');
      }
      const done = S.stats.forges >= 6 && S.stats.barracks >= 4 && S.stats.gate;
      if (done && !S.events.p0) { S.events.p0 = true; ui.toast('Isengard is broken! Only Orthanc still stands.', 2800, 'gold'); sound.play('hoom', 1); after(3, () => endPhase()); }
      if (S.pt > 360 && !S.events.p0) {
        S.events.p0 = true;
        const got = S.stats.forges + S.stats.barracks + (S.stats.gate ? 1 : 0);
        if (got < 6) { S.defeat = `Dawn came with Isengard still standing: ${got} of its 11 strongholds broken. The Ents’ anger cooled before the work was done, and Saruman’s fires burned on.`; endPhase('defeat'); }
        else { ui.toast('Dawn is near. Treebeard calls a halt: the river will finish what the Ents began.', 3400, 'gold'); after(3, () => endPhase()); }
      }
      if (S.huorns > 0 && S.pt > 15 && S.orcs.filter((o) => o.onWall < 0).length > 5) ui.prompt('huorns', S.huornAim ? 'Tap a crowd of Orcs' : 'Call the Huorns', S.huornAim ? 'The trees will fall on them' : 'Once only: the dark trees swallow a crowd of Orcs', () => { S.huornAim = !S.huornAim; });
      else ui.prompt('huorns', null);
    }
    if (S.phase === 1) {
      updateWater(dt);
      if (S.released) S.releaseT += dt;
      const ready = !S.released && S.dam >= 1 && S.channels.some((c) => c.done);
      ui.prompt('release', ready ? 'Let the river go!' : null, 'Break the last bank and turn the Isen into the ring', () => release());
      const out = S.fires.filter((f) => f.out).length, total = S.fires.length;
      S.stats.firesTotal = total;
      S.sabT -= dt;
      if (S.sabT <= 0 && !S.events.p1 && (!S.released || S.releaseT < 40)) { S.sabT = R.range(22, 30) / D.foe; spawnSabs(); }
      if (!S.events.p1 && out / total >= 0.85) { S.events.p1 = true; ui.toast('Isengard is drowned. Steam rises from every shaft, and Saruman’s fires are out.', 3600, 'gold'); after(4, () => endPhase()); }
      if (!S.events.p1 && S.released && S.releaseT > 150) { S.events.p1 = true; ui.toast('The water has risen as high as it will. Some fires still smoulder where it did not reach.', 3600); after(4, () => endPhase()); }
      if (!S.events.p1 && !S.released && S.pt > 320) {
        S.events.p1 = true;
        ui.toast('Night falls again. Treebeard, out of patience, sets every Ent to work: by morning the river is in Isengard.', 4200);
        after(4, () => endPhase());
      }
    }
    if (S.phase === 2) updateVoice(dt);
    for (const l of S.later) { if (l.done) continue; l.t -= dt; if (l.t <= 0) { l.done = true; l.fn(); if (!S) return; } }
    if (S.later.length > 20) S.later = S.later.filter((l) => !l.done);
    if (S.phase <= 1 && !S.over && !S.events.lost && (ent('treebeard').down || !alive().length)) {
      S.events.lost = true;
      S.defeat = ent('treebeard').down ? 'Treebeard fell, burned in Saruman’s fire, and the Ents drew back in grief and fear. Isengard stood.' : 'All the Ents fell to Saruman’s fire.';
      endPhase('defeat');
    }
  }

  // ---------------------------------------------------------------- draw
  function render(t) {
    const sh = S?.shake || 0, shx = sh ? (Math.random() - 0.5) * sh : 0, shy = sh ? (Math.random() - 0.5) * sh : 0;
    const c = stage.begin('#0a0a0b', shx, shy), V = stage.view;
    if (S?.phase === 2 && S.voice) { drawVoice(c, t, V); return; }
    if (art) c.drawImage(art.cv, art.X0, art.Y0, art.cv.width / art.k, art.cv.height / art.k);
    if (!S) return;
    if (S.water) drawWater(c, t); else drawRiver(c, t);
    for (const f of S.fires) if (!f.out && f.kind === 'pit') { c.fillStyle = `rgba(255,${(120 + Math.sin(t * 9 + f.x) * 30) | 0},40,.6)`; c.beginPath(); c.ellipse(f.x, f.y, 14, 8, 0, 0, TAU); c.fill(); }
    for (const v of S.vents) if (v.state === 'warn') { const a = 0.45 + Math.sin(t * 20) * 0.3; c.strokeStyle = `rgba(255,140,60,${a})`; c.lineWidth = 3; c.beginPath(); c.ellipse(v.x, v.y, 50, 28, 0, 0, TAU); c.stroke(); c.fillStyle = `rgba(255,110,40,${a * 0.18})`; c.fill(); }
    if (S.phase === 1) {
      if (S.dam < 1) { c.strokeStyle = `rgba(232,185,106,${0.5 + Math.sin(t * 3) * 0.3})`; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.ellipse(DAM.x, DAM.y, 66, 30, -0.52, 0, TAU); c.stroke(); c.setLineDash([]); label(c, 'the dam', DAM.x + 74, DAM.y + 44); }
      for (const ch of S.channels) drawChannel(c, ch, t);
      if (S.dam >= 1 && !S.channels.length && !S.drawing) {
        const sg = suggest();
        if (sg) { c.strokeStyle = `rgba(232,185,106,${0.35 + Math.sin(t * 3) * 0.2})`; c.lineWidth = 4; c.setLineDash([4, 10]); c.beginPath(); sg.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); label(c, 'drag a channel from the lake', sg[0][0] - 10, sg[0][1] + 34); }
        if ((!sg || sg.length > 70) && !S.segs[NEAR_SEG].broken) { const [nx, ny] = segPos(S.segs[NEAR_SEG]); c.strokeStyle = `rgba(232,185,106,${0.5 + Math.sin(t * 4) * 0.3})`; c.lineWidth = 3; c.beginPath(); c.ellipse(nx, ny - 22, 46, 30, 0, 0, TAU); c.stroke(); label(c, 'or break the wall here: a shorter way', nx + 40, ny + 30); }
      }
      if (S.drawing) { c.strokeStyle = 'rgba(232,185,106,.95)'; c.lineWidth = 6; c.setLineDash([10, 6]); c.beginPath(); S.drawing.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); }
    }
    // everything that stands, far to near
    const things = [];
    for (const s of S.segs) { const [, y] = segPos(s); things.push([y + (Math.sin(s.a) > 0 ? 8 : -8), 's', s]); }
    for (const b of S.builds) things.push([b.y + 10, 'b', b]);
    things.push([RING.y + 1, 'o', null]);
    for (const e of S.ents) things.push([e.y, 'e', e]);
    for (const o of S.orcs) things.push([o.onWall >= 0 ? segPos(S.segs[o.onWall])[1] + 9 : o.y, 'r', o]);
    for (const b of S.boulders) if (!b.carrier) things.push([b.y, 'k', b]);
    for (const rb of S.rubble) things.push([rb.y, 'u', rb]);
    if (S.saruman) things.push([S.saruman.y, 'w', S.saruman]);
    things.sort((a, b) => a[0] - b[0]);
    const selIds = new Set(selected().map((e) => e.id));
    for (const [, k, o] of things) {
      if (k === 's') drawSeg(c, o);
      else if (k === 'b') drawBuild(c, o);
      else if (k === 'o') drawOrthanc(c, t, 0.6 + Math.sin(t * 2) * 0.2);
      else if (k === 'e') { drawEnt(c, o, t, selIds.has(o.id)); if (o.carry) drawBoulder(c, o.carry.x, o.carry.y); }
      else if (k === 'r') drawOrc(c, o, t);
      else if (k === 'k') drawBoulder(c, o.x, o.y);
      else if (k === 'u') drawRubble(c, o, t);
      else if (k === 'w') { c.fillStyle = '#f1efe8'; c.beginPath(); c.moveTo(o.x - 7, o.y); c.lineTo(o.x, o.y - 26); c.lineTo(o.x + 7, o.y); c.fill(); c.beginPath(); c.arc(o.x, o.y - 28, 4, 0, TAU); c.fill(); drawGlow(c, o.x, o.y - 18, 30, '255,255,240', 0.5); }
    }
    for (const p of S.shots) {
      const u = clamp(p.t / p.dur, 0, 1), x = lerp(p.x0, p.x1, u), y = lerp(p.y0, p.y1, u) - Math.sin(u * Math.PI) * (p.kind === 'torch' ? 50 : 20);
      if (p.kind === 'torch') drawGlow(c, x, y, 14, '255,150,50', 0.9);
      else { c.strokeStyle = 'rgba(30,24,18,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x - (p.x1 - p.x0) * 0.04, y - (p.y1 - p.y0) * 0.04); c.stroke(); }
    }
    // night (stage 1) or a grey morning (stage 2), and the lights
    c.fillStyle = S.phase === 0 ? 'rgba(6,8,18,.3)' : 'rgba(20,24,30,.12)'; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
    c.globalCompositeOperation = 'lighter';
    for (const f of S.fires) if (!f.out) drawGlow(c, f.x, f.y - 10, f.kind === 'forge' ? 70 : 50, '255,120,40', 0.55 + Math.sin(t * 8 + f.x) * 0.12);
    for (const b of S.builds) if (b.kind === 'forge' && !b.broken) { drawGlow(c, b.x, b.y - 20, 60, '255,130,40', 0.55); if (Math.random() < 0.3) fx.add({ x: b.x + 13, y: b.y - 72, rgb: '255,190,90', kind: 'dot', size: 2, vy: -60, vx: Math.random() * 20 - 10, life: 0.8, add: true }); }
    for (const v of S.vents) if (v.state === 'jet') for (let i = 0; i < 4; i++) drawGlow(c, v.x + Math.sin(t * 30 + i) * 6, v.y - 20 - i * 26, 42 - i * 5, '255,140,40', 0.8);
    for (const e of S.ents) if (e.burn > 0 && !e.down) drawGlow(c, e.x, e.y - e.h * 0.8, 64, '255,120,40', 0.85);
    for (const o of S.orcs) if (o.kind === 'torch') drawGlow(c, o.x + 6, o.y - 21, 18, '255,150,60', 0.5);
    fx.draw(c, true);
    c.globalCompositeOperation = 'source-over';
    fx.draw(c, false);
    if (S.shadow) { const a = Math.min(1, S.shadow.t / 0.6) * (S.shadow.t > 3 ? 4 - S.shadow.t : 1); c.fillStyle = `rgba(4,12,4,${0.72 * a})`; c.beginPath(); c.ellipse(S.shadow.x, S.shadow.y, 220, 130, 0, 0, TAU); c.fill(); }
    if (S.huornAim) { c.strokeStyle = 'rgba(160,220,140,.5)'; c.lineWidth = 2; c.setLineDash([6, 8]); const px = pointer?.x ?? 800, py = pointer?.y ?? 500; c.beginPath(); c.ellipse(px, py, 220, 130, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
    if (S.mark) { S.mark.t -= 1 / 60; c.strokeStyle = 'rgba(232,185,106,.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(S.mark.x, S.mark.y, 18, 8, 0, 0, TAU); c.stroke(); if (S.mark.t <= 0) S.mark = null; }
    for (const e of S.ents) {
      if (e.down) continue;
      const y = e.y - e.h - 20;
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(e.x - 22, y, 44, 5);
      c.fillStyle = e.burn > 0 ? '#ff7a4a' : e.hp / e.hpMax < 0.35 ? '#e0a040' : '#8fd06a'; c.fillRect(e.x - 22, y, 44 * (e.hp / e.hpMax), 5);
      if (e.fury > 5) { c.fillStyle = '#ffcf6a'; c.fillRect(e.x - 22, y + 6, 44 * (e.fury / 100), 2); }
      c.font = '600 13px Fraunces, Georgia, serif'; c.textAlign = 'center'; c.fillStyle = '#efe5cf'; c.fillText(e.name, e.x, y - 5);
    }
  }
  function label(c, text, x, y) {
    c.font = 'italic 17px "IM Fell English", Georgia, serif'; c.textAlign = 'center';
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillText(text, x + 1, y + 1); c.fillStyle = '#f0d9a8'; c.fillText(text, x, y);
  }
  function drawRiver(c, t) {
    c.strokeStyle = '#2f4d5c'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 32;
    c.beginPath(); RIVER.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.strokeStyle = 'rgba(150,190,210,.35)'; c.lineWidth = 2; c.setLineDash([14, 22]); c.lineDashOffset = -t * 40; c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
  }
  function drawWater(c, t) {
    const Wt = S.water, d = wdata.data;
    for (let k = 0; k < GW * GH; k++) {
      const w = Wt.W[k], o = k * 4;
      if (w < 0.08) { d[o + 3] = 0; continue; }
      const a = Math.min(1, w / 3);
      d[o] = 44 + a * 6; d[o + 1] = 80 + a * 10; d[o + 2] = 100 + a * 14; d[o + 3] = 80 + a * 150;
    }
    wctx.putImageData(wdata, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(waterImg, 0, 0, GW * CELL, GH * CELL);
    c.strokeStyle = 'rgba(180,210,228,.28)'; c.lineWidth = 1.5;
    c.beginPath();
    for (let j = 1; j < GH - 1; j += 3) for (let i = 1; i < GW - 1; i += 4) {
      const k = j * GW + i; if (Wt.W[k] < 0.6) continue;
      const x = i * CELL + ((t * 30 + j * 7) % 40), y = j * CELL;
      c.moveTo(x, y); c.lineTo(x + 8, y + 1);
    }
    c.stroke();
  }
  function drawChannel(c, ch, t) {
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(232,185,106,.45)'; c.lineWidth = 2; c.setLineDash([6, 8]);
    c.beginPath(); ch.pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]);
    if (ch.dug > ch.lip) {
      c.strokeStyle = 'rgba(52,42,30,.95)'; c.lineWidth = 22;
      c.beginPath(); ch.pts.slice(ch.lip, Math.max(ch.lip + 1, ch.dug)).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
      c.strokeStyle = 'rgba(120,100,70,.5)'; c.lineWidth = 2; c.stroke();
    }
    if (!S.released && ch.lip < ch.pts.length) { const [x, y] = ch.pts[Math.min(ch.pts.length - 1, ch.lip + 1)]; c.fillStyle = '#4a4034'; c.beginPath(); c.ellipse(x, y, 14, 9, 0, 0, TAU); c.fill(); }
    if (!ch.done) { const [x, y] = ch.pts[Math.min(ch.pts.length - 1, Math.floor(ch.progress))]; c.strokeStyle = `rgba(232,185,106,${0.6 + Math.sin(t * 6) * 0.3})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 16, 9, 0, 0, TAU); c.stroke(); }
  }
  function drawBoulder(c, x, y) {
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y + 4, 22, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#625f5c'; c.beginPath(); c.ellipse(x, y - 8, 20, 15, 0.2, 0, TAU); c.fill();
    c.fillStyle = '#86837e'; c.beginPath(); c.ellipse(x - 5, y - 13, 10, 6, 0.2, 0, TAU); c.fill();
  }
  function drawRubble(c, rb, t) {
    c.fillStyle = '#5a4a38';
    for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(rb.x + Math.sin(i * 2.3) * 12, rb.y - 4 + Math.cos(i * 1.7) * 5, 8, 6, 0, 0, TAU); c.fill(); }
    c.strokeStyle = `rgba(255,110,90,${0.5 + Math.sin(t * 5) * 0.3})`; c.lineWidth = 2; c.beginPath(); c.ellipse(rb.x, rb.y - 2, 24, 13, 0, 0, TAU); c.stroke();
    if (rb.hp < rb.hpMax) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(rb.x - 20, rb.y - 26, 40, 4); c.fillStyle = '#e8b96a'; c.fillRect(rb.x - 20, rb.y - 26, 40 * (rb.hp / rb.hpMax), 4); }
  }
  function drawSeg(c, s) {
    const a0 = s.a - Math.PI / NSEG, a1 = s.a + Math.PI / NSEG, H = s.gate ? 36 : 44;
    if (s.broken) {
      c.fillStyle = '#3e3d42';
      for (let i = 0; i < 6; i++) { const a = lerp(a0, a1, (i + 0.5) / 6), [x, y] = onRing(a, 1); c.beginPath(); c.ellipse(x + Math.sin(i * 7) * 5, y, 10, 6, 0, 0, TAU); c.fill(); }
      c.fillStyle = '#55545a'; for (let i = 0; i < 4; i++) { const a = lerp(a0, a1, (i + 0.3) / 4), [x, y] = onRing(a, 1.03); c.beginPath(); c.ellipse(x, y - 3, 6, 4, 0.4, 0, TAU); c.fill(); }
      return;
    }
    const N = 5, top = [], bot = [];
    for (let i = 0; i <= N; i++) { const a = lerp(a0, a1, i / N), [ox, oy] = onRing(a, 1.035), [ix, iy] = onRing(a, 0.965); bot.push([ox, oy, ix, iy]); top.push([ox, oy - H, ix, iy - H]); }
    const front = Math.sin(s.a) > 0;
    const face = (arr, i) => (front ? [arr[i][0], arr[i][1]] : [arr[i][2], arr[i][3]]);
    c.fillStyle = s.gate ? '#2c2622' : front ? '#45444a' : '#333238';
    c.beginPath();
    for (let i = 0; i <= N; i++) { const p = face(bot, i); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
    for (let i = N; i >= 0; i--) { const p = face(top, i); c.lineTo(p[0], p[1]); }
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath();
    for (let row = 1; row < 4; row++) for (let i = 0; i < N; i++) { const p = face(bot, i), q = face(bot, i + 1); c.moveTo(p[0], p[1] - (H * row) / 4); c.lineTo(q[0], q[1] - (H * row) / 4); }
    c.stroke();
    c.fillStyle = s.gate ? '#4e4034' : '#5e5d64';
    c.beginPath();
    for (let i = 0; i <= N; i++) { const p = top[i]; i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }
    for (let i = N; i >= 0; i--) c.lineTo(top[i][2], top[i][3]);
    c.closePath(); c.fill();
    if (s.gate) { const [gx, gy] = onRing(s.a, 1.035); c.fillStyle = '#585c60'; for (let i = -4; i <= 4; i++) c.fillRect(gx + i * 7 - 1, gy - H + 4, 2.4, H - 4); c.fillRect(gx - 30, gy - H * 0.55, 60, 3); }
    const dmg = 1 - s.hp / s.hpMax;
    if (dmg > 0.02) {
      c.strokeStyle = 'rgba(0,0,0,.75)'; c.lineWidth = 1.8; c.beginPath();
      for (let i = 0; i < dmg * 7; i++) { const a = lerp(a0, a1, (i * 0.37 + 0.1) % 1), [x, y] = onRing(a, front ? 1.035 : 0.965); c.moveTo(x, y - H * 0.95); c.lineTo(x + 4, y - H * 0.55); c.lineTo(x - 3, y - H * 0.1); }
      c.stroke();
      const [mx, my] = onRing(s.a, 1); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(mx - 22, my - H - 14, 44, 4); c.fillStyle = '#e8b96a'; c.fillRect(mx - 22, my - H - 14, 44 * (1 - dmg), 4);
    }
  }
  function drawBuild(c, b) {
    const x = b.x, y = b.y;
    if (b.broken) {
      c.fillStyle = '#34302d';
      for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(x + Math.sin(i * 3) * 22, y + Math.cos(i * 5) * 8, 9, 5, 0, 0, TAU); c.fill(); }
      return;
    }
    if (b.kind === 'forge') {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + 6, 36, 10, 0, 0, TAU); c.fill();
      c.fillStyle = '#433d3a'; c.fillRect(x - 28, y - 38, 56, 40);
      c.fillStyle = '#56504c'; c.beginPath(); c.moveTo(x - 32, y - 38); c.lineTo(x, y - 54); c.lineTo(x + 32, y - 38); c.closePath(); c.fill();
      c.fillStyle = '#2e2b29'; c.fillRect(x + 8, y - 72, 10, 28);
      c.fillStyle = '#ff8a3a'; c.fillRect(x - 12, y - 18, 24, 18);
      c.fillStyle = '#ffd08a'; c.fillRect(x - 6, y - 12, 12, 12);
      if (Math.random() < 0.2) fx.add({ x: x + 13, y: y - 74, rgb: '70,66,62', kind: 'smoke', size: 6, grow: 16, vy: -30, vx: 10, life: 2.4 });
    } else {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y + 6, 40, 10, 0, 0, TAU); c.fill();
      c.fillStyle = '#35322f'; c.fillRect(x - 34, y - 24, 68, 26);
      c.fillStyle = '#474240'; c.beginPath(); c.moveTo(x - 38, y - 24); c.lineTo(x - 30, y - 36); c.lineTo(x + 30, y - 36); c.lineTo(x + 38, y - 24); c.closePath(); c.fill();
      c.fillStyle = '#0a0908'; c.fillRect(x - 7, y - 16, 14, 18);
      c.fillStyle = '#e8e4da'; c.beginPath(); c.arc(x + 20, y - 12, 4, 0, TAU); c.fill();    // the White Hand painted by the door
    }
    const dmg = 1 - b.hp / b.hpMax;
    if (dmg > 0.02) { c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(x - 24, y - 66, 48, 4); c.fillStyle = '#e8b96a'; c.fillRect(x - 24, y - 66, 48 * (1 - dmg), 4); }
  }

  // The Voice: a different picture, at the foot of Orthanc
  function drawVoice(c, t, V) {
    const Vo = S.voice;
    const g = c.createLinearGradient(0, V.y0, 0, V.y1); g.addColorStop(0, '#5f6974'); g.addColorStop(1, '#2c2f33');
    c.fillStyle = g; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
    const og = c.createLinearGradient(520, 0, 1080, 0); og.addColorStop(0, '#0e0e11'); og.addColorStop(0.4, '#2a2b31'); og.addColorStop(0.55, '#0a0a0c'); og.addColorStop(1, '#16161a');
    c.fillStyle = og; c.beginPath(); c.moveTo(520, V.y1); c.lineTo(560, V.y0); c.lineTo(1040, V.y0); c.lineTo(1080, V.y1); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(170,180,200,.12)'; c.lineWidth = 2; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(560 + i * 60, V.y0); c.lineTo(540 + i * 64, V.y1); c.stroke(); }
    c.save(); c.translate(0, 100);           // the balcony sits low enough to stay clear of the messages at the top
    // the balcony, and Saruman on it
    c.fillStyle = '#1b1b20'; c.fillRect(690, 200, 220, 18); c.fillStyle = '#2d2e34'; for (let i = 0; i < 9; i++) c.fillRect(696 + i * 24, 218, 8, 30);
    const sx = Vo.saruman.x;
    if (Vo.stage !== 'ball') {
      const cloak = `hsl(${(t * 40) % 360},16%,${72 + Math.sin(t * 2) * 8}%)`;      // his robe of many colours
      c.fillStyle = cloak; c.beginPath(); c.moveTo(sx - 22, 200); c.lineTo(sx - 10, 132); c.lineTo(sx + 10, 132); c.lineTo(sx + 22, 200); c.closePath(); c.fill();
      c.fillStyle = '#d8d4cc'; c.beginPath(); c.arc(sx, 124, 10, 0, TAU); c.fill();
      c.fillStyle = '#efeee8'; c.beginPath(); c.moveTo(sx - 8, 128); c.quadraticCurveTo(sx, 160, sx + 8, 128); c.fill();
      c.strokeStyle = '#1a1a1a'; c.lineWidth = 3; c.beginPath();
      if (!Vo.staff) { c.moveTo(sx + 24, 200); c.lineTo(sx + 30, 110); c.stroke(); drawGlow(c, sx + 30, 108, 18, '230,235,255', 0.6); }
      else { c.moveTo(sx + 24, 200); c.lineTo(sx + 27, 172); c.moveTo(sx + 32, 198); c.lineTo(sx + 48, 192); c.stroke(); }
      drawGlow(c, sx, 150, 80, '240,230,255', 0.22 + Math.sin(t * 1.5) * 0.08);
    }
    if (Vo.stage === 'speeches' || Vo.stage === 'staff') { c.fillStyle = 'rgba(255,230,170,.07)'; c.beginPath(); c.moveTo(sx - 10, 170); c.lineTo(330, 700); c.lineTo(1270, 700); c.closePath(); c.fill(); }
    c.restore();
    // the drowned ground, the stair, and the company below
    c.fillStyle = '#25292c'; c.fillRect(V.x0, 690, V.x1 - V.x0, V.y1 - 690);
    c.fillStyle = 'rgba(90,120,140,.4)'; c.beginPath(); c.ellipse(1250, 722, 120, 18, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(90,120,140,.25)'; c.beginPath(); c.ellipse(420, 740, 160, 14, 0, 0, TAU); c.fill();
    c.fillStyle = '#2f3036'; for (let i = 0; i < 6; i++) c.fillRect(720 + i * 4, 690 - i * 8, 160 - i * 8, 8);
    const company = [['Théoden', 500, '#6a5a2a'], ['Éomer', 566, '#5a4a1e'], ['Gandalf', 712, '#f1efe8'], ['Aragorn', 930, '#2f3a46'], ['Legolas', 996, '#3a5a2a'], ['Gimli', 1058, '#7a5a3a'], ['Merry', 1112, '#4a6a3a']];
    for (const [nm, x, col] of company) {
      const y = 762, sm = nm === 'Gimli' || nm === 'Merry' ? 0.75 : 1;
      c.fillStyle = col; c.beginPath(); c.moveTo(x - 12 * sm, y); c.lineTo(x - 7 * sm, y - 40 * sm); c.lineTo(x + 7 * sm, y - 40 * sm); c.lineTo(x + 12 * sm, y); c.closePath(); c.fill();
      c.beginPath(); c.arc(x, y - 47 * sm, 7 * sm, 0, TAU); c.fill();
      if (nm === 'Gandalf') drawGlow(c, x, y - 30, 50, '255,255,240', 0.4);
      c.font = '600 13px Fraunces, Georgia, serif'; c.textAlign = 'center'; c.fillStyle = '#e8dcc2'; c.fillText(nm, x, y + 18);
    }
    const px = Vo.pippin.x;
    c.fillStyle = '#5a7a3a'; c.beginPath(); c.moveTo(px - 8, 762); c.lineTo(px - 5, 734); c.lineTo(px + 5, 734); c.lineTo(px + 8, 762); c.fill(); c.beginPath(); c.arc(px, 729, 5.5, 0, TAU); c.fill();
    c.fillStyle = '#e8dcc2'; c.font = '600 13px Fraunces, Georgia, serif'; c.textAlign = 'center'; c.fillText('Pippin', px, 780);
    if (Vo.ball) { const B = Vo.ball, held = B.caught && S.stats.stone === 'caught', bx = held ? px : B.x, by = held ? 724 : B.y - 10; c.fillStyle = '#111'; c.beginPath(); c.arc(bx, by, 11, 0, TAU); c.fill(); drawGlow(c, bx, by, 24, '255,120,60', 0.55); }
    c.textAlign = 'center';
    if (Vo.stage === 'speeches' && Vo.line.length) {
      c.font = 'italic 22px "IM Fell English", Georgia, serif';
      let words = Vo.line.join(' ');
      while (c.measureText(words).width > 1060 && words.indexOf(' ') > 0) words = words.slice(words.indexOf(' ') + 1);
      const w = c.measureText(words).width + 40;
      c.fillStyle = 'rgba(10,9,12,.62)'; c.fillRect(800 - w / 2, 362, w, 34);
      c.fillStyle = '#efe7da'; c.fillText(words, 800, 386);
      c.font = '600 14px Fraunces, Georgia, serif'; c.fillStyle = '#d4c6ee'; c.fillText(`${SPEECHES[Vo.speech].to} · speech ${Vo.speech + 1} of 5`, 800, 354);
    }
    for (const wd of Vo.words) {
      c.font = '600 26px "IM Fell English", Georgia, serif';
      const col = wd.kind === 'barb' ? '255,120,100' : '255,214,120';
      drawGlow(c, wd.x, wd.y - 8, 50, col, 0.5);
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillText(wd.w, wd.x + 1, wd.y + 1);
      c.fillStyle = `rgb(${col})`; c.fillText(wd.w, wd.x, wd.y);
    }
    c.strokeStyle = 'rgba(232,185,106,.3)'; c.setLineDash([10, 10]); c.lineWidth = 2; c.beginPath(); c.moveTo(320, 700); c.lineTo(1280, 700); c.stroke(); c.setLineDash([]);
    // the spell thickens as their will fails
    const haze = clamp((60 - Vo.will) / 60, 0, 1);
    if (haze > 0) { c.fillStyle = `rgba(230,200,140,${haze * 0.22})`; c.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
    c.globalCompositeOperation = 'lighter'; fx.draw(c, true); c.globalCompositeOperation = 'source-over'; fx.draw(c, false);
  }

  // ---------------------------------------------------------------- HUD
  let H = {};
  function buildHud() {
    const P = ['Breaking Isengard', 'The flood', 'The Voice of Saruman'][S.phase];
    const k = `Stage ${S.phase + 1} of 3 · ${['night of 2 March', '3 March', '5 March'][S.phase]}`;
    let top = `<div class="chipset"><div class="chip title"><span class="k">${esc(k)}</span><span class="v">${esc(P)}</span></div>`;
    if (S.phase === 0) top += `<div class="chip"><span class="k">Until dawn</span><div class="bar"><i id="ig-time"></i></div></div><div class="chip"><span class="k">The gate</span><span class="v" id="ig-gate"></span></div><div class="chip"><span class="k">Forges</span><span class="v" id="ig-forges"></span></div><div class="chip"><span class="k">Barracks</span><span class="v" id="ig-barracks"></span></div><div class="chip"><span class="k">Orcs</span><span class="v" id="ig-orcs"></span></div>`;
    if (S.phase === 1) top += `<div class="chip"><span class="k">The day</span><div class="bar"><i id="ig-time"></i></div></div><div class="chip"><span class="k">The dam</span><div class="bar"><i id="ig-dam"></i></div></div><div class="chip"><span class="k">Channels</span><span class="v" id="ig-ch"></span></div><div class="chip"><span class="k">Fires out</span><span class="v" id="ig-fires"></span></div>`;
    if (S.phase === 2) top += `<div class="chip"><span class="k">The company’s will</span><div class="bar morale" id="ig-wbar"><i id="ig-will"></i></div></div><div class="chip"><span class="k">Words caught</span><span class="v" id="ig-caught"></span></div>`;
    top += '</div>';
    const bottom = S.phase <= 1 ? S.ents.map((e) => `<div class="hero" id="ec-${e.id}" style="--c:${e.color}"><button type="button" class="pick" data-pick="${e.id}" aria-label="Command ${esc(e.name)}"><span class="face">${esc(e.face)}</span><span class="nm">${esc(e.name)}</span><span class="at" id="es-${e.id}"></span></button><button type="button" class="ab" data-ab="${e.id}"><i id="ecd-${e.id}"></i><span>${esc(e.ability)}</span></button></div>`).join('') + `<div class="hero" id="ec-all" style="--c:#efe5cf"><button type="button" class="pick" data-pick="all"><span class="face">∀</span><span class="nm">All</span><span class="at">Ents together</span></button></div>` : '';
    ui.hud(top, bottom);
    H = {};
    for (const id of ['time', 'gate', 'forges', 'barracks', 'orcs', 'dam', 'ch', 'fires', 'will', 'wbar', 'caught']) H[id] = document.getElementById(`ig-${id}`);
    const el = document.getElementById('bottom');
    el.onclick = (ev) => {
      if (!S) return;
      const ab = ev.target.closest('[data-ab]'); if (ab) { useAbility(ab.dataset.ab); return; }
      const pk = ev.target.closest('[data-pick]');
      if (pk) { const id = pk.dataset.pick; if (id === 'all') S.all = !S.all; else { S.all = false; S.sel = id; } sound.play('tick'); }
    };
  }
  function updateHud() {
    if (!S || S.phase < 0) return;
    const st = S.stats;
    if (S.phase === 0) {
      ui.setBar(H.time, 1 - S.pt / 360);
      ui.setText(H.gate, st.gate ? 'broken' : `${Math.round((Math.max(0, S.segs[GATE_SEG].hp) / S.segs[GATE_SEG].hpMax) * 100)}%`);
      ui.setText(H.forges, `${st.forges} / 6`); ui.setText(H.barracks, `${st.barracks} / 4`); ui.setText(H.orcs, String(S.orcs.length));
    }
    if (S.phase === 1) {
      ui.setBar(H.time, 1 - S.pt / 320);
      ui.setBar(H.dam, S.dam);
      const dug = S.channels.filter((c) => c.done).length, digging = S.channels.filter((c) => !c.done).length;
      ui.setText(H.ch, S.released ? 'flowing' : `${dug} dug${digging ? `, ${digging} digging` : ''}${S.rubble.length ? ', choked!' : ''}`);
      ui.setText(H.fires, `${S.fires.filter((f) => f.out).length} / ${S.fires.length}`);
    }
    if (S.phase === 2 && S.voice) { ui.setBar(H.will, S.voice.will / 100); H.wbar?.classList.toggle('danger', S.voice.will < 30); ui.setText(H.caught, String(st.will)); }
    for (const e of S.ents) {
      const el = document.getElementById(`es-${e.id}`); if (!el) continue;
      const T = e.target;
      ui.setText(el, e.down ? 'Fallen' : e.burn > 0 ? 'Burning!' : e.carry ? 'Carrying a stone' : e.dig ? 'Digging' : T?.kind === 'seg' ? 'Breaking the wall' : T?.kind === 'build' ? `Smashing a ${T.ref.kind === 'forge' ? 'forge' : 'barracks'}` : T?.kind === 'orc' ? 'Hunting an Orc' : T?.kind === 'rubble' ? 'Clearing rubble' : T?.kind === 'boulder' ? 'Fetching a stone' : e.tx !== null ? 'Walking' : `${Math.round((e.hp / e.hpMax) * 100)}% · waiting`);
      ui.setBar(document.getElementById(`ecd-${e.id}`), e.cd / e.cdMax);
      const card = document.getElementById(`ec-${e.id}`);
      card?.classList.toggle('sel', S.all ? !e.down : S.sel === e.id);
      card?.classList.toggle('down', e.down);
    }
    document.getElementById('ec-all')?.classList.toggle('sel', S.all);
  }

  // ---------------------------------------------------------------- input
  function tap(x, y) {
    if (!S || S.paused || S.over || ui.cardOpen() || S.phase < 0) return;
    if (S.phase === 2) {
      const V = S.voice; if (!V) return;
      if (V.stage === 'ball') { V.pippin.tx = clamp(x, 400, 1200); return; }
      let best = null, bd = 72;
      for (const w of V.words) { const d = dist(w.x, w.y - 8, x, y); if (d < bd) { bd = d; best = w; } }
      if (best) { best.done = true; V.will = Math.min(100, V.will + 2); S.stats.will++; sound.play('chime', 0.6); fx.burst(14, { x: best.x, y: best.y - 8, rgb: '230,230,255', kind: 'glow', size: 8, speed: 90, life: 0.5, add: true }); }
      return;
    }
    if (S.huornAim) { huorns(x, y); return; }
    const e = S.ents.find((q) => !q.down && Math.abs(q.x - x) < q.r + 4 && y < q.y + 8 && y > q.y - q.h);
    if (e && !(S.phase === 1 && pick(x, y))) { S.sel = e.id; S.all = false; sound.play('tick'); return; }
    order(x, y);
  }
  let dragWarned = false;
  function down(x, y) {
    if (S?.phase !== 1 || S.released || S.paused || ui.cardOpen()) return;
    const nearLake = Math.hypot((x - LAKE.x) / (LAKE.rx + 70), (y - LAKE.y) / (LAKE.ry + 70)) < 1 || riverDist(x, y) < 60;
    if (!nearLake) return;
    if (S.dam < 1) { S.wantDrag = true; return; }
    startChannel(x, y);
  }
  function drag(x, y) {
    if (S?.wantDrag && !dragWarned) { dragWarned = true; ui.toast('First build the dam: the lake must fill before a channel can be cut from it.', 2600); }
    if (S?.drawing) { const p = S.drawing.pts, q = p[p.length - 1]; if (dist(q[0], q[1], x, y) > 6) p.push([x, y]); }
  }
  function up() { if (!S) return; S.wantDrag = false; dragWarned = false; if (S.drawing) finishChannel(); }

  // ---------------------------------------------------------------- flow
  const PH = [
    { id: 'break', title: 'Breaking Isengard', kicker: 'Stage 1 of 3 · the night of 2 March 3019' },
    { id: 'flood', title: 'The flood', kicker: 'Stage 2 of 3 · 3 March 3019' },
    { id: 'voice', title: 'The Voice of Saruman', kicker: 'Stage 3 of 3 · 5 March 3019' },
  ];
  function snapshot() {
    checkpoint = JSON.parse(JSON.stringify({ ...S, later: [], orcs: [], shots: [], water: null, shadow: null, saruman: null, voice: null, drawing: null, resolve: null, mark: null, huornAim: false, boulders: [], channels: [], rubble: [], ents: S.ents.map((e) => ({ ...e, target: null, after: null, carry: null, dig: null, path: [], tx: null })) }));
  }
  function restore() { S = { ...fresh(), ...JSON.parse(JSON.stringify(checkpoint)) }; S.over = false; S.paused = false; }
  function clearPrompts() { for (const id of ['release', 'huorns', 'staff', ...ENTS.map((e) => `q-${e.id}`)]) ui.prompt(id, null); }
  async function run(from) {
    for (let i = from; i < PH.length; i++) {
      const v = await ui.card({ kicker: PH[i].kicker, title: PH[i].title, html: STORY[PH[i].id], buttons: [{ label: ['Hoom! To Isengard', 'Dam the river', 'Stand under Orthanc'][i], value: true, primary: true }] });
      if (!S || v === undefined) return;
      S.phase = i; snapshot(); beginPhase(i);
      const res = await new Promise((r) => (S.resolve = r));
      if (!S || res === 'abort') return;
      if (res === 'defeat') return defeat(i);
      clearPrompts();
    }
    victory();
  }
  async function defeat(i) {
    S.over = true; clearPrompts(); sound.bed('voice', 0);
    const v = await ui.card({ kicker: 'Defeat', title: i === 2 ? 'The Voice prevails' : 'The Ents fall back', html: `<p>${esc(S.defeat || '')}</p><p>In the book, Isengard was broken and drowned, and the Voice failed. Try this stage again.</p>`, buttons: [{ label: `Try “${PH[i].title}” again`, value: 'retry', primary: true }, { label: 'Start over', value: 'restart' }, { label: 'Back to the battles', value: 'exit' }] });
    if (!S) return;
    if (v === 'retry') { restore(); S.phase = -1; run(i); }
    else if (v === 'restart') { S = fresh(); run(0); }
    else if (v === 'exit') env.exit();
  }
  async function victory() {
    S.over = true; clearPrompts(); sound.stopAll(); sound.bed('wind', 0.25);
    const st = S.stats;
    const firesPct = st.firesTotal ? Math.round((st.firesOut / st.firesTotal) * 100) : 0;
    const glory = st.forges * 40 + st.barracks * 30 + st.walls * 20 + (st.gate ? 60 : 0) + st.orcs * 3 + firesPct * 6 + st.will * 5 + (st.beechbone !== 'burned' ? 150 : 0) + (st.stone === 'caught' ? 80 : 0) - st.burns * 10;
    const v = await ui.card({
      kicker: 'Victory · 5 March 3019', title: 'Isengard is fallen',
      html: `<p>The ring of Isengard is a lake of steaming water, and Orthanc stands alone in it, its master shut inside without his staff. Gandalf takes the dark stone from Pippin and wraps it in his cloak: it is one of the palantíri, the seeing-stones of old.</p>
      <div class="stats">
        <div class="stat"><b>${st.forges} / 6</b><span>forges smashed</span></div>
        <div class="stat"><b>${st.barracks} / 4</b><span>Orc barracks torn down</span></div>
        <div class="stat"><b>${st.walls}</b><span>stretches of wall broken${st.gate ? ', and the gate' : ''}</span></div>
        <div class="stat"><b>${st.orcs}</b><span>Orcs crushed${st.huorn ? `, ${st.huorn} by the Huorns` : ''}</span></div>
        <div class="stat"><b>${firesPct}%</b><span>of Saruman’s fires drowned</span></div>
        <div class="stat"><b>${st.escaped || 0}</b><span>Orcs escaped the flood</span></div>
        <div class="stat"><b>${st.will}</b><span>of Saruman’s words caught</span></div>
        <div class="stat"><b>${Math.max(0, glory)}</b><span>glory</span></div>
      </div>
      ${comparison([
        ['The gate', st.gate ? 'torn down by the Ents' : 'left standing until the flood', 'torn down by the Ents'],
        ['Beechbone', st.beechbone === 'saved' ? 'set alight, and saved in the river' : st.beechbone === 'alive' ? 'never caught by the fire' : 'burned', 'caught in liquid fire; burned like a torch'],
        ['Orthanc', 'unbroken', 'unbroken: the Ents could not hurt it'],
        ['The fires', `${firesPct}% drowned`, 'put out by the Isen, amid clouds of steam'],
        ['The Voice', `${st.will} of his words caught`, 'Théoden refused him to his face'],
        ['The staff', 'broken by Gandalf', '“Saruman, your staff is broken.”'],
        ['The palantír', st.stone === 'caught' ? 'caught by Pippin before the pool' : 'fished out of the pool by Pippin', 'picked up by Pippin as it rolled towards a pool'],
      ])}
      <p>That night, at Dol Baran, Pippin could not keep from looking into the stone.</p>`,
      buttons: [{ label: 'Defend Helm’s Deep', value: 'next', primary: true }, { label: 'Read the codex', value: 'codex' }, { label: 'March on Isengard again', value: 'again' }, { label: 'Back to the battles', value: 'exit' }],
    });
    if (!S) return;
    if (v === 'codex') { await openCodex({ battle: 'isengard', focus: 'game-ig' }); if (S) victory(); return; }
    if (v === 'next') env.next('helms-deep');
    else if (v === 'again') { S = fresh(); run(0); }
    else if (v === 'exit') env.exit();
  }
  async function togglePause() {
    if (!S || S.over || ui.cardOpen()) return;
    S.paused = true;
    const i = Math.max(0, S.phase);
    const v = await ui.card({ kicker: 'Paused', title: 'Isengard', html: `<p>The Ents wait, in their slow way. Stage: <b>${esc(PH[i].title)}</b>.</p><p class="mute">Keys: 1–4 pick an Ent, A picks them all, Q W E R use their powers, P pauses.</p>`, buttons: [{ label: 'Back to the battle', value: 'resume', primary: true }, { label: 'Open the codex', value: 'codex' }, { label: 'Restart this stage', value: 'retry' }, { label: 'Back to the battles', value: 'exit' }] });
    if (!S) return;
    if (v === 'codex') { await openCodex({ battle: 'isengard' }); if (!S) return; S.paused = false; togglePause(); return; }
    if (v === 'retry' && checkpoint) { const r = S.resolve; clearPrompts(); restore(); S.resolve = null; r?.('abort'); S.phase = -1; run(i); return; }
    if (v === 'exit') { env.exit(); return; }
    S.paused = false;
  }

  return {
    start() {
      S = fresh();
      art = paintGround(stage.detail);
      stage.onResize = () => { art = paintGround(stage.detail); };
      pointer = new Pointer(stage, { tap, down, drag, up });
      L = loop((dt, t) => {
        if (S) { update(dt); S.shake = Math.max(0, (S.shake || 0) - dt * 30); fx.update(dt); }
        render(t);
        hudTick = (hudTick + 1) % 4; if (!hudTick) updateHud();
      });
      sound.bed('wind', 0.4);
      (async () => {
        const v = await ui.card({ kicker: 'The Two Towers · Book III, chapters 9 and 10', title: 'Isengard', html: STORY.intro, buttons: [{ label: 'Begin', value: true, primary: true }, { label: 'Back to the battles', value: 'exit' }] });
        if (!S) return;
        if (v === 'exit') { env.exit(); return; }
        sound.start(); sound.play('hoom', 1);
        run(0).catch((e) => console.error(e));
      })();
    },
    stop() {
      L?.stop(); pointer?.destroy(); stage.onResize = null;
      if (S) clearPrompts();
      if (S?.resolve) { const r = S.resolve; S.resolve = null; r('abort'); }
      S = null;
    },
    togglePause,
    pause(on) { if (on && S && !S.paused && !S.over && !ui.cardOpen()) togglePause(); },
    key(e) {
      if (!S || S.phase > 1) return;
      const ids = ENTS.map((q) => q.id);
      if (e.key >= '1' && e.key <= '4') { S.sel = ids[+e.key - 1]; S.all = false; }
      if (e.key === 'a' || e.key === 'A') S.all = !S.all;
      const q = 'qwer'.indexOf(e.key.toLowerCase());
      if (e.key.length === 1 && q >= 0) useAbility(ids[q]);
    },
    debug: {
      state: () => S,
      step(n, dt) { for (let i = 0; i < n && S; i++) { update(dt); if (S) { S.shake = 0; fx.update(dt); } } },
      tap, order, useAbility, huorns, release, breakStaff, quench: (id) => quench(ent(id)), suggest: () => S && suggest(),
      channel(pts) { if (!S || !pts?.length) return false; if (!startChannel(pts[0][0], pts[0][1])) return false; for (const p of pts.slice(1)) S.drawing.pts.push(p); return finishChannel(); },
      select(id) { S.all = id === 'all'; if (id !== 'all') S.sel = id; },
      skip() { endPhase(); },
      buildDam() { for (const b of S.boulders) if (!b.placed) { const e = alive()[0]; e.carry = b; dropStone(e); } },
      digAll() { for (const ch of S.channels) { for (let i = ch.dug; i < ch.pts.length; i++) if (i >= ch.lip + 3) carve(ch.pts[i][0], ch.pts[i][1]); ch.dug = ch.pts.length; ch.progress = ch.pts.length; ch.done = true; } for (const e of S.ents) e.dig = null; },
      water() { const Wt = S.water; let inRing = 0, cells = 0, lake = 0; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, k = j * GW + i; if (rho(x, y) < 0.92) { inRing += Wt.W[k]; cells++; } else if (Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry) < 1) lake += Wt.W[k]; } return { inRing: Math.round(inRing), cells, lake: Math.round(lake), lit: S.fires.filter((f) => !f.out).map((f) => [f.kind, Math.round(f.x), Math.round(f.y), +depthAt(f.x, f.y).toFixed(2), Wt.base[cellOf(f.x, f.y)]]) }; },
    },
  };
}

/** A still picture for the menu. */
export function preview(cv) {
  const c = cv.getContext('2d'), k = cv.width / VW;
  const art = paintGround(0.5);
  c.setTransform(k, 0, 0, k, 0, 0);
  c.fillStyle = '#0a0a0b'; c.fillRect(0, 0, VW, 900);
  c.drawImage(art.cv, art.X0, art.Y0, art.cv.width / art.k, art.cv.height / art.k);
  c.strokeStyle = '#2f4d5c'; c.lineWidth = 32; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); RIVER.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  // the ring-wall, Orthanc and the Ents
  c.strokeStyle = '#3a393e'; c.lineWidth = 30; c.beginPath(); c.ellipse(RING.x, RING.y - 14, RING.rx, RING.ry, 0, Math.PI, TAU); c.stroke();
  c.strokeStyle = '#5e5d64'; c.lineWidth = 18; c.beginPath(); c.ellipse(RING.x, RING.y - 40, RING.rx, RING.ry, 0, 0, TAU); c.stroke();
  c.strokeStyle = '#45444a'; c.lineWidth = 30; c.beginPath(); c.ellipse(RING.x, RING.y - 14, RING.rx, RING.ry, 0, 0, Math.PI); c.stroke();
  c.globalCompositeOperation = 'lighter';
  for (const [x, y] of FORGES) drawGlow(c, x, y - 20, 80, '255,130,40', 0.6);
  for (const [x, y] of PITS) drawGlow(c, x, y - 10, 46, '255,120,40', 0.5);
  c.globalCompositeOperation = 'source-over';
  drawOrthanc(c, 0, 0.8);
  const R = rng(4);
  ENTS.forEach((e, i) => drawEnt(c, { ...e, x: 520 + i * 170, y: 820 + (i % 2) * 26, ph: R() * 6, fury: 30, swing: 0, moving: true, down: false }, 1.2, false));
  c.fillStyle = 'rgba(6,8,18,.25)'; c.fillRect(0, 0, VW, 900);
}
