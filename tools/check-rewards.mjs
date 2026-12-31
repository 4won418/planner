// node tools/check-rewards.mjs — coins, streak bonus, level and pace rules.
import assert from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { normRoutine, normGoal } from '../docs/js/model.js';
import { POSES, timeline } from '../docs/js/dog.js';
import { ITEMS, WORLDS, bagOf, sceneOf, gardenOf, normGarden, dayCoins, ledgerOf, earned, spent, balance, levelOf, houseOf, grownOf, placeOf } from '../docs/js/rewards.js';
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const pad = n => String(n).padStart(2, '0'), jan = n => `2027-01-${pad(n)}`;
assert.deepEqual([[4, 4], [3, 4], [2, 4], [0, 4], [9, 10]].map(([met, total]) => dayCoins({ met, total })), [10, 5, 3, 0, 5]);
assert.deepEqual(['사원', '보리', '민준', '별', '4WON', '준'.normalize('NFD')].map(n => gardenOf(n)), ['사원이네 정원', '보리네 정원', '민준이네 정원', '별이네 정원', '4WON네 정원', `${'준'.normalize('NFD')}이네 정원`]);
const G = normGarden('g', { started: jan(4) }); // a Monday
const four = done => ['a', 'b', 'c', 'd'].map((id, i) => normRoutine(id, { created: jan(4), log: Object.fromEntries(Object.entries(done).filter(([, n]) => i < n).map(([k]) => [k, 1])) }));
const sum = (rs, gs, now, g = G) => earned(ledgerOf(g, rs, gs, D(now)));
const full = Object.fromEntries([4, 5, 6, 7, 8, 9, 10].map(n => [jan(n), 4]));
assert.equal(sum(four(full), [], jan(5)), 20);            // cheapest item after two full days
assert.equal(sum(four(full), [], jan(10)), 80);           // seven in a row: +10
const usual = { [jan(4)]: 4, [jan(5)]: 3, [jan(6)]: 3 };
assert.equal(sum(four(usual), [], jan(6)), 20);           // or three ordinary days
assert.equal(Math.min(...ITEMS.filter(i => i.price).map(i => i.price)), 20);
// three times a week: ten once reached, nothing before, never more than ten a week
const gym = (id, days) => normRoutine(id, { weekly: 3, created: jan(4), log: Object.fromEntries(days.map(n => [jan(n), 1])) });
assert.equal(sum([gym('x', [4, 6])], [], jan(8)), 0);
assert.equal(sum([gym('x', [4, 6, 8, 9])], [], jan(9)), 10);
assert.equal(sum([gym('x', [4, 6, 8]), gym('y', [4])], [], jan(9)), 5);
// deleting a routine keeps closed days, unticking today takes today's coins back
const saved = normGarden('g', { ...G, ledger: ledgerOf(G, four(full), [], D(jan(6))) });
assert.equal(sum([], [], jan(7), saved), 30);
assert.equal(sum(four({ [jan(4)]: 4, [jan(5)]: 4 }), [], jan(6), saved), 20);
// goals: seven days on the list first; undoing takes it back, deleting an achieved one does not
const goal = (add, done) => normGoal('z', { sort: +D(add), doneAt: done });
assert.equal(sum([], [goal(jan(4), jan(5))], jan(20)), 0);
assert.equal(sum([], [goal(jan(4), jan(11))], jan(20)), 30);
const won = normGarden('g', { ...G, ledger: { 'g:z': 30 } });
assert.equal(sum([], [goal(jan(4), null)], jan(20), won), 0); assert.equal(sum([], [], jan(20), won), 30);
// spending lowers the balance and raises the level; items not owned cannot stay placed
const bought = normGarden('g', { ...won, owned: ['flowers', 'nope'], placed: { yard: 'flowers', tree: 'tree', dog: 'sit' } }); // dog: sold until v58, now always there
assert.equal(balance(bought, bought.ledger), 10); assert.equal(spent(won), 0); assert.equal(spent(bought), 20);
assert.deepEqual(bought.placed, { yard: 'flowers' });
assert.deepEqual([0, 27, 28, 84, 1259, 9999].map(n => levelOf('tank', n).level), [1, 1, 2, 3, 9, 10]);
assert.deepEqual(levelOf('tank', 42), { level: 2, left: 42, rate: .25 });
// buying everything reaches the last level, in the garden and in the aquarium
for (const [k, w] of Object.entries(WORLDS)) assert.deepEqual(levelOf(k, ITEMS.filter(i => w.groups.some(([k]) => k === i.group)).reduce((n, i) => n + i.price, 0)), { level: 10, left: 0, rate: 1 });
// the aquarium: a new one starts with one fish, everything owned can be in at once, garden items cannot; one purse, two levels
assert.deepEqual(G.tank, { on: false, owned: [], placed: { nemo: 'nemo' } }); assert.equal(bagOf(G), G);
const both = normGarden('g', { ...bought, ledger: { 'g:z': 200 }, tank: { on: true, owned: ['starfish', 'octopus', 'tree'], placed: { starfish: 'starfish', octopus: 'octopus', tang: 'tang', tree: 'tree' } } });
assert.deepEqual(both.tank, { on: true, owned: ['starfish', 'octopus'], placed: { starfish: 'starfish', octopus: 'octopus' } });
assert.deepEqual([balance(both, both.ledger), spent(both), spent(bagOf(both))], [100, 20, 80]); assert.deepEqual(normGarden('g', both), both);
assert.deepEqual([1, 3, 10].map(n => sceneOf('tank', n, both.tank.placed, n === 10)).map(s => [s.base, s.items.length]), [['tank1', 2], ['tank2', 2], ['tank10', 3]]);
assert.equal(gardenOf('사원', 'tank'), '사원이네 어항');
// the garden name: trimmed, at most ten characters, empty when never set
assert.deepEqual([undefined, null, ' 보리 ', '가나다라마바사아자차카'].map(name => normGarden('g', { name }).name), ['', '', '보리', '가나다라마바사아자차']);
// the house changes at 2, 4, 6, 8 and 10 and stays after that
assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 25].map(n => houseOf(n).id), ['soil', 'lawn', 'lawn', 'house4', 'house4', 'house6', 'house6', 'house8', 'house8', 'house10', 'house10']);
// the dog: ends where it starts, every moment has one pose that is drawn, offsets only go up
const { ms, move, show } = timeline(); assert.notDeepEqual(timeline('swing').move, move);
assert.equal(move.at(-1).transform, move[0].transform); assert.ok(ms > 30000 && show.every(([o, p], i) => POSES.includes(p) && (!i || o > show[i - 1][0]) && o < 1)); assert.deepEqual(new Set(show.map(s => s[1])).size, POSES.length);
// level up: even levels change the picture and say what is new
for (const w of Object.keys(WORLDS)) for (let n = 1; n < 10; n++) assert.equal(!!grownOf(w, n, n + 1).length, sceneOf(w, n, {}).base !== sceneOf(w, n + 1, {}).base);
assert.deepEqual([grownOf('garden', 1, 5), grownOf('garden', 3, 6), grownOf('garden', 7, 10), grownOf('tank', 1, 5)], [['잔디밭', '파란 차양'], ['다락방'], ['발코니', '파란 지붕 탑'], ['바위']]);
// the garden: two trees and every decoration stand together, one thing per spot, a season and a sky and a roof at once
const all = ITEMS.filter(i => WORLDS.garden.groups.some(([k]) => k === i.group)), owned = all.map(i => i.id), spots = new Set(all.map(placeOf));
assert.deepEqual([all.length, spots.size], [22, 13]);
const rich = normGarden('g', { owned, placed: { tree: 'tree', blossom: 'blossom', lamp: 'lamp', yard: 'pond', side: 'flowers', season: 'snow', sky: 'night', roof: 'red' } });
assert.deepEqual(rich.placed, { tree: 'tree', blossom: 'blossom', lamp: 'lamp', yard: 'pond', season: 'snow', sky: 'night', roof: 'red' });
const look = sceneOf('garden', 7, rich.placed, false); assert.deepEqual(look.layers, ['snow-house6', 'red-house6']); assert.equal(look.items.at(-1).id, 'light');
// the aquarium: one water, one sand and one light at a time, over any reef
const sea = normGarden('g', { tank: { on: true, owned: ['aqua', 'violet', 'pinksand', 'moon', 'night'], placed: { nemo: 'nemo', water: 'violet', sand: 'pinksand', sky: 'moon', aqua: 'aqua' } } }).tank;
assert.deepEqual(sea.placed, { nemo: 'nemo', water: 'violet', sand: 'pinksand', sky: 'moon' }); assert.deepEqual(sceneOf('tank', 5, sea.placed, false).layers, ['pinksand', 'violet']); assert.equal(sceneOf('tank', 5, sea.placed, false).items.length, 4);
const files = new Set(readdirSync(new URL('../docs/garden/', import.meta.url))), need = [...ITEMS.filter(i => i.price).map(i => i.id + '-thumb'), ...ITEMS.filter(i => i.box).map(i => i.id), 'stars', 'stars-tank', 'pinksand', 'aqua', 'deep', 'violet', 'tree-autumn', 'tree-snow'];
for (let n = 1; n <= 10; n++) for (const season of ['autumn', 'snow']) need.push(...sceneOf('garden', n, { season, roof: 'red' }).layers);
assert.deepEqual(need.filter(n => !files.has(n + '.webp')), []);
const sw = readFileSync(new URL('../docs/sw.js', import.meta.url), 'utf8'); assert.deepEqual([...files].filter(f => !sw.includes(`'garden/${f}'`)), []);
console.log('ok');
