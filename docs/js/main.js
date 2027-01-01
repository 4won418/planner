import { $, $$, el, btn, showBanner, hideBanner } from './ui.js';
import { CLOUD, sb, state, config, onChange, startLocal, startSession, stopSession, refresh, flush, pendingCount } from './store.js';
import { renderDashboard } from './views/dashboard.js';
import { renderCalendar, wireCalendar } from './views/calendar.js';
import { openAdd, openGoal, openGoals, goalPct } from './views/care.js';
import { saveCoins, gardenName, userName, setName, worldMenu } from './views/garden.js';
import { openSettings } from './views/settings.js';
import { offerInstall } from './views/install.js';

const VIEWS = ['home', 'calendar'];
let view = 'home';

function setView(v) {
  closeMenu(); pageY = page().scrollTop = 0;
  view = v;
  history.replaceState(null, '', '#' + view);
  render();
  window.scrollTo(0, 0);
}

// Phone menu: menu and page slide together. While body has .menu-open the page is its own scroll box, so it keeps its place;
// .menu-in is where they rest, and .menu-open goes only after the slide back has finished.
const page = () => $('.mainarea'), bodyCls = () => document.body.classList, menuOpen = () => bodyCls().contains('menu-in');
let pageY = 0, byKey = false; // focus moves only for keyboard users, so a tap leaves no ring
const setMenu = on => {
  bodyCls().toggle('menu-in', on);
  page().inert = $('.bottom-nav').inert = on;
  $('#menuBtn').setAttribute('aria-expanded', String(on));
};
function openMenu(e) {
  byKey = e.detail === 0;
  if (!bodyCls().contains('menu-open')) {
    pageY = window.scrollY;
    bodyCls().add('menu-open');
    page().scrollTop = pageY;
    page().getBoundingClientRect(); // start the slide from the closed position
  }
  setMenu(true);
  if (byKey) $('.side-nav button').focus({ preventScroll: true });
}
function closeMenu() {
  if (!menuOpen()) return;
  setMenu(false);
  if (byKey) $('#menuBtn').focus({ preventScroll: true });
  Promise.allSettled(page().getAnimations().map(a => a.finished)).then(() => {
    if (menuOpen() || !bodyCls().contains('menu-open')) return;
    bodyCls().remove('menu-open');
    window.scrollTo(0, pageY);
  });
}

function render() {
  if ($('#main').hidden) return;
  $$('[data-view]').forEach(b => b.setAttribute('aria-current', String(b.dataset.view === view)));
  VIEWS.forEach(v => { $('#view-' + v).hidden = v !== view; });
  document.body.dataset.view = view;
  $$('.js-garden-name').forEach(n => { n.textContent = gardenName(); });
  renderSideGoals();
  if (view === 'home') renderDashboard(); else renderCalendar();
  updateSync();
}

function renderSideGoals() {
  const box = $('#sideGoals'); box.textContent = '';
  openGoals().forEach(g => {
    const b = btn('side-proj', '', () => openGoal(g.id));
    b.append(el('span', 'dot c-blue'), el('span', 'side-proj-name', g.title), el('span', 'side-count', goalPct(g)));
    box.append(b);
  });
}

function updateSync() {
  let cls = 'sync-dot', text;
  if (!CLOUD) text = '이 기기에만 저장됩니다';
  else if (!state.uid) return;
  else {
    const n = pendingCount();
    if (state.syncError) { cls += ' err'; text = `동기화 오류 · 변경 ${n}건 대기`; }
    else if (!navigator.onLine) { cls += ' wait'; text = n ? `오프라인 · 변경 ${n}건 대기` : '오프라인'; }
    else if (n || state.flushing) { cls += ' wait'; text = '저장 중…'; }
    else { cls += ' ok'; text = '동기화됨'; }
  }
  $$('.js-sync-dot').forEach(d => { d.className = cls + ' js-sync-dot'; });
  $$('.js-sync-note').forEach(n => { n.textContent = text; });
  if (state.syncError) showBanner(`서버에 저장하지 못했습니다: ${state.syncError}. 연결이 돌아오면 다시 시도합니다.`, true, 'sync');
  else hideBanner('sync');
}

