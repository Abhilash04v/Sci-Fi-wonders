// Wires the page together: the menu, the two battles, difficulty, pause and sound.
import { Stage } from './core.js';
import { Sound } from './audio.js';
import * as ui from './ui.js';
import { openCodex, hideLore, ENTRIES } from './codex.js';
import * as helmsDeep from './helms-deep.js';
import * as isengard from './isengard.js';

const GAMES = { 'helms-deep': helmsDeep, isengard };
const stage = new Stage(document.getElementById('cv'));
const sound = new Sound();
let game = null;
let difficulty = 'rider';
try { difficulty = localStorage.getItem('battles-difficulty') || 'rider'; } catch { /* storage may be blocked */ }

function setDifficulty(d) {
  difficulty = d;
  for (const b of document.querySelectorAll('[data-diff]')) b.setAttribute('aria-pressed', String(b.dataset.diff === d));
  try { localStorage.setItem('battles-difficulty', d); } catch { /* ignore */ }
}

function stopGame() {
  game?.stop();
  game = null;
  sound.stopAll();
  ui.closeCard();
  ui.hideHud();
  hideLore();
}

function showMenu() {
  stopGame();
  ui.$('#menu').hidden = false;
  for (const c of document.querySelectorAll('canvas[data-preview]')) {
    try { GAMES[c.dataset.preview]?.preview(c); } catch (e) { console.error(e); }
  }
}

function startGame(id) {
  stopGame();
  ui.$('#menu').hidden = true;
  game = GAMES[id].create({
    stage, sound, ui, difficulty,
    exit: () => go(''),
    next: (n) => go(n),
  });
  window.__battle = game;               // a handle for testing from the console
  game.start();
}

function go(id) {
  if (location.hash.slice(1) === id) route();
  else location.hash = id;              // hashchange calls route()
}

function route() {
  const id = location.hash.slice(1);
  if (GAMES[id]) startGame(id); else showMenu();
}

// menu
ui.$('#menu').addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) { sound.start(); go(g.dataset.go); return; }
  const d = e.target.closest('[data-diff]');
  if (d) setDifficulty(d.dataset.diff);
  if (e.target.closest('[data-codex]')) openCodex();
});
setDifficulty(difficulty);
// shown on its own (in a viewer's frame), the page has no atlas beside it to go back to
if (window.top !== window) ui.$('#menu a.back')?.remove();
for (const b of document.querySelectorAll('[data-codex]')) b.textContent = `Open the codex: ${ENTRIES.length} entries on the people, places, words and history`;

// the HUD's own buttons
ui.$('#top').addEventListener('click', (e) => {
  if (e.target.closest('#b-pause')) game?.togglePause();
  if (e.target.closest('#b-sound')) {
    sound.start();
    sound.setOn(!sound.on);
    e.target.closest('#b-sound').textContent = sound.on ? '♪' : '×';
    e.target.closest('#b-sound').setAttribute('aria-label', sound.on ? 'Sound on' : 'Sound off');
  }
});

addEventListener('keydown', (e) => {
  if (!game || ui.cardOpen()) return;
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') { e.preventDefault(); game.togglePause(); return; }
  game.key?.(e);
});
// sound may only begin after the first touch or key
const wake = () => sound.start();
addEventListener('pointerdown', wake, { once: true });
addEventListener('keydown', wake, { once: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) game?.pause?.(true); });

addEventListener('hashchange', route);
route();
