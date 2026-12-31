// 설정: a menu grouped by purpose; each item opens its own page inside the same dialog.
import { $, el, btn } from '../ui.js';
import { ymd, today, newId } from '../dates.js';
import { CLOUD, sb, state, config, invoke } from '../store.js';
import { close, field, input } from '../editors.js';
import { userName, setName, showsTank } from './garden.js';
import { routines, goals, garden } from '../db.js';
import { normRoutine, normGoal } from '../model.js';

const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64ToBytes = s => { const p = '='.repeat((4 - s.length % 4) % 4); const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, c => c.charCodeAt(0)); };

let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });

export async function currentSub() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

const msgEl = () => el('div', 'set-msg');
function say(m, text, err) { m.textContent = text; m.className = 'set-msg' + (err ? ' err' : ''); }
const para = text => el('p', null, text);
function info(label, value, ...more) { const r = el('div', 'set-info'); r.append(el('span', null, label), el('b', null, value), ...more); return r; }

// ---------- pages ----------
function accountPage(box) {
  box.append(info('이름', userName() || '–', btn('btn', '바꾸기', () => { close(); window.dispatchEvent(new Event('planner:rename')); })));
  if (!CLOUD) return;
  box.append(info('이메일', state.email));
  const a = el('div', 'acts');
  a.append(btn('btn danger', '로그아웃', async () => {
    const sub = await currentSub().catch(() => null);
    if (sub) { await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe().catch(() => {}); }
    close(); await sb.auth.signOut();
  }));
  box.append(a);
}

function passwordPage(box) {
  const form = el('form', 'set-form'), m = msgEl(), pw = (id, auto) => input(id, 'password', '', { autocomplete: auto });
  const now = pw('pw-now', 'current-password'), next = pw('pw-next', 'new-password'), again = pw('pw-again', 'new-password');
  const go = el('button', 'btn primary', '비밀번호 바꾸기'); go.type = 'submit'; form.noValidate = true; m.setAttribute('role', 'status');
  form.append(para('같은 계정을 쓰는 영어 공부 앱의 비밀번호도 함께 바뀝니다.'), field('현재 비밀번호', now, 'pw-now'), field('새 비밀번호 (8자 이상)', next, 'pw-next'), field('새 비밀번호 확인', again, 'pw-again'), m, go);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!now.value) return say(m, '현재 비밀번호를 입력하세요.', true);
    if (next.value.length < 8) return say(m, '새 비밀번호는 8자 이상이어야 합니다.', true);
    if (next.value !== again.value) return say(m, '새 비밀번호가 서로 다릅니다.', true);
    if (next.value === now.value) return say(m, '지금과 다른 비밀번호를 입력하세요.', true);
    go.disabled = true; say(m, '바꾸는 중…');
    try {
      const check = await sb.auth.signInWithPassword({ email: state.email, password: now.value });
      if (check.error) { say(m, /invalid login/i.test(check.error.message) ? '현재 비밀번호가 맞지 않습니다.' : `확인하지 못했습니다: ${check.error.message}`, true); return; }
      const { error } = await sb.auth.updateUser({ password: next.value });
      if (error) { say(m, `바꾸지 못했습니다: ${error.message}`, true); return; }
      form.reset(); say(m, '비밀번호를 바꿨습니다.');
    } catch { say(m, '서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.', true); }
    finally { go.disabled = false; }
  });
  box.append(form);
}