// ---------- auth ----------
const AUTH_ERRORS = [
  [/invalid login credentials/i, '이메일 또는 비밀번호가 맞지 않습니다.'],
  [/email not confirmed/i, '메일 인증이 아직 안 됐습니다. 받은 메일의 링크를 누른 뒤 다시 로그인하세요.'],
  [/signups? not allowed|signup is disabled/i, '새 가입이 막혀 있습니다. 기존 계정으로 로그인하세요.'],
  [/already registered/i, '이미 가입된 이메일입니다. 로그인하세요.'],
  [/password should be at least/i, '비밀번호는 8자 이상이어야 합니다.'],
  [/rate limit/i, '시도가 너무 많습니다. 잠시 후 다시 해 주세요.'],
];
const authErr = e => { const m = (e && e.message) || ''; const hit = AUTH_ERRORS.find(([re]) => re.test(m)); return hit ? hit[1] : `로그인하지 못했습니다: ${m}`; };
let authMode = 'login';
function placeGoogle(mode) { // one button, on the first screen or in the sign-up form
  const b = $('#authGoogle'), up = mode === 'signup';
  b.lastChild.textContent = up ? '구글로 가입하기' : '구글로 계속하기';
  if (up) $('#authBack').before(b); else $('#startMsg').after(b);
}
function authStep(mode) { // null: back to the two buttons
  $('#authStart').hidden = !!mode; $('#authForm').hidden = !mode; $('#auth').classList.toggle('typing', !!mode);
  $('#authMsg').textContent = ''; placeGoogle(mode);
  if (!mode) { $(authMode === 'signup' ? '#authSignup' : '#authLogin').focus(); return; }
  authMode = mode; $('#authGo').textContent = mode === 'signup' ? '가입하기' : '로그인';
  $('#a-pw').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
  $('#a-email').focus();
}
async function onAuth(mode) {
  const email = $('#a-email').value.trim(), password = $('#a-pw').value, msg = $('#authMsg');
  msg.className = 'auth-msg err';
  if (!email || !email.includes('@')) { msg.textContent = '이메일을 입력하세요.'; return; }
  if (password.length < 8) { msg.textContent = '비밀번호는 8자 이상이어야 합니다.'; return; }
  msg.className = 'auth-msg'; msg.textContent = mode === 'signup' ? '가입하는 중…' : '로그인하는 중…';
  $('#authGo').disabled = true;
  try {
    const res = mode === 'signup'
      ? await sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } })
      : await sb.auth.signInWithPassword({ email, password });
    if (res.error) { msg.className = 'auth-msg err'; msg.textContent = authErr(res.error); }
    else if (mode === 'signup' && !res.data.session) msg.textContent = '확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 여기서 로그인하세요.';
    else msg.textContent = '불러오는 중…'; // stays until gate() opens the home screen
  } catch (e) { msg.className = 'auth-msg err'; msg.textContent = '서버에 연결하지 못했습니다. 인터넷 연결을 확인하세요.'; }
  finally { $('#authGo').disabled = false; }
}
// Google sends the ID token straight back to this address, so its screen names the app's address and not the server's.
// nonce: Google gets its hash and the server checks the original; state: the answer must belong to a sign-in started here.
const G_KEY = 'wcp:google', hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
async function onGoogle() {
  const nonce = hex(crypto.getRandomValues(new Uint8Array(16))), st = hex(crypto.getRandomValues(new Uint8Array(16)));
  localStorage.setItem(G_KEY, JSON.stringify({ nonce, st }));
  location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
    client_id: config.googleClientId, redirect_uri: new URL('./', location.href).href, response_type: 'id_token', scope: 'openid email profile',
    nonce: hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce))), state: st, prompt: 'select_account',
  });
}
async function googleBack(back) { // #id_token=… or #error=…
  const msg = $('#startMsg'); let sent = null;
  try { sent = JSON.parse(localStorage.getItem(G_KEY)); } catch {}
  localStorage.removeItem(G_KEY); history.replaceState(null, '', location.pathname);
  if (back.has('error')) { msg.textContent = back.get('error') === 'access_denied' ? '구글 로그인을 취소했습니다.' : authErr({ message: back.get('error_description') || back.get('error') }); return; }
  if (!sent || sent.st !== back.get('state')) { msg.textContent = '구글 로그인을 확인하지 못했습니다. 다시 눌러 주세요.'; return; }
  msg.className = 'auth-msg'; msg.textContent = '로그인하는 중…';
  const { error } = await sb.auth.signInWithIdToken({ provider: 'google', token: back.get('id_token'), nonce: sent.nonce }).catch(e => ({ error: e }));
  msg.className = 'auth-msg err'; msg.textContent = error ? authErr(error) : '';
}
// The login screen also covers the home screen: two hops while the app opens, and the question for the user's name.
// gate() decides when it may go: there must be a name, and it is asked only after a sync, so an existing one is never overwritten.
const SPLASH_MS = 1800; // .2s + 1.6s, as in styles.css (.splash)
const cover = () => $('#auth').classList, still = matchMedia('(prefers-reduced-motion: reduce)');
let splashEnd = 0, renaming = false, opening = null;
function hop() { cover().add('cover', 'splash'); $('#auth').hidden = false; splashEnd = still.matches ? 0 : performance.now() + SPLASH_MS; }
function askName() {
  if ($('#auth').hidden) hop();
  cover().add('cover', 'naming'); $('#main').inert = true;
  const input = $('#a-name'); input.value = userName();
  $('#nameGo').textContent = renaming ? '바꾸기' : '다음'; $('#nameGo').disabled = !input.value; $('#nameBack').hidden = !renaming;
  input.focus();
}
function askWorld() { // after the first name; both are saved together, so stopping halfway starts over
  cover().add('picking'); $('#pickTitle').focus();
}
function gate() {
  if ($('#main').hidden || (CLOUD && !state.uid) || renaming) return;
  const left = splashEnd - performance.now();
  if (left > 0) { setTimeout(gate, left + 5); return; }
  if (!userName()) {
    if (cover().contains('naming')) return;
    if (state.synced) { askName(); return; }
    if (!state.syncError && navigator.onLine) return; // still loading
  }
  if (!$('#auth').hidden && !opening) openHome();
}
function openHome() {
  if (still.matches) { clearCover(); $('#auth').hidden = true; offerInstall(); return; }
  // The picture stays where it is while the home screen shows through.
  opening = $('#auth').animate({ opacity: [1, 0] }, { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
  opening.onfinish = () => { clearCover(); $('#auth').hidden = true; offerInstall(); };
}
function clearCover() { // back to the plain first login screen
  opening?.cancel(); opening = null; renaming = false;
  cover().remove('cover', 'splash', 'naming', 'picking', 'typing'); $('#authMsg').textContent = '';
  $('#authStart').hidden = false; $('#authForm').hidden = true; placeGoogle(null);
  $('#main').inert = false;
}
const showAuth = () => { clearCover(); $('#main').hidden = true; $('#auth').hidden = false; offerInstall(); };
const showMain = () => { $('#main').hidden = false; if (!$('#auth').hidden) { cover().add('cover'); $('#main').inert = true; } };

// ---------- boot ----------
function wire() {
  $$('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
  $$('.js-add').forEach(b => b.addEventListener('click', () => openAdd()));
  $$('.js-settings').forEach(b => b.addEventListener('click', openSettings));
  $('#menuBtn').addEventListener('click', e => { e.stopPropagation(); openMenu(e); });
  document.addEventListener('click', e => { if (menuOpen() && !e.target.closest('.side, dialog')) closeMenu(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').open) closeMenu(); });
  matchMedia('(min-width: 900px)').addEventListener('change', closeMenu);
  $$('.js-world').forEach(b => b.addEventListener('click', () => worldMenu(b)));
  $('#sideNewGoal').addEventListener('click', () => openGoal(null));
  $('#authForm').addEventListener('submit', e => { e.preventDefault(); onAuth(authMode); });
  $('#authGoogle').addEventListener('click', onGoogle);
  $('#authLogin').addEventListener('click', () => authStep('login'));
  $('#authSignup').addEventListener('click', () => authStep('signup'));
  $('#authBack').addEventListener('click', () => authStep(null));
  wireCalendar();
  onChange(() => { saveCoins(); render(); gate(); });
  $('#a-name').addEventListener('input', () => { $('#nameGo').disabled = !$('#a-name').value.trim(); });
  $('#nameForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#a-name').value.trim(); if (!name) return;
    $('#a-name').blur();
    if (!renaming) { askWorld(); return; }
    renaming = false; setName(name); gate();
  });
  $('#pickForm').addEventListener('change', () => { $('#pickGo').disabled = false; });
  $('#pickForm').addEventListener('submit', e => {
    e.preventDefault();
    const world = new FormData(e.target).get('world'); if (!world) return;
    setName($('#a-name').value.trim(), world === 'tank'); gate();
  });
  $('#pickBack').addEventListener('click', () => { cover().remove('picking'); $('#a-name').focus(); });
  $('#nameBack').addEventListener('click', () => { renaming = false; gate(); });
  window.addEventListener('planner:rename', () => { renaming = true; askName(); });
  window.addEventListener('planner:render', render);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    refresh().then(flush); render();
  });
}

function boot() {
  const h = (location.hash || '').slice(1);
  if (VIEWS.includes(h)) view = h;
  const back = new URLSearchParams(h);
  if (CLOUD && (back.has('id_token') || back.has('error'))) googleBack(back);
  if (!still.matches) hop();
  wire();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!CLOUD) { showMain(); startLocal(); return; }
  sb.auth.onAuthStateChange((event, session) => {
    // Defer: calling other supabase methods inside this callback can deadlock.
    setTimeout(() => {
      const user = session && session.user;
      if (user) { if (user.id !== state.uid) { showMain(); startSession(user); } }
      else { stopSession(); showAuth(); }
    }, 0);
  });
}

boot();
