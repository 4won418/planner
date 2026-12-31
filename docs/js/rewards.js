// Coins, level and garden items. Coins are worked out from the routine and goal records;
// the ledger keeps what was earned, so deleting a routine later never takes coins away.
import { okDate, ymd, today, parse, addDays, weekStart, weekEnd } from './dates.js';
import { dayRate, weeklyOn, weekCount } from './model.js';

export const GROUPS = [['dog', '강아지'], ['tree', '나무'], ['side', '왼쪽 자리'], ['yard', '앞마당'], ['path', '길']];
// box: left, top, width, height in % of the scene; z: what stands in front
export const ITEMS = [
  { id: 'sit', group: 'dog', name: '앉은 모습', price: 0, z: 7, box: [50.77, 48.249, 16.86, 27.209] },
  { id: 'scarf', group: 'dog', name: '파란 스카프', price: 150, z: 7, box: [50.305, 47.319, 17.791, 28.14] },
  { id: 'sleep', group: 'dog', name: '낮잠', price: 200, z: 7, box: [46.219, 57.019, 26.163, 18.14] },
  { id: 'tree', group: 'tree', name: '둥근 나무', price: 120, z: 4, box: [61.912, 41.293, 16.977, 25.465] },
  { id: 'blossom', group: 'tree', name: '벚나무', price: 250, z: 4, box: [58.64, 40.712, 18.721, 26.047] },
  { id: 'post', group: 'side', name: '우체통', price: 40, z: 4, box: [29.533, 51.321, 9.535, 13.837] },
  { id: 'bench', group: 'side', name: '벤치', price: 90, z: 4, box: [25.144, 50.772, 16.512, 14.186] },
  { id: 'flowers', group: 'yard', name: '꽃밭', price: 20, z: 6, box: [24.363, 59.305, 22.674, 13.953] },
  { id: 'pond', group: 'yard', name: '연못', price: 350, z: 5, box: [24.433, 59.951, 24.535, 12.907] },
  { id: 'path', group: 'path', name: '돌길', price: 60, z: 3, box: [38.26, 55.019, 21.279, 23.14] },
];
const WINDOW = [54.883, 44.727, 6.445, 7.227];
// The house grows with the level; win: where its lit window goes.
const HOUSES = [
  { from: 1, id: 'soil', win: WINDOW }, { from: 2, id: 'lawn', win: WINDOW }, { from: 4, id: 'house4', win: WINDOW },
  { from: 6, id: 'house6', win: [54.86, 42.43, 7.22, 8.09] }, { from: 8, id: 'house8', win: [55.27, 44.78, 6.445, 7.227] }, { from: 10, id: 'house10', win: [55.27, 44.78, 6.445, 7.227] },
];
export const houseOf = level => HOUSES.findLast(h => h.from <= level);
export const lightOf = level => ({ id: 'light', name: '켜진 창문', z: 2, box: houseOf(level).win });
export const itemOf = id => ITEMS.find(i => i.id === id);
export const owns = (g, id) => itemOf(id).price === 0 || g.owned.includes(id);

const FULL = 10, PART_MAX = 5, WEEK = 10, STREAK = 10, GOAL = 30, GOAL_DAYS = 7;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
// shortcut: one row per person, last write wins; two devices buying offline at once keep one purchase.
// 보리네, 사원이네: a last Hangul letter with a final consonant takes 이네.
export const gardenOf = name => { const c = name.normalize('NFC').charCodeAt(name.normalize('NFC').length - 1) - 0xAC00; return `${name}${c >= 0 && c < 11172 && c % 28 ? '이네' : '네'} 정원`; };
export function normGarden(id, d = {}) {
  const owned = [...new Set((Array.isArray(d.owned) ? d.owned : []).filter(x => itemOf(x)))];
  const placed = Object.fromEntries(Object.entries(obj(d.placed || { dog: 'sit' })).filter(([k, x]) => itemOf(x) && itemOf(x).group === k && owns({ owned }, x)));
  return {
    id, owned, placed, name: String(d.name || '').trim().slice(0, 10),
    ledger: Object.fromEntries(Object.entries(obj(d.ledger)).filter(([, n]) => Number(n) >= 0).map(([k, n]) => [k, Number(n)])),
    started: okDate(d.started) ? d.started : ymd(today()),
  };
}

export const dayCoins = ({ met, total }) => met === total ? FULL : Math.min(PART_MAX, Math.round(6 * met / total));

// Earned so far, keyed by day, 'w:' + Sunday, or 'g:' + goal id. Closed days and weeks only ever go up.
export function ledgerOf(g, routines, goals, now = today()) {
  const start = parse(g.started), t = ymd(now), live = {};
  for (let d = start; d <= now; d = addDays(d, 1)) {
    const r = dayRate(routines.filter(x => !weeklyOn(x, d)), d);
    if (r.total) live[ymd(d)] = dayCoins(r);
  }
  for (let s = weekEnd(start); weekStart(s) <= now; s = addDays(s, 7)) {
    const list = routines.filter(x => weeklyOn(x, s) && x.created <= ymd(s));
    if (list.length) live['w:' + ymd(s)] = Math.round(WEEK * list.filter(x => weekCount(x, s) >= weeklyOn(x, s)).length / list.length);
  }
  // sort holds the moment a goal was added; a goal made and ticked at once earns nothing.
  goals.forEach(x => { if (x.doneAt && x.doneAt >= g.started && x.doneAt >= ymd(addDays(new Date(x.sort), GOAL_DAYS))) live['g:' + x.id] = GOAL; });
  const closed = k => k.startsWith('g:') ? !goals.some(x => 'g:' + x.id === k) : k.replace('w:', '') < t;
  const out = Object.fromEntries(Object.entries(g.ledger).filter(([k]) => closed(k)));
  for (const [k, n] of Object.entries(live)) out[k] = closed(k) ? Math.max(out[k] || 0, n) : n;
  return out;
}

// Every seven full days in a row add a bonus; days with nothing due are skipped.
export function earned(ledger) {
  let run = 0, sum = 0;
  Object.keys(ledger).sort().forEach(k => {
    sum += ledger[k];
    if (!okDate(k)) return;
    run = ledger[k] === FULL ? run + 1 : 0;
    if (run && run % 7 === 0) sum += STREAK;
  });
  return sum;
}
export const spent = g => g.owned.reduce((n, id) => n + itemOf(id).price, 0);
export const balance = (g, ledger) => Math.max(0, earned(ledger) - spent(g));

// coins spent in all to reach level n: 0, 28, 84, 168, 280 … 1260; everything in the shop costs 1280
const levelFrom = n => 14 * n * (n - 1);
const TOP = HOUSES.at(-1).from; // shortcut: the last house is the last level, raise it when more items are sold
export function levelOf(total) {
  let level = 1;
  while (level < TOP && levelFrom(level + 1) <= total) level++;
  if (level === TOP) return { level, left: 0, rate: 1 };
  const from = levelFrom(level), to = levelFrom(level + 1);
  return { level, left: to - total, rate: (total - from) / (to - from) };
}
