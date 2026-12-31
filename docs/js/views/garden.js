// The garden on 홈 and its 꾸미기 dialog: preview an item, buy it with coins, place it or put it away.
import { $, el, btn } from '../ui.js';
import { today, ymd } from '../dates.js';
import { dayRate, weeklyOn } from '../model.js';
import { GROUPS, ITEMS, houseOf, lightOf, itemOf, owns, normGarden, ledgerOf, earned, balance, levelOf } from '../rewards.js';
import { routines, goals, garden } from '../db.js';
import { state } from '../store.js';
import { barEl } from './care.js';
import { closeX, close } from '../editors.js';

const rowId = () => `garden-${state.uid || 'local'}`;
const current = () => garden.get(rowId()) || normGarden(rowId());
const ledgerNow = g => ledgerOf(g, routines.all(), goals.all());

// Keep what was earned. Waits for the first sync, so a device with old data never overwrites newer records.
let repaint = null; // the open dialog
export function saveCoins() {
  if (repaint) repaint();
  if (!state.synced) return;
  const g = current(), ledger = ledgerNow(g), flat = o => JSON.stringify(Object.entries(o).sort());
  if (!garden.get(g.id) || flat(ledger) !== flat(g.ledger)) garden.put(normGarden(g.id, { ...g, ledger }));
}

function layer(item, cls) {
  const i = el('img', cls);
  if (item.group === 'dog') i.classList.add('dog');
  i.src = `garden/${item.id}.webp`; i.alt = ''; i.decoding = 'sync';
  const [left, top, width, height] = item.box;
  Object.assign(i.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, zIndex: item.z });
  return i;
}
function sceneCard(g, coins, level, freshId) {
  const t = today(), day = dayRate(routines.all().filter(r => !weeklyOn(r, t)), t);
  const items = Object.values(g.placed).map(itemOf);
  if (day.total && day.met === day.total) items.push(lightOf(level));
  const card = el('div', 'garden'), scene = el('div', 'scene'), base = el('img', 'base');
  base.src = `garden/${houseOf(level).id}.webp`; base.alt = ''; base.decoding = 'sync';
  scene.setAttribute('role', 'img');
  scene.setAttribute('aria-label', ['정원', ...items.map(i => i.name)].join(', '));
  scene.append(base, ...items.map(i => layer(i, i.id === freshId ? 'drop' : null)));
  const lv = el('div', 'g-chip g-lv'); lv.append(el('b', null, `Lv.${level}`));
  const c = el('div', 'g-chip g-coin'); c.append(el('i', 'coin'), String(coins)); c.setAttribute('aria-label', `코인 ${coins}`); c.setAttribute('role', 'img');
  card.append(scene, lv, c);
  return card;
}

export const gardenName = () => { const { name } = current(); return name ? `${name}네 정원` : '오늘도 한칸'; };

// The dog asks for its name on the first visit; 꾸미기 opens the same bubble to change it.
let asking = false, later = false, thanks = false, popped = false, draft = '';
const redraw = () => window.dispatchEvent(new Event('planner:render'));
function nameBubble() {
  const g = current();
  if (!thanks && (!state.synced || later || (g.name && !asking))) { popped = false; return null; }
  const wrap = el('div', 'g-say'), say = el('form', 'g-bubble' + (popped ? '' : ' pop'));
  popped = true; wrap.append(say);
  if (thanks) { say.append(el('p', null, `고마워요! 여기는 이제 ${gardenName()}이에요`)); say.setAttribute('role', 'status'); return wrap; }
  const ask = el('label', null, g.name ? '새 이름을 지어 주세요' : '안녕하세요! 제 이름을 지어 주세요'), row = el('div'), input = el('input');
  input.id = ask.htmlFor = 'gName'; input.maxLength = 10; input.autocomplete = 'off'; input.enterKeyHint = 'done'; input.value = draft || g.name;
  const ok = el('button', 'g-btn', '정하기'); ok.type = 'submit';
  const sync = () => { draft = input.value; ok.disabled = !draft.trim(); };
  input.addEventListener('input', sync); ok.disabled = !input.value.trim();
  row.append(input, ok);
  const x = btn('g-later', '×', () => { asking = false; later = true; draft = ''; input.blur(); redraw(); }); x.setAttribute('aria-label', '나중에 정하기');
  say.append(ask, x, row);
  say.addEventListener('submit', e => {
    e.preventDefault();
    const name = input.value.trim(); if (!name) return;
    asking = popped = false; draft = ''; thanks = true; input.blur();
    garden.put(normGarden(g.id, { ...current(), name })); redraw();
    setTimeout(() => { thanks = false; redraw(); }, 3500);
  });
  return wrap;
}

