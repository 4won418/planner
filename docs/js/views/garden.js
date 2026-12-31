// The garden or aquarium on 홈 and its 꾸미기 dialog: preview an item, buy it with coins, place it or put it away.
import { $, el, btn } from '../ui.js';
import { today, ymd } from '../dates.js';
import { dayRate, weeklyOn } from '../model.js';
import { WORLDS, ITEMS, sceneOf, itemOf, placeOf, owns, gardenOf, worldOf, bagOf, normGarden, ledgerOf, spent, balance, levelOf, grownOf, houseOf } from '../rewards.js';
import { routines, goals, garden } from '../db.js';
import { state } from '../store.js';
import { barEl } from './care.js';
import { dogEl } from '../dog.js';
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

// Small endless movements (styles.css, g-…): name and seconds.
const MOVES = {
  tree: ['sway', 7], blossom: ['sway', 8], sun: ['sway', 6], balloon: ['bob', 9], butter: ['swim', 7],
  nemo: ['swim', 9], tang: ['swim', 11], puffer: ['swim', 13], school: ['swim', 8], turtle: ['swim', 15], seahorse: ['bob', 6], octopus: ['breathe', 3.5], seaweed: ['sway', 5], bubbles: ['rise', 5],
};
function layer(item, cls, season) {
  const i = el('img', cls);
  i.src = `garden/${item.id}${item.id === 'tree' && season ? '-' + season : ''}.webp`; i.alt = ''; i.decoding = 'sync';
  const [left, top, width, height] = item.box;
  Object.assign(i.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, zIndex: item.z });
  if (!cls && MOVES[item.id]) {
    const [name, sec] = MOVES[item.id];
    i.className = 'mv'; i.style.setProperty('--mv', `g-${name} ${sec}s ${-performance.now() / 1000}s`); // one clock, so a redraw goes on where it was
  }
  return i;
}
const full = (cls, src) => { const i = el('img', cls); i.src = `garden/${src}.webp`; i.alt = ''; i.decoding = 'sync'; return i; };
// Sunset or night over the whole card; at night stars, and a glow at the windows and the lamp or in the water.
function skyOf(w, id, level, lamp) {
  const { sky } = itemOf(id);
  const out = [el('div', 'sky ' + sky)];
  if (sky !== 'night') return out;
  const { win, attic } = houseOf(level), glow = el('div', 'glow'), tank = w === 'tank';
  glow.style.background = tank ? 'radial-gradient(circle at 50% 46%, rgba(120, 215, 255, .34), transparent 38%)' : [[win[0] + win[2] / 2, win[1] + win[3] / 2, 9], ...(attic ? [[...attic, 9]] : []), ...(lamp ? [[42, 49, 15]] : [])].map(([x, y, r]) => `radial-gradient(circle at ${x}% ${y}%, rgba(255, 205, 110, .8), transparent ${r}%)`).join(', ');
  const lights = el('div', tank ? 'scene lights' : 'scene big lights'); lights.append(full('base', tank ? 'stars-tank' : 'stars'), glow);
  return [...out, lights];
}
function sceneCard(w, placed, coins, level, freshId) {
  const t = today(), day = dayRate(routines.all().filter(r => !weeklyOn(r, t)), t);
  const { base: pic, items, layers } = sceneOf(w, level, placed, day.total && day.met === day.total);
  const card = el('div', 'garden'), scene = el('div', w === 'garden' ? 'scene big' : 'scene'), base = full('base', pic);
  scene.setAttribute('role', 'img');
  scene.setAttribute('aria-label', [WORLDS[w].name, ...(w === 'garden' ? ['강아지'] : []), ...items.map(i => i.name)].join(', '));
  scene.append(base, ...layers.map(k => full(w === 'tank' ? 'base tint' : 'base', k)), ...items.filter(i => i.box).map(i => layer(i, i.id === freshId ? 'drop' : null, placed.season)));
  if (w === 'garden') scene.append(dogEl(placed.side));
  const lv = el('div', 'g-chip g-lv'); lv.append(el('b', null, `Lv.${level}`));
  const c = el('div', 'g-chip g-coin'); c.append(el('i', 'coin'), String(coins)); c.setAttribute('aria-label', `코인 ${coins}`); c.setAttribute('role', 'img');
  card.append(scene, ...(placed.sky ? skyOf(w, placed.sky, level, placed.lamp) : []), lv, c);
  return card;
}

