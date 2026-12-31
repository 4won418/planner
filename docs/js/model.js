// Shapes of routines and goals, and the rules for rates and streaks.
import { okDate, okTime, ymd, today, addDays, weekStart, weekEnd } from './dates.js';

const str = (v, max, def = '') => String(v == null ? def : v).slice(0, max);

// ---- routines (health) and goals ----
// shortcut: the whole log travels with the row, so two devices offline on the same day keep the last one; split into a table if that ever matters.
export const SLOTS = [['morning', '아침', '08:00'], ['noon', '오후', '13:00'], ['evening', '저녁', '19:00'], ['night', '자기 전', '22:30']];
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const normDays = v => {
  const days = [...new Set((Array.isArray(v) ? v : []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort();
  return days.length ? days : [0, 1, 2, 3, 4, 5, 6];
};
const normTarget = v => Math.max(1, Math.min(99, Math.round(Number(v) || 1)));
// weekly: times a week on any days, 0 = fixed weekdays. A weekly routine counts once a day.
const normPlan = p => {
  const weekly = Math.max(0, Math.min(7, Math.round(Number(p.weekly) || 0)));
  return { days: normDays(weekly ? [] : p.days), target: weekly ? 1 : normTarget(p.target), weekly };
};
export function normRoutine(id, d = {}) {
  const kind = d.kind === 'pill' ? 'pill' : 'check', plan = normPlan(kind === 'pill' ? { days: d.days } : d);
  const slots = kind === 'pill' ? Object.fromEntries(SLOTS.filter(([k]) => okTime(obj(d.slots)[k])).map(([k]) => [k, d.slots[k]])) : {};
  return {
    id,
    title: str(d.title || '(제목 없음)', 60),
    kind, slots, ...plan,
    target: kind === 'pill' ? Math.max(1, Object.keys(slots).length) : plan.target,
    taken: Object.fromEntries(Object.entries(obj(d.taken)).filter(([k, v]) => okDate(k) && Array.isArray(v) && v.length).map(([k, v]) => [k, [...new Set(v.map(String))]])),
    plans: Object.fromEntries(Object.entries(obj(d.plans)).filter(([k, p]) => okDate(k) && p).map(([k, p]) => [k, normPlan(p)])),
    note: str(d.note, 100),
    unit: str(d.unit, 10),
    remind: [...new Set((Array.isArray(d.remind) ? d.remind : []).filter(okTime))].sort(),
    log: Object.fromEntries(Object.entries(d.log && typeof d.log === 'object' ? d.log : {}).filter(([k, n]) => okDate(k) && Number(n) > 0).map(([k, n]) => [k, Number(n)])),
    created: okDate(d.created) ? d.created : ymd(today()),
    sort: Number(d.sort) || 0,
  };
}
// The days and target that applied on a date: editing a routine must not rewrite past rates.
export function planOn(r, date) {
  const from = Object.keys(r.plans).filter(k => k <= ymd(date)).sort().pop();
  return from ? r.plans[from] : r;
}
export function editRoutine(r, changes) {
  const next = normRoutine(r.id, { ...r, ...changes });
  if (next.target === r.target && next.weekly === r.weekly && String(next.days) === String(r.days)) return next;
  const old = Object.keys(r.plans).length ? r.plans : { '2000-01-01': { days: r.days, target: r.target, weekly: r.weekly } };
  return { ...next, plans: { ...old, [ymd(today())]: { days: next.days, target: next.target, weekly: next.weekly } } };
}
export function toggleTaken(r, date, slot) {
  const k = ymd(date), cur = r.taken[k] || [];
  const list = cur.includes(slot) ? cur.filter(x => x !== slot) : [...cur, slot];
  return withCount({ ...r, taken: { ...r.taken, [k]: list } }, date, list.length);
}
// Times a week asked for in the week of a date, 0 when it runs on weekdays. The plan at the week's end rules the whole week.
export const weeklyOn = (r, date) => planOn(r, weekEnd(date)).weekly;
export const isOn = (r, date) => !weeklyOn(r, date) && !planOn(r, date).weekly && planOn(r, date).days.includes(date.getDay());
export const isMet = (r, date) => (r.log[ymd(date)] || 0) >= planOn(r, date).target;
export const weekCount = (r, date) => [0, 1, 2, 3, 4, 5, 6].filter(i => isMet(r, addDays(weekStart(date), i))).length;
export function withCount(r, date, n) {
  return normRoutine(r.id, { ...r, log: { ...r.log, [ymd(date)]: Math.max(0, Math.min(999, n)) } });
}
// Scheduled days (or weeks) met in a row. Today, or this week, still open does not break it.
export function streak(r, date = today()) {
  let n = 0;
  if (weeklyOn(r, date)) for (let d = date; ; d = addDays(d, -7)) {
    const goal = weeklyOn(r, d);
    if (goal && weekCount(r, d) >= goal) n++;
    else if (+d !== +date) return n;
  }
  for (let d = date; ; d = addDays(d, -1)) {
    if (weeklyOn(r, d) || planOn(r, d).weekly) return n;
    if (!isOn(r, d)) continue;
    if (isMet(r, d)) n++;
    else if (+d !== +date) return n;
  }
}
export const normGoal = (id, d = {}) => ({
  id, title: str(d.title || '(제목 없음)', 80), due: okDate(d.due) ? d.due : null,
  current: Math.max(0, Number(d.current) || 0), target: Number(d.target) > 0 ? Number(d.target) : 1,
  unit: str(d.unit, 10), doneAt: okDate(d.doneAt) ? d.doneAt : null, sort: Number(d.sort) || 0,
});
// Reaching the target stamps the day; dropping below it clears the stamp.
export function withCurrent(g, current) {
  const next = normGoal(g.id, { ...g, current });
  return { ...next, doneAt: next.current >= next.target ? (next.doneAt || ymd(today())) : null };
}
// Routines due on a day and how many were met. A day before the routine existed counts only if it was checked.
export function dayRate(list, date) {
  const due = list.filter(r => isMet(r, date) || (isOn(r, date) && ymd(date) >= r.created));
  return { met: due.filter(r => isMet(r, date)).length, total: due.length };
}
// A finished week against its goal. The running week and the week it was created in count only what is done.
function weekRate(r, date, now) {
  const goal = weeklyOn(r, date), met = Math.min(goal, weekCount(r, date));
  return { met, total: weekEnd(date) >= now || ymd(weekStart(date)) < r.created ? met : goal };
}
// The month so far. A weekly routine's week belongs to the month of its Sunday. Today counts only what is already met, so an open morning does not lower the rate.
export function monthRate(list, month, now = today()) {
  const sum = { met: 0, total: 0 };
  for (let d = month; d.getMonth() === month.getMonth() && d <= weekEnd(now); d = addDays(d, 1)) {
    if (d <= now) {
      const r = dayRate(list.filter(x => !weeklyOn(x, d)), d);
      sum.met += r.met; sum.total += +d === +now ? r.met : r.total;
    }
    if (d.getDay() === 0) list.filter(x => weeklyOn(x, d)).forEach(x => { const w = weekRate(x, d, now); sum.met += w.met; sum.total += w.total; });
  }
  return sum;
}
