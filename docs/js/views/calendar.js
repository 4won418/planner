// 캘린더: how well routines and goals went, month by month.
import { $, el, btn } from '../ui.js';
import { ymd, parse, addDays, weekStart, weekEnd, today, mdLong, DOW } from '../dates.js';
import { dayRate, monthRate, weeklyOn, weekCount } from '../model.js';
import { routines, goals, bySort } from '../db.js';
import { state } from '../store.js';
import { routineGroups, goalRow, barEl } from './care.js';

const monthOf = d => new Date(d.getFullYear(), d.getMonth(), 1);
export const calState = { month: monthOf(today()), selected: ymd(today()) };
const rerender = () => window.dispatchEvent(new Event('planner:render'));
const pct = r => r.total ? `${Math.round(r.met / r.total * 100)}%` : '–';

export function renderCalendar() {
  const M = calState.month, t = today(), list = routines.all().sort(bySort);
  $('#mLabel').textContent = `${M.getFullYear()}년 ${M.getMonth() + 1}월`;
  $('#mNext').disabled = +M >= +monthOf(t);
  const body = $('#cal'); body.textContent = '';
  if (!state.loaded) { body.append(el('div', 'empty', '불러오는 중…')); return; }

  // ---- this month's rates ----
  const prefix = ymd(M).slice(0, 7);
  const achieved = goals.all().filter(g => g.doneAt && g.doneAt.startsWith(prefix));
  const sum = el('div', 'widget');
  sum.append(el('h3', null, +M === +monthOf(t) ? '이번 달 달성률' : `${M.getMonth() + 1}월 달성률`));
  const nums = el('div', 'rate-nums');
  [['건강', pct(monthRate(list, M))], ['달성한 목표', `${achieved.length}개`]].forEach(([l, v]) => {
    const n = el('div', 'wn'); n.append(el('b', null, v), el('span', null, l)); nums.append(n);
  });
  sum.append(nums);
  list.forEach(r => {
    const rate = monthRate([r], M);
    const row = el('div', 'rate-row');
    row.append(el('span', 'rate-name', r.title), barEl(rate.total ? pct(rate) : '0'), el('span', 'rate-num', pct(rate)));
    const weeks = el('div', 'rate-weeks');
    for (let d = weekEnd(M); d.getMonth() === M.getMonth() && d <= weekEnd(t); d = addDays(d, 7)) {
      const goal = weeklyOn(r, d), n = weekCount(r, d), a = weekStart(d);
      if (goal && (n || ymd(d) >= r.created)) weeks.append(el('span', n >= goal ? 'met' : null, `${a.getMonth() + 1}/${a.getDate()}–${d.getMonth() + 1}/${d.getDate()} ${n}/${goal}${n >= goal ? ' 달성' : ''}`));
    }
    if (weeks.children.length) row.append(weeks);
    sum.append(row);
  });

  // ---- month grid: each day filled by that day's rate ----
  const grid = el('div', 'rec-grid');
  DOW.forEach((d, i) => grid.append(el('span', 'rec-dow' + (i === 0 ? ' sun' : i === 6 ? ' sat' : ''), d)));
  const end = new Date(M.getFullYear(), M.getMonth() + 1, 0);
  for (let i = 0; i < M.getDay(); i++) grid.append(el('span', 'rec-out'));
  for (let d = M; d <= end; d = addDays(d, 1)) {
    const ds = ymd(d), rate = d > t ? { met: 0, total: 0 } : dayRate(list, d);
    const won = goals.all().filter(g => g.doneAt === ds), due = goals.all().filter(g => !g.doneAt && g.due === ds);
    const b = btn('rec-day' + (ds === calState.selected ? ' on' : '') + (ds === ymd(t) ? ' today' : '') + (rate.total && rate.met === rate.total ? ' full' : '') + (d.getDay() === 0 ? ' sun' : d.getDay() === 6 ? ' sat' : ''), '', () => { calState.selected = ds; rerender(); });
    b.append(el('b', null, String(d.getDate())));
    if (rate.total) b.append(el('span', 'rec-pct', pct(rate)), barEl(pct(rate)));
    if (won.length) b.append(el('span', 'rec-goal', '달성')); else if (due.length) b.append(el('span', 'rec-goal due', '목표일'));
    b.setAttribute('aria-label', `${mdLong(d)}${rate.total ? ` 달성률 ${pct(rate)}` : ''}${won.length ? ' 목표 달성' : due.length ? ' 목표일' : ''}`);
    b.setAttribute('aria-pressed', String(ds === calState.selected));
    grid.append(b);
  }
  for (let i = end.getDay(); i < 6; i++) grid.append(el('span', 'rec-out'));

  // ---- the picked day; a missed check can be fixed here ----
  const sel = parse(calState.selected), day = el('div', 'widget');
  day.append(el('h3', null, mdLong(sel)));
  const g = el('div', 'group');
  if (sel <= t) day.append(...routineGroups(list.filter(r => dayRate([r], sel).total || (weeklyOn(r, sel) && ymd(weekEnd(sel)) >= r.created)), sel));
  goals.all().filter(x => x.doneAt === calState.selected || x.due === calState.selected).forEach(x => g.append(goalRow(x)));
  if (g.children.length) day.append(g);
  if (day.children.length === 1) day.append(el('p', 'quiet', '기록이 없습니다.'));
  body.append(sum, grid, day);
}

function pickDate(ds) { calState.selected = ds; calState.month = monthOf(parse(ds)); }

export function wireCalendar() {
  const go = n => { const M = calState.month; const next = new Date(M.getFullYear(), M.getMonth() + n, 1); pickDate(+next === +monthOf(today()) ? ymd(today()) : ymd(next)); rerender(); };
  $('#mPrev').addEventListener('click', () => go(-1));
  $('#mNext').addEventListener('click', () => go(1));
  $('#mToday').addEventListener('click', () => { pickDate(ymd(today())); rerender(); });
}