export const userName = () => current().name;
export const gardenName = (w = worldOf(current())) => userName() ? gardenOf(userName(), w) : '오늘도 한칸';

export const showsTank = () => current().tank.on;
export const setName = (name, on = showsTank()) => garden.put(normGarden(rowId(), { ...current(), name, tank: { ...current().tank, on } }));

// The name at the top opens this: switch between garden and aquarium.
export function worldMenu(from) {
  const d = el('dialog', 'world-menu'), at = from.getBoundingClientRect(), now = worldOf(current()), wide = 264;
  d.setAttribute('aria-label', '정원과 어항 바꾸기');
  Object.assign(d.style, { top: `${at.bottom + 8}px`, left: `${Math.max(12, Math.min(innerWidth - wide - 12, at.left + at.width / 2 - wide / 2))}px` }); d.style.setProperty('width', `${wide}px`, 'important');
  Object.keys(WORLDS).forEach(w => {
    const b = btn('w-row', '', () => { d.close(); if (w !== now) setName(userName(), w === 'tank'); }), i = el('img');
    i.src = `garden/pick-${w}.webp`; i.alt = ''; b.append(i, el('span', null, userName() ? gardenName(w) : WORLDS[w].name));
    b.setAttribute('aria-pressed', String(w === now)); b.disabled = !state.synced; d.append(b); // old data could undo a purchase made on another device
  });
  if (!state.synced) d.append(el('p', null, '인터넷에 연결되면 바꿀 수 있습니다.'));
  d.onclick = e => { if (e.target === d) d.close(); };
  d.onclose = () => d.remove();
  document.body.append(d); d.showModal();
  d.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
}

export function gardenCard() {
  const g = current(), ledger = ledgerNow(g), bag = bagOf(g), lv = levelOf(worldOf(g), spent(bag));
  const card = sceneCard(worldOf(g), bag.placed, balance(g, ledger), lv.level);
  const foot = el('div', 'g-foot'), d = el('div');
  d.append(barEl(`${lv.rate * 100}%`), el('small', null, lv.left ? `${lv.left}코인 더 쓰면 다음 레벨` : '최고 레벨'));
  foot.append(d, btn('g-btn', '꾸미기', openGarden)); card.append(foot);
  return card;
}

// Level up: the old scene turns into the new one while two bursts of confetti go off.
const TURN = 900, PAPER = ['#3273e7', '#f5bd42', '#e03a2e', '#479e4d'];
function burst(box, x, y, delay) {
  for (let i = 0; i < 26; i++) {
    const p = el('i'), a = Math.PI * (1.08 + .84 * Math.random()), far = 110 + 190 * Math.random(), dx = Math.cos(a) * far, dy = Math.sin(a) * far, spin = 720 * (Math.random() - .5);
    Object.assign(p.style, { left: x, top: y, background: PAPER[i % PAPER.length], borderRadius: i % 3 ? '2px' : '50%' });
    p.animate([
      { transform: 'scale(.3)', opacity: 1, easing: 'cubic-bezier(.1, .8, .3, 1)' },
      { transform: `translate(${dx}px, ${dy}px) rotate(${spin}deg)`, opacity: 1, offset: .35, easing: 'cubic-bezier(.4, 0, .9, .6)' },
      { transform: `translate(${dx * 1.25}px, ${dy + 420}px) rotate(${spin * 2.5}deg)`, opacity: 0 },
    ], { duration: 1900 + 700 * Math.random(), delay }).onfinish = () => p.remove();
    box.append(p);
  }
}
function celebrate(w, from, to, before, after, item) {
  const d = el('dialog', 'lvup'), card = el('div', 'lv-card'), pic = el('div', 'lv-pic'), now = sceneCard(w, after, 0, to, item.id);
  const title = el('h2', null, '축하합니다!'), step = el('p', 'lv-step'), list = el('div', 'lv-new');
  title.id = 'lvTitle'; d.setAttribute('aria-labelledby', title.id);
  step.append(el('span', null, `Lv.${from}`), el('i', null, '›'), el('b', null, `Lv.${to}`));
  const grown = grownOf(w, from, to);
  if (grown.length) list.append(el('small', null, '새로 생겼어요'), ...grown.map(n => el('span', null, n)));
  pic.append(now); card.append(title, step, pic, list, btn('g-btn', '확인', () => d.close())); d.append(card);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const old = sceneCard(w, before, 0, from), paper = el('div', 'lv-paper');
    old.classList.add('old'); old.setAttribute('aria-hidden', 'true'); pic.append(old); d.append(paper);
    old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, delay: TURN, fill: 'forwards' }).onfinish = () => old.remove();
    burst(paper, '28%', '46%', TURN); burst(paper, '72%', '40%', TURN + 380);
  }
  d.onclose = () => d.remove();
  document.body.append(d); d.showModal();
}

