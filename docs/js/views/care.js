// Routine and goal rows with their edit dialogs, shared by 홈 and 캘린더.
import { el, btn, ddayEl, CHECK_SVG } from '../ui.js';
import { ymd, today, addDays, weekStart, parse, md, newId, okDate, okTime, DOW } from '../dates.js';
import { SLOTS, normRoutine, normGoal, isMet, isOn, planOn, weeklyOn, weekCount, editRoutine, toggleTaken, withCount, streak, withCurrent } from '../model.js';
import { SUPPLEMENTS, findSupplement, searchSupplements } from '../supplements.js';
import { routines, goals, bySort } from '../db.js';
import { open, close, field, input, actions } from '../editors.js';
import { openPicks } from './picks.js';

function checkBtn(on, label, onClick) {
  const b = btn('check', '', onClick); b.innerHTML = CHECK_SVG;
  b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', label);
  return b;
}
function stepper(title, minus, plus) {
  const s = el('div', 'stepper');
  const a = btn('navbtn', '−', minus), b = btn('navbtn', '+', plus);
  a.setAttribute('aria-label', `${title} 하나 빼기`); b.setAttribute('aria-label', `${title} 하나 더하기`);
  s.append(a, b); return s;
}
function rowOf(title, done, meta, onOpen) {
  const r = el('div', 'row' + (done ? ' is-checked' : ''));
  const main = btn('row-main care-main', '', onOpen);
  const t = el('span', 'row-title'); t.append(el('span', 't', title));
  const m = el('span', 'row-meta'); meta.forEach(x => m.append(typeof x === 'string' ? el('span', null, x) : x));
  main.append(t, m); r.append(main);
  return r;
}

const streakText = r => { const s = streak(r); return s > 1 ? `${s}${r.weekly ? '주' : r.days.length === 7 ? '일' : '회'} 연속` : ''; };

function pillRow(r, slot, date) {
  const on = (r.taken[ymd(date)] || []).includes(slot);
  const meta = [r.unit, r.note && el('span', 'how', r.note), +date === +today() ? streakText(r) : ''].filter(Boolean);
  const row = rowOf(r.title, on, meta, () => openPill(r.id));
  row.classList.add('pill-row');
  row.prepend(checkBtn(on, `${r.title} ${SLOTS.find(s => s[0] === slot)[1]} 복용`, () => { const cur = routines.get(r.id); if (cur) routines.put(toggleTaken(cur, date, slot)); }));
  return row;
}
// Everything due on a day: medicines by time of day, then the other routines.
export function routineGroups(list, date) {
  const out = [], pills = list.filter(r => r.kind === 'pill'), rest = list.filter(r => r.kind !== 'pill');
  SLOTS.forEach(([slot, label]) => {
    const items = pills.filter(r => r.slots[slot]).sort((a, b) => a.slots[slot].localeCompare(b.slots[slot]) || bySort(a, b));
    if (!items.length) return;
    const g = el('div', 'group'), h = el('div', 'group-head');
    h.append(el('span', null, label), el('span', 'count', [...new Set(items.map(r => r.slots[slot]))].join(', ')));
    g.append(h); items.forEach(r => g.append(pillRow(r, slot, date))); out.push(g);
  });
  if (rest.length) {
    const g = el('div', 'group');
    if (out.length) { const h = el('div', 'group-head'); h.append(el('span', null, '루틴')); g.append(h); }
    rest.forEach(r => { const row = routineRow(r, date); if (+date === +today()) row.querySelector('.row-meta').append(weekDots(r)); g.append(row); });
    out.push(g);
  }
  return out;
}

function routineRow(r, date) {
  const n = r.log[ymd(date)] || 0, met = isMet(r, date), target = planOn(r, date).target, isToday = +date === +today();
  const set = v => { const cur = routines.get(r.id); if (cur) routines.put(withCount(cur, date, v)); };
  const meta = [], goal = weeklyOn(r, date), done = weekCount(r, date);
  if (goal) meta.push(`${+weekStart(date) === +weekStart(today()) ? '이번 주' : '그 주'} ${done}/${goal}회${done >= goal ? ' 달성' : ''}`);
  if (target > 1) meta.push(`${n}/${target}${r.unit}`);
  if (isToday) {
    if (r.remind.length) meta.push(r.remind.join(', '));
    if (streakText(r)) meta.push(streakText(r));
  }
  const row = rowOf(r.title, met, meta, () => openRoutine(r.id));
  if (target === 1) row.prepend(checkBtn(met, `${r.title} 체크`, () => set(met ? 0 : 1)));
  else {
    row.prepend(checkBtn(met, `${r.title} 모두 채우기`, () => set(met ? 0 : target)));
    row.append(stepper(r.title, () => set(n - 1), () => set(n + 1)));
  }
  return row;
}

