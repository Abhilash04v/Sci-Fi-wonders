// Small ink glyphs for the kinds of things on the map, drawn on a 20×20 grid.
// Add a kind here and it can be used by any region.

const S = (d, extra = '') => `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="${d}" ${extra}/></svg>`;

export const ICONS = {
  fortress: S('M4 18V8l2-1V5h2v2h4V5h2v2l2 1v10ZM8.5 18v-4h3v4'),
  tower:    S('M7 18 8 6 7 5V2h1.5v1.5h1V2h1v1.5h1V2H13v3l-1 1 1 12ZM9 9h2v2H9z'),
  gate:     S('M2 18V6h3v3h2V6h6v3h2V6h3v12h-6v-5a2 2 0 0 0-4 0v5Z'),
  city:     S('M3 18v-6l3-2V6l2-2 2 2v-4l2 4v4l3 2v6ZM9 18v-3h2v3'),
  ruin:     S('M3 18v-2h14v2ZM5 16V8l2-1v9M11 16v-5l2 1v4M14 16V9l1.5 1V16', 'fill="none" stroke="currentColor" stroke-width="1.6"'),
  mountain: S('M1 17 7.5 6l3 5 2-3 6.5 9Z'),
  volcano:  S('M2 18 7 9h6l5 9ZM8 8c-1-2 0-4 2-5 0 2 2 2 2 4M10 3c1-1 3-1 3 1', 'stroke="currentColor" stroke-width="0.9"'),
  pass:     S('M1 17 6 6l4 7 4-7 5 11Z M8.6 17l1.4-3 1.4 3'),
  vale:     S('M2 4c0 9 3 12 8 12s8-3 8-12', 'fill="none" stroke="currentColor" stroke-width="2"'),
  plain:    S('M2 12h16M4 15h12M6 9h8', 'fill="none" stroke="currentColor" stroke-width="1.6"'),
  water:    S('M2 8c3-2 5 2 8 0s5-2 8 0M2 13c3-2 5 2 8 0s5-2 8 0', 'fill="none" stroke="currentColor" stroke-width="1.7"'),
  river:    S('M4 2c4 3-3 6 2 9s-2 5 3 7', 'fill="none" stroke="currentColor" stroke-width="2"'),
  road:     S('M7 18 9 2M13 18 11 2M10 5v2M10 10v2M10 15v2', 'fill="none" stroke="currentColor" stroke-width="1.4"'),
  lair:     S('M10 2v16M2 10h16M4 4l12 12M16 4 4 16M10 5a5 5 0 1 1-.01 0M10 8a2 2 0 1 1-.01 0', 'fill="none" stroke="currentColor" stroke-width="1.1"'),
  camp:     S('M2 17 10 4l8 13ZM10 17l-2.5-5h5Z'),
  forge:    S('M2 7h12l4-2v3l-4 2v2H9v3h3v2H5v-2h3v-3H5Z'),
  battle:   S('M3 3l7 7M17 3l-7 7M7 12l-4 4M13 12l4 4M2.5 15.5l2 2M17.5 15.5l-2 2M5 2l-2 2M15 2l2 2', 'fill="none" stroke="currentColor" stroke-width="1.8"'),
  stair:    S('M3 18v-3h3v-3h3V9h3V6h3V3h2v15Z'),
  statue:   S('M8 4a2 2 0 1 1 4 0 2 2 0 0 1-4 0ZM7 7h6l1 6h-2v5H8v-5H6Z'),
  eye:      S('M1 10c3-5 15-5 18 0-3 5-15 5-18 0ZM10 7a3 3 0 1 0 .01 0', 'fill-rule="evenodd"'),
  fields:   S('M2 6h16M2 10h16M2 14h16M6 3v14M14 3v14', 'fill="none" stroke="currentColor" stroke-width="1.2"'),
  detail:   S('M10 3l2.2 4.8L17 10l-4.8 2.2L10 17l-2.2-4.8L3 10l4.8-2.2Z'),
  event:    S('M10 2a8 8 0 1 0 .01 0ZM10 6a4 4 0 1 0 .01 0', 'fill-rule="evenodd"'),
  pointer:  S('M3 10h11M10 5l5 5-5 5', 'fill="none" stroke="currentColor" stroke-width="2"'),
  spot:     S('M10 2a6 6 0 0 1 6 6c0 5-6 10-6 10S4 13 4 8a6 6 0 0 1 6-6Zm0 3.5a2.5 2.5 0 1 0 .01 0Z', 'fill-rule="evenodd"'),
  hole:     S('M10 2a8 8 0 1 0 .01 0Zm0 2.4a5.6 5.6 0 1 1-.01 0ZM10 9.1a.9.9 0 1 0 .01 0Z', 'fill-rule="evenodd"'),
  inn:      S('M2 9 9 3l7 6v9H2ZM7 18v-5h4v5ZM15 6h4v4h-4Z'),
  house:    S('M2 10 10 3l8 7h-2v8H4v-8Z'),
  bridge:   S('M1 8h18v3c-2 0-3 2-3 6h-2a4 4 0 0 0-8 0H4c0-4-1-6-3-6Z'),
  tree:     S('M10 2c4 0 6.5 3 6.5 6.2S13.6 13 11 13v5H9v-5c-2.6 0-5.5-1.6-5.5-4.8S6 2 10 2Z'),
  cave:     S('M1 18C1 9 5 3 10 3s9 6 9 15ZM6 18c0-5 2-8 4-8s4 3 4 8ZM14.5 7.5l1-1M5 8 4 7', 'fill-rule="evenodd"'),
  walker:   S('M10 2a2.5 2.5 0 1 1-.01 0ZM8 7h4l1 5h-2l1 6h-2l-1-4-1 4H6l1-6H5Z'),
};

/** The glyph for a kind, falling back to a plain diamond. */
export const icon = (kind) => ICONS[kind] ?? ICONS.detail;