function openGarden() {
  const d = $('#sheet'), box = el('div', 'deco');
  const w = worldOf(current()), { groups, words } = WORLDS[w], bagNow = g => w === 'tank' ? g.tank : g;
  const inTab = k => ITEMS.filter(i => i.group === k), placedIn = k => inTab(k).find(i => bagNow(current()).placed[placeOf(i)] === i.id)?.id || null;
  let tab = groups[0][0], pick = placedIn(tab), scrollX = 0;
  const paint = () => {
    if (!d.open || !box.isConnected) { repaint = null; return; }
    const g = current(), bag = bagNow(g), coins = balance(g, ledgerNow(g)), item = pick && itemOf(pick);
    const has = item && owns(bag, pick), on = item && bag.placed[placeOf(item)] === pick, short = item && !has ? item.price - coins : 0;
    const view = item ? { ...bag.placed, [placeOf(item)]: pick } : bag.placed;
    const focus = box.contains(document.activeElement) && document.activeElement.dataset.k;
    const top = d.scrollTop;
    box.textContent = '';
    const tabs = el('div', 'g-tabs');
    groups.forEach(([k, label]) => {
      const b = btn('chip', label, () => { scrollX = tabs.scrollLeft; tab = k; pick = placedIn(k); paint(); });
      b.setAttribute('aria-pressed', String(k === tab)); b.dataset.k = 'tab-' + k; tabs.append(b);
    });
    const goods = el('div', 'goods');
    inTab(tab).forEach(i => {
      const b = btn('good', '', () => { pick = i.id; paint(); }), img = el('img');
      img.src = `garden/${i.id}-thumb.webp`; img.alt = ''; img.decoding = 'sync';
      const s = el('span');
      if (bag.placed[placeOf(i)] === i.id) { s.className = 'on'; s.textContent = words.on; }
      else if (owns(bag, i.id)) s.textContent = '보유';
      else s.append(el('i', 'coin'), String(i.price));
      b.append(img, i.name, s); b.setAttribute('aria-pressed', String(i.id === pick)); b.dataset.k = i.id; goods.append(b);
    });
    const mood = item && !item.box, label = !item ? '넣을 것을 골라 주세요' : on ? mood ? '되돌리기' : words.off : has ? mood ? '바꾸기' : words.put : !state.synced ? '연결되면 살 수 있습니다' : short > 0 ? `${short}코인 더 필요` : `${item.price}코인으로 ${mood ? '바꾸기' : words.buy}`;
    const act = btn('g-btn', label, () => {
      const placed = { ...bag.placed }, k = placeOf(item);
      if (on) { delete placed[k]; pick = null; } else placed[k] = pick;
      const next = { owned: has || on ? bag.owned : [...bag.owned, item.id], placed };
      const from = levelOf(w, spent(bag)).level, to = levelOf(w, spent(next)).level;
      garden.put(normGarden(g.id, { ...g, ...(w === 'tank' ? { tank: { ...g.tank, ...next } } : next) }));
      paint();
      if (to > from) celebrate(w, from, to, bag.placed, placed, item);
    });
    act.dataset.k = 'act'; act.disabled = !item || (!has && (short > 0 || !state.synced));
    const foot = el('div', 'g-act'); foot.append(act);
    const head = el('h2', null, '꾸미기');
    box.append(head, sceneCard(w, view, coins, levelOf(w, spent(bag)).level, item && !on ? pick : null), tabs, goods, foot);
    tabs.scrollLeft = scrollX; d.scrollTop = top;
    if (focus) { const f = box.querySelector(`[data-k="${focus}"]`); if (f) f.focus({ preventScroll: true }); }
  };
  d.textContent = ''; d.append(closeX(close), box);
  if (!d.open) d.showModal();
  repaint = paint; paint();
  d.querySelector('.sheet-x').focus({ preventScroll: true });
}
