// The garden or aquarium on 홈 and its 꾸미기 dialog: preview an item, buy it with coins, place it or put it away.
import { $, el, btn } from '../ui.js';
import { today, ymd } from '../dates.js';
import { dayRate, weeklyOn } from '../model.js';
import { WORLDS, ITEMS, sceneOf, itemOf, placeOf, owns, gardenOf, worldOf, bagOf, normGarden, ledgerOf, spent, balance, levelOf } from '../rewards.js';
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
  tree: ['sway', 7], blossom: ['sway', 8],
  nemo: ['swim', 9], tang: ['swim', 11], puffer: ['swim', 13], school: ['swim', 8], turtle: ['swim', 15], seahorse: ['bob', 6], octopus: ['breathe', 3.5], seaweed: ['sway', 5], bubbles: ['rise', 5],
};
function layer(item, cls) {
  const i = el('img', cls);
  i.src = `garden/${item.id}.webp`; i.alt = ''; i.decoding = 'sync';
  const [left, top, width, height] = item.box;
  Object.assign(i.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%`, zIndex: item.z });
  if (!cls && MOVES[item.id]) {
    const [name, sec] = MOVES[item.id];
    i.className = 'mv'; i.style.setProperty('--mv', `g-${name} ${sec}s ${-performance.now() / 1000}s`); // one clock, so a redraw goes on where it was
  }
  return i;
}
function sceneCard(w, placed, coins, level, freshId) {
  const t = today(), day = dayRate(routines.all().filter(r => !weeklyOn(r, t)), t);
  const { base: pic, items } = sceneOf(w, level, placed, day.total && day.met === day.total);
  const card = el('div', 'garden'), scene = el('div', 'scene'), base = el('img', 'base');
  base.src = `garden/${pic}.webp`; base.alt = ''; base.decoding = 'sync';
  scene.setAttribute('role', 'img');
  scene.setAttribute('aria-label', [WORLDS[w].name, ...(w === 'garden' ? ['강아지'] : []), ...items.map(i => i.name)].join(', '));
  scene.append(base, ...items.map(i => layer(i, i.id === freshId ? 'drop' : null)));
  if (w === 'garden') scene.append(dogEl());
  const lv = el('div', 'g-chip g-lv'); lv.append(el('b', null, `Lv.${level}`));
  const c = el('div', 'g-chip g-coin'); c.append(el('i', 'coin'), String(coins)); c.setAttribute('aria-label', `코인 ${coins}`); c.setAttribute('role', 'img');
  card.append(scene, lv, c);
  return card;
}

export const userName = () => current().name;
export const gardenName = () => userName() ? gardenOf(userName(), worldOf(current())) : '오늘도 한칸';

export const showsTank = () => current().tank.on;
export const setName = (name, on = showsTank()) => garden.put(normGarden(rowId(), { ...current(), name, tank: { ...current().tank, on } }));

export function gardenCard() {
  const g = current(), ledger = ledgerNow(g), bag = bagOf(g), lv = levelOf(worldOf(g), spent(bag));
  const card = sceneCard(worldOf(g), bag.placed, balance(g, ledger), lv.level);
  const foot = el('div', 'g-foot'), d = el('div');
  d.append(barEl(`${lv.rate * 100}%`), el('small', null, lv.left ? `${lv.left}코인 더 쓰면 다음 레벨` : '최고 레벨'));
  foot.append(d, btn('g-btn', '꾸미기', openGarden)); card.append(foot);
  return card;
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
    const label = !item ? '넣을 것을 골라 주세요' : on ? words.off : has ? words.put : !state.synced ? '연결되면 살 수 있습니다' : short > 0 ? `${short}코인 더 필요` : `${item.price}코인으로 ${words.buy}`;
    const act = btn('g-btn', label, () => {
      const placed = { ...bag.placed }, k = placeOf(item);
      if (on) { delete placed[k]; pick = null; } else placed[k] = pick;
      const next = { owned: has || on ? bag.owned : [...bag.owned, item.id], placed };
      garden.put(normGarden(g.id, { ...g, ...(w === 'tank' ? { tank: { ...g.tank, ...next } } : next) }));
      paint();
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
