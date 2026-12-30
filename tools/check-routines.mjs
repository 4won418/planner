// node tools/check-routines.mjs — streak, daily rate and monthly rate rules.
import assert from 'node:assert';
import { normRoutine, withCount, streak, dayRate, monthRate, normGoal, withCurrent, toggleTaken, editRoutine } from '../docs/js/model.js';
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const now = D('2026-12-10'); // Thursday
const pill = normRoutine('a', { title: '약', created: '2026-12-07', log: { '2026-12-07': 1, '2026-12-08': 1, '2026-12-09': 1 } });
const water = normRoutine('b', { title: '물', target: 8, created: '2026-12-07', log: { '2026-12-08': 8, '2026-12-09': 5 } });
assert.equal(streak(pill, now), 3);                                    // today still open
assert.equal(streak(withCount(pill, now, 1), now), 4);
assert.equal(streak(water, now), 0);                                   // 5/8 yesterday breaks it
const wed = normRoutine('c', { days: [3], log: { '2026-12-09': 1, '2026-12-02': 1 } });
assert.equal(streak(wed, now), 2);                                     // off days are skipped
assert.deepEqual(dayRate([pill, water], D('2026-12-09')), { met: 1, total: 2 });
assert.deepEqual(dayRate([pill], D('2026-12-06')), { met: 0, total: 0 }); // before it existed
assert.deepEqual(monthRate([pill, water], D('2026-12-01'), now), { met: 4, total: 6 }); // open today not counted
assert.deepEqual(monthRate([withCount(pill, now, 1)], D('2026-12-01'), now), { met: 4, total: 4 });
const g = withCurrent(normGoal('g', { target: 2 }), 2);
assert.ok(g.doneAt); assert.equal(withCurrent(g, 1).doneAt, null);
// medicine twice a day: both slots needed; adding a slot later leaves past days as they were
const day = new Date(); day.setHours(0, 0, 0, 0); const past = new Date(day); past.setDate(past.getDate() - 1);
let omega = normRoutine('p', { kind: 'pill', slots: { morning: '08:00', night: '22:30' }, created: '2026-01-01' });
assert.equal(omega.target, 2);
omega = toggleTaken(omega, past, 'night');
assert.equal(dayRate([omega], past).met, 0);
omega = toggleTaken(omega, past, 'morning');
assert.equal(dayRate([omega], past).met, 1);
omega = editRoutine(omega, { slots: { morning: '08:00', noon: '13:00', night: '22:30' } });
assert.equal(omega.target, 3); assert.equal(dayRate([omega], past).met, 1);
omega = toggleTaken(toggleTaken(omega, day, 'morning'), day, 'night');
assert.equal(dayRate([omega], day).met, 0);
assert.deepEqual(toggleTaken(omega, day, 'night').taken[Object.keys(omega.taken).sort().pop()], ['morning']);
console.log('ok');
