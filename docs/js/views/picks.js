// 추천 영양제: age and sex once, then cards with the products in supplement_picks. The answers stay on this device.
import { el, btn } from '../ui.js';
import { open, input } from '../editors.js';
import { state, sb } from '../store.js';
import { SLOTS } from '../model.js';
import { findSupplement } from '../supplements.js';
import { AGES, SEXES, okProfile, canBePregnant, picksFor, shopRow } from '../picks.js';
import { openPill } from './care.js';

const key = () => `wcp:${state.uid || 'local'}:picks`;
const load = () => { try { const p = JSON.parse(localStorage.getItem(key())); return okProfile(p) ? p : null; } catch { return null; } };

function choices(label, name, type, list, on) {
  const f = el('div', 'field'), box = el('div', 'chips'); box.setAttribute('role', type === 'radio' ? 'radiogroup' : 'group'); box.setAttribute('aria-label', label);
  list.forEach(([v, text]) => {
    const l = el('label', 'chip-check'), c = input(`${name}-${v}`, type, v); c.name = name; c.checked = on(v);
    l.append(c, text); box.append(l);
  });
  f.append(el('span', 'lbl', label), box); return f;
}

function ask() {
  const p = load() || {};
  open('추천 영양제', form => {
    const extra = choices('해당하는 것', 'k-more', 'checkbox', [['pregnant', '임신 준비 · 임신 중'], ['meds', '먹는 약이 있음']], v => !!p[v]);
    const hint = el('p', 'quiet err'); hint.setAttribute('role', 'alert');
    const go = el('button', 'btn primary', '추천 보기'); go.type = 'submit';
    form.append(choices('나이', 'k-age', 'radio', AGES, v => p.age === v), choices('성별', 'k-sex', 'radio', SEXES, v => p.sex === v), extra, hint, go);
    const preg = form.querySelector('#k-more-pregnant');
    const paint = () => { const q = n => (form.querySelector(`[name=${n}]:checked`) || {}).value, a = { age: q('k-age'), sex: q('k-sex') }; preg.parentElement.hidden = okProfile(a) && !canBePregnant(a); };
    form.addEventListener('change', paint); paint();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const picked = n => (form.querySelector(`[name=${n}]:checked`) || {}).value;
      const next = { age: picked('k-age'), sex: picked('k-sex'), pregnant: preg.checked, meds: form.querySelector('#k-more-meds').checked };
      next.pregnant = next.pregnant && canBePregnant(next);
      if (!okProfile(next)) { hint.textContent = '나이와 성별을 골라 주세요.'; return; }
      try { localStorage.setItem(key(), JSON.stringify(next)); } catch {}
      show(next);
    });
  });
}

async function loadShop() {
  if (!sb) return [];
  const { data, error } = await sb.from('supplement_picks').select('supplement,type,product,reason,price,count,url,image,checked_at');
  return error ? [] : data;
}
const NO_PICTURE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l10-10a4.95 4.95 0 0 1 7 7zM8.5 8.5l7 7"/></svg>';
const linkTo = (cls, url) => { const a = el('a', cls); a.href = url; a.target = '_blank'; a.rel = 'sponsored noopener'; return a; };
function shopCard(p) {
  const a = linkTo('sup-shop', p.url), pic = el('span', 'sup-pic'), none = () => { pic.innerHTML = NO_PICTURE; };
  if (p.image) { const i = el('img'); i.alt = ''; i.loading = 'lazy'; i.addEventListener('error', none); i.src = p.image; pic.append(i); } else none();
  a.append(el('span', 'sup-tag', p.type), pic, el('b', null, p.name));
  if (p.why) a.append(el('small', null, p.why));
  if (p.price) a.append(el('span', 'sup-price', p.price));
  if (p.unit) a.append(el('small', null, p.unit));
  return a;
}
function searchLink(name) {
  const a = linkTo('sup-find', `https://www.coupang.com/np/search?q=${encodeURIComponent(name + ' 영양제')}`);
  a.append(el('span', null, `${name} 찾아보기`), el('small', null, '쿠팡')); return a;
}

function show(p) {
  open('추천 영양제', form => {
    const who = el('div', 'sup-who');
    who.append(el('span', null, [AGES.find(a => a[0] === p.age)[1], SEXES.find(s => s[0] === p.sex)[1], p.pregnant && '임신 준비 · 임신 중', p.meds && '먹는 약 있음'].filter(Boolean).join(' · ')), btn('btn ghost', '바꾸기', ask));
    form.append(who);
    if (p.pregnant) form.append(el('div', 'hint', '임신 준비 중이거나 임신 중이라면 먹기 전에 산부인과에서 확인하세요.'));
    if (p.meds) form.append(el('div', 'hint', '먹는 약과 맞지 않을 수 있어요. 먹기 전에 의사나 약사에게 확인하세요.'));
    const ad = el('div', 'hint', '쿠팡 링크로 구매하면 쿠팡 파트너스 활동으로 일정액의 수수료를 제공받습니다.'); ad.hidden = true; form.append(ad);
    const shops = new Map();
    picksFor(p).forEach(x => {
      const c = el('section', 'sup'), h = el('div', 'sup-head'), s = findSupplement(x.name), d = el('dl');
      const title = el('h3', null, x.name); title.append(el('span', `sup-tier ${{ 필수: 'sup-must', 추천: 'sup-rec' }[x.tier] || ''}`, x.tier));
      h.append(title, btn('btn', '추가', () => openPill(null, x.name)));
      [['이유', x.why], ['효과', x.good], ['하루', x.dose], ['시간', `${SLOTS.find(v => v[0] === s[1])[1]}, ${s[2]}`], ['주의', x.care]].forEach(([k, v]) => d.append(el('dt', null, k), el('dd', null, v)));
      const shop = el('div', 'sup-shops'); shop.append(searchLink(x.name)); shops.set(x.name, shop);
      c.append(h, d, shop); form.append(c);
    });
    form.append(el('p', 'quiet', '먹는 개수는 제품 라벨을 따르세요. 치료 목적이라면 의사나 약사와 상담하세요.'));
    loadShop().then(rows => {
      const found = rows.flatMap(r => { const s = shopRow(r); return s && shops.has(r.supplement) ? [[shops.get(r.supplement), s]] : []; });
      new Set(found.map(f => f[0])).forEach(box => box.replaceChildren(...found.filter(f => f[0] === box).map(f => f[1]).sort((a, b) => a.type < b.type ? -1 : 1).map(shopCard)));
      ad.hidden = !found.some(f => f[1].partner);
    }).catch(() => {});
  });
}

export const openPicks = () => { const p = load(); if (p) show(p); else ask(); };