export const goalPct = g => `${Math.min(100, Math.round(g.current / g.target * 100))}%`;
export const openGoals = () => goals.all().filter(g => !g.doneAt).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || bySort(a, b));
export function barEl(rate) {
  const b = el('span', 'pc-bar'), i = el('i'); i.style.width = rate; b.append(i);
  return b;
}

export function goalRow(g) {
  const set = v => { const cur = goals.get(g.id); if (cur) goals.put(withCurrent(cur, v)); };
  const meta = [];
  if (g.target !== 1) meta.push(`${g.current}/${g.target}${g.unit}`, goalPct(g));
  if (g.doneAt) meta.push(`${md(parse(g.doneAt))} 달성`);
  else if (g.due) meta.push(ddayEl(g.due, false), `${md(parse(g.due))}까지`);
  const row = rowOf(g.title, !!g.doneAt, meta, () => openGoal(g.id));
  if (g.target === 1) row.prepend(checkBtn(!!g.doneAt, `${g.title} 달성`, () => set(g.doneAt ? 0 : 1)));
  else row.querySelector('.care-main').append(barEl(goalPct(g))), row.append(stepper(g.title, () => set(g.current - 1), () => set(g.current + 1)));
  return row;
}

const val = (form, id) => form.querySelector('#' + id).value.trim();

function daysField(days) {
  const box = el('div', 'chips weekdays');
  [1, 2, 3, 4, 5, 6, 0].forEach(d => {
    const l = el('label', 'chip-check'), c = input('r-day' + d, 'checkbox', d); c.name = 'r-day'; c.checked = days.includes(d);
    l.append(c, DOW[d]); box.append(l);
  });
  const f = el('div', 'field'); f.append(el('span', 'lbl', '요일'), box);
  return f;
}
const pickedDays = form => [...form.querySelectorAll('[name=r-day]:checked')].map(c => c.value);

// One clock time per slot, shared by every medicine in it, so they arrive as one alert.
function slotTime(slot) {
  const used = routines.all().find(r => r.slots[slot]);
  return used ? used.slots[slot] : SLOTS.find(s => s[0] === slot)[2];
}