function pushPage(box) {
  box.append(para('약·영양제와 루틴에 정한 시간에 이 기기로 알림을 보냅니다.'));
  const a = el('div', 'acts'); const m = msgEl();
  const on = btn('btn primary', '이 기기에서 알림 켜기'), off = btn('btn', '알림 끄기'), test = btn('btn', '테스트 알림 받기');
  a.append(on, off, test); box.append(a, m);
  const paint = async () => {
    on.hidden = off.hidden = test.hidden = true;
    if (isIOS && !standalone()) return say(m, 'iPhone은 먼저 Safari 공유 → ‘홈 화면에 추가’로 설치하고, 홈 화면 아이콘으로 연 다음 알림을 켤 수 있습니다.');
    if (!pushSupported()) return say(m, '이 브라우저는 푸시 알림을 지원하지 않습니다.');
    if (Notification.permission === 'denied') return say(m, '이 기기에서 알림이 차단되어 있습니다. 브라우저나 휴대폰 설정에서 이 앱의 알림을 허용해 주세요.', true);
    const sub = await currentSub();
    if (sub) { off.hidden = test.hidden = false; say(m, '이 기기에서 알림이 켜져 있습니다.'); } else { on.hidden = false; say(m, ''); }
  };
  on.addEventListener('click', async () => {
    try {
      say(m, '알림 권한을 요청하는 중…');
      if (await Notification.requestPermission() !== 'granted') { say(m, '알림 권한이 허용되지 않았습니다.', true); return paint(); }
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(config.vapidPublicKey) });
      const j = sub.toJSON();
      const { error } = await sb.from('push_subscriptions').upsert({ endpoint: j.endpoint, user_id: state.uid, p256dh: j.keys.p256dh, auth: j.keys.auth, user_agent: navigator.userAgent.slice(0, 200) });
      if (error) throw error;
      await paint(); say(m, '알림을 켰습니다. ‘테스트 알림 받기’로 확인해 보세요.');
    } catch (e) { say(m, `알림을 켜지 못했습니다: ${(e && e.message) || e}`, true); }
  });
  off.addEventListener('click', async () => {
    try { const sub = await currentSub(); if (sub) { await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); } await paint(); say(m, '이 기기의 알림을 껐습니다.'); }
    catch (e) { say(m, `알림을 끄지 못했습니다: ${(e && e.message) || e}`, true); }
  });
  test.addEventListener('click', async () => {
    say(m, '테스트 알림을 보내는 중…');
    try {
      const { data, error } = await invoke('event-reminders');
      if (error) throw error;
      say(m, data && data.sent ? `보냈습니다 (${data.sent}대). 몇 초 안에 도착합니다.` : '보낼 기기를 찾지 못했습니다. 알림을 껐다가 다시 켜 보세요.', !(data && data.sent));
    } catch (e) { say(m, `테스트 알림을 보내지 못했습니다: ${(e && e.message) || e}`, true); }
  });
  paint();
}

function radios(name, title, options, now, onPick) {
  const list = el('div', 'set-pick'); list.setAttribute('role', 'radiogroup'); list.setAttribute('aria-label', title);
  options.forEach(([v, label]) => {
    const l = el('label', null, label), i = input(name + '-' + v, 'radio', v, { name }); i.checked = v === now;
    i.addEventListener('change', () => onPick(v));
    l.append(i); list.append(l);
  });
  return list;
}
function themePage(box) {
  box.append(radios('theme', '화면 테마', [['light', '밝게'], ['dark', '어둡게'], ['auto', '기기 설정에 맞추기']], localStorage.getItem('wcp:theme') || 'light', v => { localStorage.setItem('wcp:theme', v); window.applyTheme(); }));
}
function worldPage(box) {
  const list = radios('world', '키우기', [['garden', '정원'], ['tank', '어항']], showsTank() ? 'tank' : 'garden', v => setName(userName(), v === 'tank'));
  box.append(list);
  if (state.synced) return; // changing it with old data could undo a purchase made on another device
  list.querySelectorAll('input').forEach(i => { i.disabled = true; });
  box.append(para('인터넷에 연결되면 바꿀 수 있습니다.'));
}

function installPage(box) {
  const p = el('p'), a = el('div', 'acts');
  if (standalone()) p.textContent = '설치된 앱으로 실행 중입니다.';
  else if (installPrompt) { p.textContent = '이 기기에 앱으로 설치하면 아이콘으로 바로 열 수 있습니다.'; a.append(btn('btn', '이 기기에 설치', async () => { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; close(); })); }
  else if (isIOS) p.textContent = 'Safari 아래쪽의 공유 버튼 → ‘홈 화면에 추가’를 누르면 앱 아이콘이 생깁니다.';
  else p.textContent = 'Chrome·Edge 주소창 오른쪽의 설치 아이콘이나 브라우저 메뉴의 ‘앱 설치 / 홈 화면에 추가’를 누르세요.';
  box.append(p, a);
}

function backupPage(box) {
  const a = el('div', 'acts'), m = msgEl(), file = el('input'); file.type = 'file'; file.accept = 'application/json,.json'; file.hidden = true;
  a.append(btn('btn', '내보내기', () => exportData(m)), btn('btn', '가져오기', () => file.click()), file);
  file.addEventListener('change', e => { const f = e.target.files[0]; if (f) importData(f, m); e.target.value = ''; });
  box.append(para('약·루틴과 목표를 파일로 내려받거나, 백업 파일에서 불러옵니다. 같은 항목은 파일 내용으로 덮어씁니다.'), a, m);
}

function aboutPage(box) {
  const ver = info('버전', '–');
  box.append(info('앱', '오늘도 한칸'), ver, info('개발자', '4WON'), info('이메일', '4won.418@gmail.com'));
  if ('caches' in window) caches.keys().then(k => { const v = k.map(n => +(n.match(/^wcp-v(\d+)$/)?.[1] || 0)); if (Math.max(0, ...v)) ver.querySelector('b').textContent = Math.max(...v); }).catch(() => {});
}

