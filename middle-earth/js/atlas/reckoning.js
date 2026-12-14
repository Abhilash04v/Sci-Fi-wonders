// Dates across the Ages, laid end to end on one number line so they can be compared.
//
// Write dates as strings: 'SA 1600', 'TA 2002', 'TA 3019-03-25', 'FA 1'.
// The Tale of Years gives the days of the War of the Ring in Shire Reckoning, under our month names: every
// month has thirty days, so there is a 29 and a 30 February (the Entmoot begins on the 30th). The few days
// that stand outside the Shire's months (Yule, the Lithedays) are left out, making a year of 360 days.
// The Second Age lasted 3441 years and the Third Age 3021; the number line counts from SA 1.

const AGE_START = { SA: 0, TA: 3441, FA: 3441 + 3021 };
const AGE_NAME = { SA: 'Second Age', TA: 'Third Age', FA: 'Fourth Age' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_DAYS = Array(12).fill(30);
/** Days in a year on this number line: twelve Shire months of thirty days. */
export const DAYS_PER_YEAR = 360;
const DAY_BEFORE = MONTH_DAYS.reduce((acc, d, i) => (acc.push(i ? acc[i - 1] + MONTH_DAYS[i - 1] : 0), acc), []);

export const BEGINNING = -Infinity, END = Infinity;

/** 'TA 3019-03-25' → a number. Numbers pass straight through; null and '' mean "no limit". */
export function reckon(when, fallback = null) {
  if (when === null || when === undefined || when === '') return fallback;
  if (typeof when === 'number') return when;
  const m = /^\s*(SA|TA|FA)\s+(\d+)(?:-(\d\d)(?:-(\d\d))?)?\s*$/i.exec(when);
  if (!m) throw new Error(`Unreadable date: ${when}`);
  const age = m[1].toUpperCase(), year = +m[2];
  let frac = 0;
  if (m[3]) {
    const mo = +m[3] - 1, day = m[4] ? +m[4] : 1;
    frac = (DAY_BEFORE[mo] + day - 1) / DAYS_PER_YEAR;
  }
  return AGE_START[age] + year + frac;
}

/** The age, year, and (if the date has one) month and day of a number on the line. */
export function parts(t) {
  const age = t > AGE_START.FA ? 'FA' : t > AGE_START.TA ? 'TA' : 'SA';
  const rel = t - AGE_START[age];
  const year = Math.floor(rel + 1e-9);
  const doy = Math.round((rel - year) * DAYS_PER_YEAR);
  let month = null, day = null;
  if (doy > 0) {
    month = DAY_BEFORE.findLastIndex((d) => d <= doy);
    day = doy - DAY_BEFORE[month] + 1;
  }
  return { age, ageName: AGE_NAME[age], year, month, day };
}

/** 'TA 3019, 25 March'. Pass { long: true } for 'Third Age 3019, 25 March'. */
export function format(t, { long = false, circa = false } = {}) {
  const p = parts(t);
  let s = `${long ? p.ageName : p.age} ${circa ? 'c. ' : ''}${p.year}`;
  if (p.month !== null) s += `, ${p.day} ${MONTHS[p.month]}`;
  return s;
}

/** True if t falls inside { from, to } (either end may be missing: no limit that way). */
export function within(span, t) {
  return reckon(span.from, BEGINNING) <= t && t < reckon(span.to, END);
}

/**
 * The entry of a history list that holds at time t, or null.
 * A history is a list of { from, to, ...anything } in any order; later entries win ties.
 */
export function stateAt(history, t) {
  if (!history?.length) return null;
  let hit = null;
  for (const h of history) if (within(h, t)) hit = h;
  return hit;
}

/** A number on the line back to the written form reckon() reads: 'TA 3019-03-25'. For links. */
export function stamp(t) {
  const p = parts(t);
  if (p.month === null) return `${p.age} ${p.year}`;
  return `${p.age} ${p.year}-${String(p.month + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}
