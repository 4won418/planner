// 앱 설치: how to put the app on the home screen of this phone. Shown once on the first visit; 설정 → 앱 설치 keeps it.
import { $, el, btn } from '../ui.js';
import { open, close } from '../editors.js';

const UA = navigator.userAgent, KEY = 'wcp:install';
export const isIOS = /iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isAndroid = /android/i.test(UA);
// Browsers inside other apps cannot install anything.
const inApp = /KAKAOTALK|NAVER\(|DaumApps|Instagram|FBAN|FBAV|\bLine\/|; wv\)/i.test(UA);

let prompt = null, repaint = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; repaint?.(); });
window.addEventListener('appinstalled', () => { prompt = null; if ($('#sheet .ins')) close(); });

const ICON = {
  share: '<path d="M12 15V3.5M8 7l4-4 4 4M8 10.5H6.5v10h11v-10H16"/>',
  add: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  dots: '<path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3.4"/>',
  bars: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
  out: '<path d="M13.5 4.5h6v6M19 5l-8.5 8.5M9.5 5.5h-4v13h13v-4"/>',
};
function steps() {
  if (inApp) return [['dots', '화면의 메뉴 버튼을 누르고 ‘다른 브라우저로 열기’를 고르세요.'], ['out', `메뉴가 없으면 주소를 복사해 ‘${isIOS ? 'Safari' : 'Chrome'}’에 붙여 넣으세요.`]];
  if (isIOS) return [['share', '공유 버튼을 누르세요. 안 보이면 주소창 옆 메뉴 버튼을 누르고 ‘공유’를 고르세요.'], ['add', '목록을 아래로 내려 ‘홈 화면에 추가’를 누르세요.'], ['done', '‘웹 앱으로 열기’가 보이면 켜고 ‘추가’를 누르세요.']];
  if (/SamsungBrowser/i.test(UA)) return [['bars', '화면 아래 메뉴 버튼을 누르세요.'], ['add', '‘현재 페이지 추가’를 누르고 ‘홈 화면’을 고르세요.'], ['done', '‘추가’를 누르세요.']];
  if (!isAndroid) return [['add', '주소창 오른쪽의 설치 아이콘이나 브라우저 메뉴의 ‘앱 설치’를 누르세요.']];
  return [['dots', '주소창 오른쪽 메뉴 버튼을 누르세요.'], ['add', '‘설치 및 바로가기 만들기’ 또는 ‘홈 화면에 추가’를 누르세요.'], ['done', '‘설치’를 누르세요.']];
}
// Fills box for this phone, and again when Android offers its own install button a moment later.
export function installGuide(box) {
  const paint = () => {
    box.textContent = '';
    if (prompt && !inApp) {
      box.append(btn('btn primary ins-go', '앱 설치하기', async () => { const p = prompt; prompt = null; p.prompt(); const { outcome } = await p.userChoice; if (outcome === 'accepted') close(); else paint(); }));
      return;
    }
    const list = el('ol', 'ins');
    steps().forEach(([icon, text]) => {
      const li = el('li'), ic = el('span', 'ins-ic'), p = el('p');
      ic.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[icon]}</svg>`;
      text.split(/[‘’]/).forEach((t, i) => p.append(i % 2 ? el('b', null, t) : t));
      li.append(ic, p); list.append(li);
    });
    box.append(list);
    if (inApp) {
      const url = new URL('./', location.href).href, b = btn('btn primary ins-go', '주소 복사', async () => { try { await navigator.clipboard.writeText(url); b.textContent = '복사했습니다'; } catch { b.replaceWith(el('p', 'hint', url)); } });
      box.append(b);
    } else if (isIOS) box.append(el('p', 'hint', '홈 화면 아이콘으로 처음 열면 로그인을 한 번 해야 합니다.'));
  };
  repaint = () => { if (box.isConnected) paint(); };
  paint();
}
export function offerInstall() {
  if (!(isIOS || isAndroid) || standalone() || $('#sheet').open) return;
  try { if (localStorage.getItem(KEY)) return; localStorage.setItem(KEY, '1'); } catch { return; }
  open('앱 설치', form => { const box = el('div', 'ins-box'); form.append(box); installGuide(box); });
}