export function openPill(id, preset) {
  const it = id ? routines.get(id) : null;
  const base = it || normRoutine(newId('r'), { kind: 'pill', created: ymd(today()), sort: Date.now() });
  open(it ? '약 · 영양제 편집' : '새 약 · 영양제', form => {
    const name = input('m-title', 'text', it ? it.title : '', { maxlength: 60, placeholder: '예: 오메가3', autocomplete: 'off' });
    const note = input('m-note', 'text', base.note, { maxlength: 100, placeholder: '예: 식후' });
    const slotBox = el('div', 'slot-list'), boxes = {};
    SLOTS.forEach(([k, label]) => {
      const row = el('div', 'slot-row'), l = el('label', 'chip-check'), c = input('m-' + k, 'checkbox'), t = input('m-time-' + k, 'time', base.slots[k] || slotTime(k), { 'aria-label': `${label} 알림 시간` });
      c.checked = !!base.slots[k]; l.append(c, label);
      const paint = () => { t.disabled = !c.checked; };
      c.addEventListener('change', () => { touched = true; paint(); }); paint();
      row.append(l, t); slotBox.append(row); boxes[k] = { c, t, paint };
    });
    // Slots and note follow the name until they are changed by hand.
    let touched = !!it, autoNote = '';
    const suggest = () => {
      const s = findSupplement(name.value);
      if (!touched) SLOTS.forEach(([k]) => { boxes[k].c.checked = !!s && s[1] === k; boxes[k].paint(); });
      if (!it && note.value === autoNote) { autoNote = s ? s[2] : ''; note.value = autoNote; }
      hint.textContent = s && s[1] ? `추천 시간대: ${SLOTS.find(x => x[0] === s[1])[1]} · ${s[2]}` : '약은 봉투나 설명서에 적힌 시간대를 골라 주세요.';
    };
    const hint = el('div', 'hint'), list = el('div', 'pill-list'); list.hidden = true;
    const pick = s => { name.value = s[0]; list.hidden = true; suggest(); };
    const search = () => {
      const found = searchSupplements(name.value), opening = list.hidden;
      list.replaceChildren(...found.map(s => btn('pill-opt', s[3].length ? `${s[0]} (${s[3].join(', ')})` : s[0], () => pick(s))));
      list.hidden = !found.length; list.scrollTop = 0;
      if (opening && found.length) name.parentElement.scrollIntoView({ block: 'start' });
    };
    if (!it) {
      form.append(btn('btn primary', '추천 영양제', openPicks));
      const mine = routines.all().filter(r => r.kind === 'pill').map(r => (findSupplement(r.title) || [])[0]);
      const chips = el('div', 'chips');
      SUPPLEMENTS.filter(s => !mine.includes(s[0])).forEach(s => chips.append(btn('chip-check', `${s[0]} · ${SLOTS.find(x => x[0] === s[1])[1]}`, () => { touched = false; pick(s); })));
      if (chips.children.length) { const f = el('div', 'field'); f.append(el('span', 'lbl', '많이 먹는 영양제'), chips); form.append(f); }
    }
    const two = el('div', 'two');
    two.append(field('한 번에', input('m-dose', 'text', base.unit, { maxlength: 10, placeholder: '예: 1알' }), 'm-dose'), field('먹는 방법', note, 'm-note'));
    const sf = el('div', 'field'); sf.append(el('span', 'lbl', '시간대와 알림'), slotBox);
    const nf = field('이름', name, 'm-title'); nf.append(list);
    form.append(nf, hint, sf, two, daysField(base.days),
      el('p', 'quiet', '추천 시간대는 일반적인 기준입니다. 병원약을 함께 먹는다면 의사나 약사에게 확인하세요.'));
    name.addEventListener('input', () => { suggest(); search(); }); if (preset) name.value = preset; suggest();
    actions(form, { onDelete: it ? () => { routines.remove(it.id); close(); } : null });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!val(form, 'm-title')) { name.focus(); return; }
      const slots = Object.fromEntries(SLOTS.filter(([k]) => boxes[k].c.checked).map(([k, , def]) => [k, okTime(boxes[k].t.value) ? boxes[k].t.value : def]));
      if (!Object.keys(slots).length) { hint.textContent = '시간대를 하나 이상 골라 주세요.'; boxes.morning.c.focus(); return; }
      const changes = { title: val(form, 'm-title'), slots, unit: val(form, 'm-dose'), note: val(form, 'm-note'), days: pickedDays(form) };
      const cur = routines.get(base.id);
      routines.put(cur ? editRoutine(cur, changes) : normRoutine(base.id, { ...base, ...changes }));
      routines.all().filter(r => r.id !== base.id && Object.keys(slots).some(k => r.slots[k] && r.slots[k] !== slots[k]))
        .forEach(r => routines.put(normRoutine(r.id, { ...r, slots: Object.fromEntries(Object.entries(r.slots).map(([k, t]) => [k, slots[k] || t])) })));
      close();
    });
  });
}

