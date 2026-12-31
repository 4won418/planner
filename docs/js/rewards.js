// Coins, level and garden items. Coins are worked out from the routine and goal records;
// the ledger keeps what was earned, so deleting a routine later never takes coins away.
import { okDate, ymd, today, parse, addDays, weekStart, weekEnd } from './dates.js';
import { dayRate, weeklyOn, weekCount } from './model.js';

// What can be grown. In the garden things of one place take turns (place, else the group); in the aquarium everything can be in at once but its moods.
export const WORLDS = {
  garden: { name: '정원', step: 14, first: {}, groups: [['tree', '나무'], ['side', '왼쪽 자리'], ['yard', '앞마당'], ['corner', '오른쪽 자리'], ['deco', '장식'], ['mood', '분위기']], words: { put: '정원에 놓기', buy: '사서 놓기', on: '놓음', off: '치우기' } },
  tank: { name: '어항', step: 14, first: { nemo: 'nemo' }, groups: [['fish', '물고기'], ['friend', '바다 친구'], ['weed', '해초'], ['floor', '바닥'], ['octopus', '문어'], ['light', '분위기']], words: { put: '어항에 넣기', buy: '사서 넣기', on: '넣음', off: '빼기' } },
};
// box: left, top, width, height in % of the scene; z: what stands in front, the dog is 4; without a box it changes the whole scene
export const ITEMS = [
  { id: 'tree', group: 'tree', place: 'tree', name: '둥근 나무', price: 120, z: 3, box: [61.912, 41.293, 16.977, 25.465] },
  { id: 'blossom', group: 'tree', place: 'blossom', name: '벚나무', price: 250, z: 2, box: [24.6, 33.5, 18.721, 26.047] },
  { id: 'bench', group: 'side', name: '벤치', price: 90, z: 3, box: [25.144, 50.772, 16.512, 14.186] },
  { id: 'kennel', group: 'side', name: '개집', price: 150, z: 3, box: [25.9, 52.2, 11.2, 13.9] },
  { id: 'swing', group: 'side', name: '그네', price: 180, z: 3, box: [25.5, 50.1, 14, 14.5] },
  { id: 'flowers', group: 'yard', name: '꽃밭', price: 20, z: 6, box: [24.363, 59.305, 22.674, 13.953] },
  { id: 'picnic', group: 'yard', name: '피크닉 돗자리', price: 100, z: 3, box: [29, 64.1, 17, 9] },
  { id: 'fount', group: 'yard', name: '분수', price: 300, z: 6, box: [27.5, 58.2, 14, 15.4] },
  { id: 'pond', group: 'yard', name: '연못', price: 350, z: 5, box: [24.433, 59.951, 24.535, 12.907] },
  { id: 'sun', group: 'corner', name: '해바라기', price: 30, z: 5, box: [64.8, 62.6, 9.4, 8.5] },
  { id: 'post', group: 'corner', name: '우체통', price: 40, z: 5, box: [64.3, 56.2, 9.535, 13.837] },
  { id: 'snowman', group: 'corner', name: '눈사람', price: 120, z: 5, box: [64, 62.7, 9.9, 9.9] },
  { id: 'path', group: 'deco', place: 'path', name: '돌길', price: 60, z: 2, box: [38.26, 55.019, 21.279, 23.14] },
  { id: 'butter', group: 'deco', place: 'butter', name: '나비', price: 60, z: 7, box: [64, 34.5, 7, 3.5] },
  { id: 'fence', group: 'deco', place: 'fence', name: '울타리', price: 70, z: 1, box: [26, 54.2, 47.3, 5] },
  { id: 'lamp', group: 'deco', place: 'lamp', name: '가로등', price: 80, z: 3, box: [39.5, 47.2, 4.9, 15.8] },
  { id: 'balloon', group: 'deco', place: 'balloon', name: '열기구', price: 200, z: 1, box: [28.5, 17.4, 8, 13.6] },
  { id: 'red', group: 'mood', place: 'roof', name: '빨간 지붕', price: 250 },
  { id: 'sunset', group: 'mood', place: 'sky', sky: 'sunset', name: '노을', price: 300 },
  { id: 'autumn', group: 'mood', place: 'season', name: '가을', price: 400 },
  { id: 'snow', group: 'mood', place: 'season', name: '눈 오는 날', price: 400 },
  { id: 'night', group: 'mood', place: 'sky', sky: 'night', name: '밤', price: 500 },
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
  { id: 'pinksand', group: 'light', place: 'sand', name: '분홍 모래', price: 200 },
  { id: 'aqua', group: 'light', place: 'water', name: '맑은 청록', price: 250 },
  { id: 'deep', group: 'light', place: 'water', name: '깊은 바다', price: 250 },
  { id: 'violet', group: 'light', place: 'water', name: '보랏빛 물', price: 250 },
  { id: 'dusk', group: 'light', place: 'sky', sky: 'sunset', name: '노을', price: 300 },
  { id: 'moon', group: 'light', place: 'sky', sky: 'night', name: '밤', price: 500 },
];
const inWorld = (w, i) => WORLDS[w].groups.some(([k]) => k === i.group);
export const placeOf = i => i.place || (inWorld('tank', i) ? i.id : i.group);
const WINDOW = [54.883, 44.727, 6.445, 7.227];
// The house and the reef grow with the level; win: where the lit window goes, garden and tank: what is new there.
const HOUSES = [
  { from: 1, id: 'soil', win: WINDOW }, { from: 2, id: 'lawn', win: WINDOW, stays: true, garden: '잔디밭', tank: '물풀' }, { from: 4, id: 'house4', win: WINDOW, garden: '파란 차양', tank: '바위' },
  { from: 6, id: 'house6', win: [54.86, 42.43, 7.22, 8.09], attic: [49.4, 36.4], garden: '다락방', tank: '바위 문' }, { from: 8, id: 'house8', win: [55.27, 44.78, 6.445, 7.227], attic: [49.8, 33.7], stays: true, garden: '발코니', tank: '산호 문' }, { from: 10, id: 'house10', win: [55.27, 44.78, 6.445, 7.227], attic: [49.8, 33.7], garden: '파란 지붕 탑', tank: '알록달록 산호 문' },
];
export const houseOf = level => HOUSES.findLast(h => h.from <= level);
// what a level up added and still shows; one purchase can pass several levels
export const grownOf = (w, from, to) => HOUSES.filter(h => h.from > from && h.from <= to && (h === houseOf(to) || (h.stays && w === 'garden'))).map(h => h[w]);
const baseOf = (w, level) => w === 'tank' ? 'tank' + houseOf(level).from : houseOf(level).id; // the reef grows at the same levels
// shown on a day with everything done
const lightOf = (w, level) => w === 'tank' ? { id: 'bubbles', name: '공기 방울', z: 8, box: [42.39, 26.7, 9.55, 19.89] } : { id: 'light', name: '켜진 창문', z: 2, box: houseOf(level).win };
// layers: pictures over the base; at night the windows are lit too
export const sceneOf = (w, level, placed, done) => ({
  base: baseOf(w, level), items: [...Object.values(placed).map(itemOf), ...(done || placed.sky === 'night' ? [lightOf(w, level)] : [])],
  layers: w === 'tank' ? [placed.sand, placed.water].filter(Boolean) : [placed.season, placed.roof].filter(Boolean).map(k => `${k}-${level < 2 ? 'lawn' : houseOf(level).id}`),
});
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

// coins spent to reach level n: 0, 28, 84, 168, 280 … 1260 of 4070 in the garden shop and 3030 in the aquarium
const levelFrom = (w, n) => WORLDS[w].step * n * (n - 1);
const TOP = HOUSES.at(-1).from; // shortcut: the last house is the last level, raise it when more items are sold
export function levelOf(w, total) {
  let level = 1;
  while (level < TOP && levelFrom(w, level + 1) <= total) level++;
  if (level === TOP) return { level, left: 0, rate: 1 };
  const from = levelFrom(w, level), to = levelFrom(w, level + 1);
  return { level, left: to - total, rate: (total - from) / (to - from) };
}
