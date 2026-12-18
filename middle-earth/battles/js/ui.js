// The HTML around the battlefield: story cards, short messages, the HUD and its prompts.
import { esc } from './core.js';

export const $ = (s, el = document) => el.querySelector(s);

let cardDone = null;

/**
 * A story card over the field. `html` is trusted markup written in the game files.
 * Resolves with the value of the button pressed (Enter presses the primary one).
 */
export function card({ kicker = '', title = '', html = '', buttons = [{ label: 'Continue', value: true, primary: true }] }) {
  const el = $('#card');
  $('.kicker', el).textContent = kicker;
  $('h2', el).textContent = title;
  $('.text', el).innerHTML = html;
  const box = $('.btns', el);
  box.innerHTML = buttons.map((b, i) => `<button type="button" data-i="${i}" class="${b.primary ? 'primary' : ''}">${esc(b.label)}</button>`).join('');
  el.hidden = false;
  cardDone?.(undefined);
  return new Promise((resolve) => {
    const finish = (v) => { el.hidden = true; box.onclick = null; removeEventListener('keydown', onKey, true); cardDone = null; resolve(v); };
    const onKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const i = Math.max(0, buttons.findIndex((b) => b.primary));
        e.preventDefault(); e.stopPropagation(); finish(buttons[i].value);
      }
    };
    box.onclick = (e) => { const b = e.target.closest('button'); if (b) finish(buttons[+b.dataset.i].value); };
    addEventListener('keydown', onKey, true);
    cardDone = finish;
    setTimeout(() => $('button.primary', box)?.focus(), 30);
  });
}
export const cardOpen = () => !$('#card').hidden || ($('#codex') ? !$('#codex').hidden : false);   // the codex counts: the battle waits while it is open
export function closeCard() { cardDone?.(undefined); }

/** A short message in the middle of the field. tone: '', 'gold' or 'red'. */
export function toast(text, ms = 2800, tone = '') {
  const box = $('#toasts');
  if ([...box.children].some((c) => c.textContent === text)) return;
  const t = document.createElement('div');
  t.className = `toast ${tone}`; t.textContent = text;
  box.appendChild(t);
  while (box.children.length > 2) box.firstChild.remove();
  setTimeout(() => t.remove(), ms);
}

/** Fill the HUD's top and bottom; the game keeps references to the elements it updates. */
export function hud(top, bottom = '') {
  $('#hud').hidden = false;
  $('#top').innerHTML = `${top}<div class="chipset"><button class="iconbtn" id="b-sound" type="button" aria-label="Sound on">♪</button><button class="iconbtn" id="b-pause" type="button" aria-label="Pause">❚❚</button></div>`;
  $('#bottom').innerHTML = bottom;
  $('#prompts').innerHTML = '';
}
export function hideHud() { $('#hud').hidden = true; $('#top').innerHTML = ''; $('#bottom').innerHTML = ''; $('#prompts').innerHTML = ''; $('#toasts').innerHTML = ''; }

/** Show or hide a big prompt button above the bottom row. Returns the button. */
export function prompt(id, label, sub, onClick, tone = '') {
  let b = document.getElementById(`pr-${id}`);
  if (!label) { b?.remove(); return null; }
  if (!b) {
    b = document.createElement('button');
    b.type = 'button'; b.id = `pr-${id}`;
    $('#prompts').appendChild(b);
  }
  b.className = `prompt ${tone}`;
  const html = `${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
  if (b.dataset.html !== html) { b.innerHTML = html; b.dataset.html = html; }
  b.onclick = onClick;
  return b;
}

/** Set text if it changed (cheap to call every frame). */
export function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }
export function setBar(el, frac) { if (!el) return; const w = `${Math.round(Math.max(0, Math.min(1, frac)) * 100)}%`; if (el.style.width !== w) el.style.width = w; }
