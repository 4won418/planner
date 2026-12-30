// Shapes of routines and goals, and the rules for rates and streaks.
import { okDate, okTime, ymd, today, addDays } from './dates.js';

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
export function normRoutine(id, d = {}) {
  const days = normDays(d.days), kind = d.kind === 'pill' ? 'pill' : 'check';
  const slots = kind === 'pill' ? Object.fromEntries(SLOTS.filter(([k]) => okTime(obj(d.slots)[k])).map(([k]) => [k, d.slots[k]])) : {};
  return {
    id,
    title: str(d.title || '(제목 없음)', 60),
    kind, slots, days,
    target: kind === 'pill' ? Math.max(1, Object.keys(slots).length) : normTarget(d.target),
    taken: Object.fromEntries(Object.entries(obj(d.taken)).filter(([k, v]) => okDate(k) && Array.isArray(v) && v.length).map(([k, v]) => [k, [...new Set(v.map(String))]])),
    plans: Object.fromEntries(Object.entries(obj(d.plans)).filter(([k, p]) => okDate(k) && p).map(([k, p]) => [k, { days: normDays(p.days), target: normTarget(p.target) }])),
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
  if (next.target === r.target && String(next.days) === String(r.days)) return next;
  const old = Object.keys(r.plans).length ? r.plans : { '2000-01-01': { days: r.days, target: r.target } };
  return { ...next, plans: { ...old, [ymd(today())]: { days: next.days, target: next.target } } };
}
export function toggleTaken(r, date, slot) {
  const k = ymd(date), cur = r.taken[k] || [];
  const list = cur.includes(slot) ? cur.filter(x => x !== slot) : [...cur, slot];
  return withCount({ ...r, taken: { ...r.taken, [k]: list } }, date, list.length);
}
export const isOn = (r, date) => planOn(r, date).days.includes(date.getDay());
export const isMet = (r, date) => (r.log[ymd(date)] || 0) >= planOn(r, date).target;
export function withCount(r, date, n) {
  return normRoutine(r.id, { ...r, log: { ...r.log, [ymd(date)]: Math.max(0, Math.min(999, n)) } });
}
// Scheduled days met in a row. Today still open does not break it.
export function streak(r, date = today()) {
  let n = 0;
  for (let d = date; ; d = addDays(d, -1)) {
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
// The month so far. Today counts only what is already met, so an open morning does not lower the rate.
export function monthRate(list, month, now = today()) {
  const sum = { met: 0, total: 0 };
  for (let d = month; d.getMonth() === month.getMonth() && d <= now; d = addDays(d, 1)) {
    const r = dayRate(list, d);
    sum.met += r.met; sum.total += +d === +now ? r.met : r.total;
  }
  return sum;
}