export function openRoutine(id) {
  const it = id ? routines.get(id) : null;
  const base = it || normRoutine(newId('r'), { created: ymd(today()), sort: Date.now() });
  open(it ? '루틴 편집' : '새 루틴', form => {
    form.append(field('이름', input('r-title', 'text', it ? it.title : '', { maxlength: 60, placeholder: '예: 물 마시기' }), 'r-title'));
    const modes = el('div', 'chips'), mf = el('div', 'field');
    const [byDay, byWeek] = [['r-byday', '요일 지정'], ['r-byweek', '주 N회']].map(([id, label]) => {
      const l = el('label', 'chip-check'), c = input(id, 'radio'); c.name = 'r-mode'; l.append(c, label); modes.append(l); return c;
    });
    (base.weekly ? byWeek : byDay).checked = true;
    mf.append(el('span', 'lbl', '반복'), modes); form.append(mf);
    const wf = field('한 주에 몇 회', input('r-weekly', 'number', base.weekly || 3, { min: 1, max: 7 }), 'r-weekly');
    const two = el('div', 'two');
    two.append(field('하루 횟수', input('r-target', 'number', base.target, { min: 1, max: 99 }), 'r-target'),
      field('단위', input('r-unit', 'text', base.unit, { maxlength: 10, placeholder: '예: 잔' }), 'r-unit'));
    const df = daysField(base.days);
    form.append(wf, two, df);
    const paint = () => { wf.hidden = !byWeek.checked; two.hidden = df.hidden = byWeek.checked; };
    modes.addEventListener('change', paint); paint();
    const times = el('div', 'times');
    const addTime = v => { const i = input('', 'time', v, { 'aria-label': '알림 시간' }); i.removeAttribute('id'); times.insertBefore(i, more); };
    const more = btn('btn ghost', '+ 시간', () => addTime(''));
    times.append(more); base.remind.forEach(addTime);
    const tf = el('div', 'field'); tf.append(el('span', 'lbl', '알림'), times); form.append(tf);
    actions(form, { onDelete: it ? () => { routines.remove(it.id); close(); } : null });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!val(form, 'r-title')) { form.querySelector('#r-title').focus(); return; }
      const changes = {
        title: val(form, 'r-title'), target: val(form, 'r-target'), unit: val(form, 'r-unit'), days: pickedDays(form),
        weekly: byWeek.checked ? Math.max(1, Number(val(form, 'r-weekly')) || 1) : 0,
        remind: [...times.querySelectorAll('input')].map(i => i.value),
      };
      const cur = routines.get(base.id); // keep checks made elsewhere while this was open
      routines.put(cur ? editRoutine(cur, changes) : normRoutine(base.id, { ...base, ...changes }));
      close();
    });
  });
}

export function openGoal(id) {
  const it = id ? goals.get(id) : null;
  const base = it || normGoal(newId('g'), { sort: Date.now() });
  open(it ? '목표 편집' : '새 목표', form => {
    form.append(field('목표', input('g-title', 'text', it ? it.title : '', { maxlength: 80, placeholder: '예: 책 12권 읽기' }), 'g-title'));
    const two = el('div', 'two');
    two.append(field('목표량', input('g-target', 'number', base.target, { min: 0, step: 'any' }), 'g-target'),
      field('단위', input('g-unit', 'text', base.unit, { maxlength: 10, placeholder: '예: 권' }), 'g-unit'));
    const two2 = el('div', 'two');
    two2.append(field('지금까지', input('g-current', 'number', base.current, { min: 0, step: 'any' }), 'g-current'),
      field('목표일', input('g-due', 'date', base.due || ''), 'g-due'));
    form.append(two, two2);
    actions(form, { onDelete: it ? () => { goals.remove(it.id); close(); } : null });
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!val(form, 'g-title')) { form.querySelector('#g-title').focus(); return; }
      const due = val(form, 'g-due');
      goals.put(withCurrent({ ...(goals.get(base.id) || base), title: val(form, 'g-title'), target: val(form, 'g-target'), unit: val(form, 'g-unit'), due: okDate(due) ? due : null }, val(form, 'g-current')));
      close();
    });
  });
}

export function openAdd() {
  open('추가', form => {
    const g = el('div', 'choose');
    g.append(btn('choose-btn', '약 · 영양제', () => openPill(null)), btn('choose-btn', '루틴', () => openRoutine(null)), btn('choose-btn', '목표', () => openGoal(null)));
    form.append(g);
  });
}

// The last seven days of one routine, oldest first; Monday to Sunday for a weekly one.
function weekDots(r) {
  const w = el('span', 'dots7');
  const first = r.weekly ? weekStart(today()) : addDays(today(), -6);
  for (let i = 0; i < 7; i++) {
    const d = addDays(first, i);
    w.append(el('span', isMet(r, d) ? 'met' : isOn(r, d) && ymd(d) >= r.created ? 'open' : 'off'));
  }
  w.setAttribute('role', 'img');
  w.setAttribute('aria-label', r.weekly ? '이번 주' : '최근 7일');
  return w;
}