// ---------- menu ----------
const ICON = {
  user: '<circle cx="12" cy="8" r="4.2"/><path d="M3.8 20.5c.5-4.6 3.9-7 8.2-7s7.7 2.4 8.2 7z"/>',
  lock: '<path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4.5" y="10" width="15" height="11" rx="3"/>',
  bell: '<path d="M12 2.8a6.2 6.2 0 0 0-6.2 6.2c0 4.5-1.3 6-2.3 7.3-.5.7 0 1.7.9 1.7h15.2c.9 0 1.4-1 .9-1.7-1-1.3-2.3-2.8-2.3-7.3A6.2 6.2 0 0 0 12 2.8z"/><path d="M9.3 19.5a2.8 2.8 0 0 0 5.4 0z"/>',
  sun: '<circle cx="12" cy="12" r="4.6"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  leaf: '<path d="M12.9 21v-6.2c4.9.2 8-2.6 8.1-8.3-4.7-.2-7.5 1.7-8.5 5.2C11.6 7.2 8.5 4.5 3 4.7c0 6.2 3.2 9.3 8.1 9.3v7z"/>',
  phone: '<path d="M8.5 2h7A2.5 2.5 0 0 1 18 4.5v15a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 19.5v-15A2.5 2.5 0 0 1 8.5 2zm2 16.2v1.6h3v-1.6z"/>',
  box: '<rect x="2.8" y="3.8" width="18.4" height="5" rx="1.8"/><path d="M4.3 10.3h15.4v7.9a2.8 2.8 0 0 1-2.8 2.8H7.1a2.8 2.8 0 0 1-2.8-2.8zm5.2 2.4v1.9h5v-1.9z" fill-rule="evenodd"/>',
  code: '<path d="M8.3 6.5 2.8 12l5.5 5.5M15.7 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
};
const MENU = [
  ['내 정보', [['계정 정보', 'user', 'blue', accountPage], CLOUD && ['비밀번호 변경', 'lock', 'green', passwordPage]]],
  ['앱 사용', [CLOUD && ['알림 설정', 'bell', 'amber', pushPage], ['키우기', 'leaf', 'green', worldPage], ['화면 테마', 'sun', 'violet', themePage], ['앱 설치', 'phone', 'teal', installPage]]],
  ['데이터', [['백업', 'box', 'orange', backupPage]]],
  ['앱 정보', [['개발자 정보', 'code', 'slate', aboutPage]]],
];
function show(title, onBack, build, cls = '') {
  const d = $('#sheet'), page = el('div', 'set-page ' + cls), head = el('header', 'set-head'), back = btn('set-back', '', onBack);
  back.setAttribute('aria-label', '뒤로'); back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  head.append(back, el('h2', null, title)); page.append(head); build(page);
  d.textContent = ''; d.append(page); d.scrollTop = 0; d.classList.add('set');
  if (!d.open) { d.showModal(); d.addEventListener('close', () => d.classList.remove('set'), { once: true }); }
  return back;
}
export function openSettings(from) {
  const back = show('설정', close, page => MENU.forEach(([title, rows]) => {
    const card = el('section', 'set-card'); card.append(el('h3', null, title));
    rows.filter(Boolean).forEach(([label, icon, color, build]) => {
      const b = btn('set-row', '', () => show(label, () => openSettings(label), p => { const box = el('div', 'set-body'); p.append(box); build(box); }, 'sub').focus({ preventScroll: true })), i = el('span', 'set-ic');
      i.style.setProperty('--c', `var(--tag-${color})`); i.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[icon]}</svg>`;
      b.append(i, label); b.dataset.row = label; card.append(b);
    });
    page.append(card);
  }), typeof from === 'string' ? 'back' : '');
  ((typeof from === 'string' && $('#sheet').querySelector(`[data-row="${from}"]`)) || back).focus({ preventScroll: true });
}

// ---------- backup ----------
function exportData(m) {
  const data = {
    app: 'weekly-check-planner', version: 3, exported: new Date().toISOString(),
    routines: routines.all(), goals: goals.all(), garden: garden.all(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `오늘도한칸-백업-${ymd(today())}.json`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  say(m, `약·루틴 ${data.routines.length}개, 목표 ${data.goals.length}개를 내보냈습니다.`);
}
async function importData(file, m) {
  try {
    const parsed = JSON.parse(await file.text());
    const take = (list, coll, norm, idPrefix) => {
      let n = 0;
      (Array.isArray(list) ? list : []).forEach(o => {
        if (!o || typeof o !== 'object') return;
        const id = typeof o.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(o.id) ? o.id : newId(idPrefix);
        coll.put(norm(id, o)); n++;
      });
      return n;
    };
    const n = take(parsed.routines, routines, normRoutine, 'r') + take(parsed.goals, goals, normGoal, 'g');
    if (!n) throw new Error('불러올 항목을 찾지 못했습니다');
    say(m, `${n}개 항목을 불러왔습니다.`);
  } catch (e) { say(m, `불러오지 못했습니다: ${e.message}`, true); }
}
