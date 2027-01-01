// node tools/check-routines.mjs — streak, daily rate and monthly rate rules.
import assert from 'node:assert';
import { normRoutine, withCount, streak, dayRate, monthRate, normGoal, withCurrent, toggleTaken, editRoutine, weekCount, isOn } from '../docs/js/model.js';
import { SUPPLEMENTS, findSupplement, searchSupplements } from '../docs/js/supplements.js';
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
// three times a week, any days; weeks run Monday to Sunday (Thursday 12-10 is now)
const logOf = (...ds) => Object.fromEntries(ds.map(d => ['2026-' + d, 1]));
const gym = normRoutine('w', { title: '운동', weekly: 3, created: '2026-11-01', log: logOf('11-23', '11-24', '11-25', '11-30', '12-02', '12-04', '12-05', '12-07') });
assert.equal(weekCount(gym, now), 1);
assert.equal(streak(gym, now), 2);                                       // this week still open
assert.deepEqual(dayRate([gym], D('2026-12-08')), { met: 0, total: 0 });  // a rest day is not a miss
assert.deepEqual(monthRate([gym], D('2026-12-01'), now), { met: 4, total: 4 }); // 4 visits count as 3/3, plus 1 so far
assert.deepEqual(monthRate([gym], D('2026-12-01'), D('2026-12-14')), { met: 4, total: 6 }); // the week closed at 1/3
assert.deepEqual(monthRate([gym], D('2026-11-01'), now), { met: 3, total: 12 }); // Sundays 11-08, 15, 22, 29; created Sunday 11-01
assert.equal(normRoutine('w', { weekly: 9 }).weekly, 7);
assert.equal(normRoutine('w', { weekly: 3, days: [1], target: 5 }).target, 1);
// switching back to weekdays keeps finished weeks weekly
const back = editRoutine(gym, { weekly: 0, days: [1], target: 1 });
assert.equal(isOn(back, D('2026-12-01')), false);
assert.ok(streak(back) >= 0);
// medicine search: every step of typing 피크, first consonants, other names
const names = q => searchSupplements(q).map(s => s[0]);
for (const q of ['ㅍ', '피', '핔', '피크', '피크노제놀', 'ㅍㅋ']) assert.ok(names(q).includes('피크노제놀'), q);
assert.ok(names('피')[0].startsWith('피'));
assert.deepEqual(names('coq'), ['코엔자임Q10']);
assert.deepEqual(names(' '), []);
assert.equal(findSupplement('비타민 B12 1000')[0], '비타민B12');
assert.equal(findSupplement('비타민 b')[0], '비타민B');
console.log('ok');
