// Settings sheet: account, push, install, backup.
import { $, el, btn } from '../ui.js';
import { ymd, today, newId } from '../dates.js';
import { CLOUD, sb, state, config, invoke } from '../store.js';
import { closeX } from '../editors.js';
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

function section(title) { const s = el('div', 'set-sec'); s.append(el('h3', null, title)); return s; }
const msgEl = () => el('div', 'set-msg');
function say(m, text, err) { m.textContent = text; m.className = 'set-msg' + (err ? ' err' : ''); }

export function openSettings() {
  const d = $('#sheet'); d.textContent = '';
  const wrap = el('div', 'ed');
  wrap.append(el('h2', null, '설정'));

  // ---- account ----
  if (CLOUD) {
    const s = section('계정');
    s.append(el('p', null, state.email ? `${state.email} 로 로그인됨` : ''));
    const a = el('div', 'acts');
    a.append(btn('btn', '로그아웃', async () => {
      const sub = await currentSub().catch(() => null);
      if (sub) { await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe().catch(() => {}); }
      d.close(); await sb.auth.signOut();
    }));
    s.append(a); wrap.append(s);
  }

  // ---- push ----
  if (CLOUD) {
    const s = section('알림');
    s.append(el('p', null, '약·영양제와 루틴에 정한 시간에 이 기기로 알림을 보냅니다.'));
    const a = el('div', 'acts'); const m = msgEl();
    const on = btn('btn primary', '이 기기에서 알림 켜기'), off = btn('btn', '알림 끄기'), test = btn('btn', '테스트 알림 받기');
    a.append(on, off, test); s.append(a, m); wrap.append(s);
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

  // ---- install ----
  {
    const s = section('앱으로 설치'); const p = el('p'); const a = el('div', 'acts');
    if (standalone()) p.textContent = '설치된 앱으로 실행 중입니다.';
    else if (installPrompt) { p.textContent = '이 기기에 앱으로 설치하면 아이콘으로 바로 열 수 있습니다.'; a.append(btn('btn', '이 기기에 설치', async () => { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; d.close(); })); }
    else if (isIOS) p.textContent = 'Safari 아래쪽의 공유 버튼 → ‘홈 화면에 추가’를 누르면 앱 아이콘이 생깁니다.';
    else p.textContent = 'Chrome·Edge 주소창 오른쪽의 설치 아이콘이나 브라우저 메뉴의 ‘앱 설치 / 홈 화면에 추가’를 누르세요.';
    s.append(p, a); wrap.append(s);
  }

  // ---- backup ----
  {
    const s = section('백업');
    s.append(el('p', null, '약·루틴과 목표를 JSON 파일로 내려받거나, 백업 파일에서 불러옵니다. 같은 항목은 파일 내용으로 덮어씁니다.'));
    const a = el('div', 'acts'); const m = msgEl();
    const file = el('input'); file.type = 'file'; file.accept = 'application/json,.json'; file.hidden = true;
    a.append(btn('btn', '내보내기', () => exportData(m)), btn('btn', '가져오기', () => file.click()), file);
    file.addEventListener('change', e => { const f = e.target.files[0]; if (f) importData(f, m); e.target.value = ''; });
    s.append(a, m); wrap.append(s);
  }

  const acts = el('div', 'ed-actions'); acts.append(el('span', 'spacer'), btn('btn', '닫기', () => d.close())); wrap.append(acts);
  d.append(closeX(() => d.close()), wrap);
  if (!d.open) d.showModal();
  d.querySelector('.sheet-x').focus({ preventScroll: true });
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