export function gardenCard() {
  const g = current(), ledger = ledgerNow(g), lv = levelOf(earned(ledger));
  const card = sceneCard(g, balance(g, ledger), lv.level);
  const foot = el('div', 'g-foot'), d = el('div');
  d.append(barEl(`${lv.rate * 100}%`), el('small', null, `다음 레벨까지 ${lv.left}코인`));
  foot.append(d, btn('g-btn', '꾸미기', openGarden)); card.append(foot);
  const fresh = !popped, say = nameBubble();
  if (say) { card.append(say); if (fresh) card.querySelector('.scene .dog')?.classList.add('hop'); }
  return card;
}

function openGarden() {
  const d = $('#sheet'), box = el('div', 'deco');
  let tab = 'dog', pick = current().placed.dog || null, scrollX = 0;
  const paint = () => {
    if (!d.open || !box.isConnected) { repaint = null; return; }
    const g = current(), coins = balance(g, ledgerNow(g)), item = pick && itemOf(pick);
    const has = item && owns(g, pick), on = item && g.placed[item.group] === pick, short = item && !has ? item.price - coins : 0;
    const view = item ? { ...g, placed: { ...g.placed, [item.group]: pick } } : g;
    const focus = box.contains(document.activeElement) && document.activeElement.dataset.k;
    const top = d.scrollTop;
    box.textContent = '';
    const tabs = el('div', 'g-tabs');
    GROUPS.forEach(([k, label]) => {
      const b = btn('chip', label, () => { scrollX = tabs.scrollLeft; tab = k; pick = current().placed[k] || null; paint(); });
      b.setAttribute('aria-pressed', String(k === tab)); b.dataset.k = 'tab-' + k; tabs.append(b);
    });
    const goods = el('div', 'goods');
    ITEMS.filter(i => i.group === tab).forEach(i => {
      const b = btn('good', '', () => { pick = i.id; paint(); }), img = el('img');
      img.src = `garden/${i.id}-thumb.webp`; img.alt = ''; img.decoding = 'sync';
      const s = el('span');
      if (g.placed[tab] === i.id) { s.className = 'on'; s.textContent = '놓음'; }
      else if (owns(g, i.id)) s.textContent = '보유';
      else s.append(el('i', 'coin'), String(i.price));
      b.append(img, i.name, s); b.setAttribute('aria-pressed', String(i.id === pick)); b.dataset.k = i.id; goods.append(b);
    });
    const label = !item ? '넣을 것을 골라 주세요' : on ? '치우기' : has ? '정원에 놓기' : !state.synced ? '연결되면 살 수 있습니다' : short > 0 ? `${short}코인 더 필요` : `${item.price}코인으로 사서 놓기`;
    const act = btn('g-btn', label, () => {
      const placed = { ...g.placed };
      if (on) { delete placed[item.group]; pick = null; } else placed[item.group] = pick;
      garden.put(normGarden(g.id, { ...g, owned: has || on ? g.owned : [...g.owned, item.id], placed }));
      paint();
    });
    act.dataset.k = 'act'; act.disabled = !item || (!has && (short > 0 || !state.synced));
    const foot = el('div', 'g-act'); foot.append(act);
    const head = el('h2', null, '꾸미기');
    if (g.name) { const re = btn('linkbtn', '이름 바꾸기', () => { asking = true; later = thanks = popped = false; close(); redraw(); $('#gName')?.focus(); }); re.dataset.k = 'name'; head.append(re); }
    box.append(head, sceneCard(view, coins, levelOf(earned(ledgerNow(g))).level, item && !on ? pick : null), tabs, goods, foot);
    tabs.scrollLeft = scrollX; d.scrollTop = top;
    if (focus) { const f = box.querySelector(`[data-k="${focus}"]`); if (f) f.focus({ preventScroll: true }); }
  };
  d.textContent = ''; d.append(closeX(close), box);
  if (!d.open) d.showModal();
  repaint = paint; paint();
  d.querySelector('.sheet-x').focus({ preventScroll: true });
}
