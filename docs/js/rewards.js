// Coins, level and garden items. Coins are worked out from the routine and goal records;
// the ledger keeps what was earned, so deleting a routine later never takes coins away.
import { okDate, ymd, today, parse, addDays, weekStart, weekEnd } from './dates.js';
import { dayRate, weeklyOn, weekCount } from './model.js';

// What can be grown. In the garden each group is one place; in the aquarium everything bought can be in at once.
export const WORLDS = {
  garden: { name: '정원', first: { dog: 'sit' }, groups: [['dog', '강아지'], ['tree', '나무'], ['side', '왼쪽 자리'], ['yard', '앞마당'], ['path', '길']], words: { put: '정원에 놓기', buy: '사서 놓기', on: '놓음', off: '치우기' } },
  tank: { name: '어항', first: { nemo: 'nemo' }, groups: [['fish', '물고기'], ['friend', '바다 친구'], ['weed', '해초'], ['floor', '바닥'], ['octopus', '문어']], words: { put: '어항에 넣기', buy: '사서 넣기', on: '넣음', off: '빼기' } },
};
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
  { id: 'nemo', group: 'fish', name: '흰동가리', price: 0, z: 7, box: [43.98, 49.43, 13.86, 10.23] },
  { id: 'tang', group: 'fish', name: '블루탱', price: 150, z: 6, box: [15.91, 40.23, 12.73, 8.3] },
  { id: 'puffer', group: 'fish', name: '복어', price: 200, z: 6, box: [71.36, 36.82, 11.82, 10.11] },
  { id: 'school', group: 'friend', name: '노랑 물고기 떼', price: 120, z: 5, box: [57.27, 34.89, 12.73, 3.86] },
  { id: 'turtle', group: 'friend', name: '아기 거북', price: 250, z: 5, box: [29.77, 32.05, 15, 9.09] },
  { id: 'seaweed', group: 'weed', name: '해초', price: 40, z: 2, box: [14.2, 43.41, 14.66, 21.93] },
  { id: 'coral', group: 'weed', name: '산호', price: 90, z: 4, box: [73.98, 49.77, 11.02, 15.23] },
  { id: 'starfish', group: 'floor', name: '불가사리와 조개', price: 20, z: 8, box: [57.16, 65.34, 14.77, 9.09] },
  { id: 'seahorse', group: 'floor', name: '해마', price: 350, z: 6, box: [66.36, 49.89, 7.84, 12.73] },
  { id: 'octopus', group: 'octopus', name: '문어', price: 60, z: 7, box: [30.57, 60.23, 12.95, 12.84] },
];
const inWorld = (w, i) => WORLDS[w].groups.some(([k]) => k === i.group);
export const placeOf = i => inWorld('tank', i) ? i.id : i.group;
const WINDOW = [54.883, 44.727, 6.445, 7.227];
// The house grows with the level; win: where its lit window goes.
const HOUSES = [
  { from: 1, id: 'soil', win: WINDOW }, { from: 2, id: 'lawn', win: WINDOW }, { from: 4, id: 'house4', win: WINDOW },
  { from: 6, id: 'house6', win: [54.86, 42.43, 7.22, 8.09] }, { from: 8, id: 'house8', win: [55.27, 44.78, 6.445, 7.227] }, { from: 10, id: 'house10', win: [55.27, 44.78, 6.445, 7.227] },
];
export const houseOf = level => HOUSES.findLast(h => h.from <= level);
const baseOf = (w, level) => w === 'tank' ? 'tank' + houseOf(level).from : houseOf(level).id; // the reef grows at the same levels
// shown on a day with everything done
const lightOf = (w, level) => w === 'tank' ? { id: 'bubbles', name: '공기 방울', z: 8, box: [42.39, 26.7, 9.55, 19.89] } : { id: 'light', name: '켜진 창문', z: 2, box: houseOf(level).win };
export const sceneOf = (w, level, placed, done) => ({ base: baseOf(w, level), items: [...Object.values(placed).map(itemOf), ...(done ? [lightOf(w, level)] : [])] });
export const itemOf = id => ITEMS.find(i => i.id === id);
export const owns = (g, id) => itemOf(id).price === 0 || g.owned.includes(id);

const FULL = 10, PART_MAX = 5, WEEK = 10, STREAK = 10, GOAL = 30, GOAL_DAYS = 7;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
// shortcut: one row per person, last write wins; two devices buying offline at once keep one purchase.
// 보리네, 사원이네: a last Hangul letter with a final consonant takes 이네.
export const gardenOf = (name, w = 'garden') => { const c = name.normalize('NFC').charCodeAt(name.normalize('NFC').length - 1) - 0xAC00; return `${name}${c >= 0 && c < 11172 && c % 28 ? '이네' : '네'} ${WORLDS[w].name}`; };
function normBag(w, d) {
  const owned = [...new Set((Array.isArray(d.owned) ? d.owned : []).filter(x => itemOf(x) && inWorld(w, itemOf(x))))];
  const placed = Object.fromEntries(Object.entries(obj(d.placed || WORLDS[w].first)).filter(([k, x]) => itemOf(x) && inWorld(w, itemOf(x)) && placeOf(itemOf(x)) === k && owns({ owned }, x)));
  return { owned, placed };
}
export const worldOf = g => g.tank.on ? 'tank' : 'garden';
export const bagOf = g => g.tank.on ? g.tank : g; // what is owned and placed in the one shown now
export function normGarden(id, d = {}) {
  const tank = obj(d.tank);
  return {
    id, ...normBag('garden', d), tank: { on: tank.on === true, ...normBag('tank', tank) }, name: String(d.name || '').trim().slice(0, 10),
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
export const spent = bag => bag.owned.reduce((n, id) => n + itemOf(id).price, 0);
export const balance = (g, ledger) => Math.max(0, earned(ledger) - spent(g) - spent(g.tank)); // one purse for both

// coins spent in all to reach level n: 0, 28, 84, 168, 280 … 1260; everything in either shop costs 1280
const levelFrom = n => 14 * n * (n - 1);
const TOP = HOUSES.at(-1).from; // shortcut: the last house is the last level, raise it when more items are sold
export function levelOf(total) {
  let level = 1;
  while (level < TOP && levelFrom(level + 1) <= total) level++;
  if (level === TOP) return { level, left: 0, rate: 1 };
  const from = levelFrom(level), to = levelFrom(level + 1);
  return { level, left: to - total, rate: (total - from) / (to - from) };
}
