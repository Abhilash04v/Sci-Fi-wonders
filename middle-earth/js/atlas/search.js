// Find a feature by any of its names, in any of its languages, with or without the accents:
// "barad dur", "Lugburz" and "dark tower" all find Barad-dûr.

export const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export class Search {
  constructor(features) {
    this.entries = [];
    for (const f of features) {
      const names = [f.name, ...(f.names ?? []).flatMap((n) => [n.name, n.meaning].filter(Boolean)), ...(f.aka ?? [])];
      for (const h of f.history ?? []) if (h.name) names.push(h.name);
      this.entries.push({ f, names: [...new Set(names)].map((n) => ({ raw: n, key: fold(n) })), kind: fold(f.kindLabel ?? f.kind ?? '') });
    }
  }

  find(query, limit = 8) {
    const q = fold(query);
    if (!q) return [];
    const words = q.split(' ');
    const out = [];
    for (const e of this.entries) {
      let best = 0, via = null;
      for (const n of e.names) {
        let s = 0;
        if (n.key === q) s = 100;
        else if (n.key.startsWith(q)) s = 80;
        else if (n.key.split(' ').some((w) => w.startsWith(q))) s = 65;
        else if (n.key.includes(q)) s = 50;
        else if (words.length > 1 && words.every((w) => n.key.includes(w))) s = 45;
        else if (subsequence(q.replace(/ /g, ''), n.key.replace(/ /g, ''))) s = 20;
        if (s > best) { best = s; via = n.raw; }
      }
      if (!best && e.kind.startsWith(q)) best = 10;
      if (best) out.push({ f: e.f, score: best + (6 - (e.f.rank ?? 4)) + (e.f.type === 'place' ? 1 : 0), via: via !== e.f.name ? via : null });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, limit);
  }
}

function subsequence(q, s) {
  if (q.length < 3) return false;
  let i = 0;
  for (const ch of s) if (ch === q[i] && ++i === q.length) return true;
  return false;
}
