// App shell: network first so a new deploy shows up right away, cache as the offline fallback.
const CACHE = 'wcp-v67';
const SHELL = ['./', 'index.html', 'styles.css', 'config.js', 'vendor/supabase.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png', 'icons/ic-gear.png',
  'js/main.js', 'js/store.js', 'js/db.js', 'js/model.js', 'js/dates.js', 'js/ui.js', 'js/weather.js', 'js/supplements.js', 'js/picks.js', 'js/rewards.js', 'js/dog.js', 'js/editors.js',
  'js/views/care.js', 'js/views/picks.js', 'js/views/dashboard.js', 'js/views/calendar.js', 'js/views/settings.js', 'js/views/install.js', 'js/views/garden.js',
  'garden/aqua-thumb.webp', 'garden/aqua.webp', 'garden/autumn-house10.webp', 'garden/autumn-house4.webp', 'garden/autumn-house6.webp', 'garden/autumn-house8.webp', 'garden/autumn-lawn.webp', 'garden/autumn-thumb.webp', 'garden/balloon-thumb.webp', 'garden/balloon.webp', 'garden/bench-thumb.webp', 'garden/bench.webp', 'garden/blossom-thumb.webp', 'garden/blossom.webp', 'garden/bubbles.webp', 'garden/butter-thumb.webp', 'garden/butter.webp', 'garden/coral-thumb.webp', 'garden/coral.webp', 'garden/deep-thumb.webp', 'garden/deep.webp', 'garden/dog-back.webp', 'garden/dog-happy.webp', 'garden/dog-lie.webp', 'garden/dog-sit.webp', 'garden/dog-sleep.webp', 'garden/dog-stand.webp', 'garden/dog-walk1.webp', 'garden/dog-walk2.webp', 'garden/dusk-thumb.webp', 'garden/fence-thumb.webp', 'garden/fence.webp', 'garden/flowers-thumb.webp', 'garden/flowers.webp', 'garden/fount-thumb.webp', 'garden/fount.webp', 'garden/house10.webp', 'garden/house4.webp', 'garden/house6.webp', 'garden/house8.webp', 'garden/kennel-thumb.webp', 'garden/kennel.webp', 'garden/lamp-thumb.webp', 'garden/lamp.webp', 'garden/lawn.webp', 'garden/light.webp', 'garden/moon-thumb.webp', 'garden/nemo-thumb.webp', 'garden/nemo.webp', 'garden/night-thumb.webp', 'garden/octopus-thumb.webp', 'garden/octopus.webp', 'garden/path-thumb.webp', 'garden/path.webp', 'garden/pick-garden.webp', 'garden/pick-tank.webp', 'garden/picnic-thumb.webp', 'garden/picnic.webp', 'garden/pinksand-thumb.webp', 'garden/pinksand.webp', 'garden/pond-thumb.webp', 'garden/pond.webp', 'garden/post-thumb.webp', 'garden/post.webp', 'garden/puffer-thumb.webp', 'garden/puffer.webp', 'garden/red-house10.webp', 'garden/red-house4.webp', 'garden/red-house6.webp', 'garden/red-house8.webp', 'garden/red-lawn.webp', 'garden/red-thumb.webp', 'garden/school-thumb.webp', 'garden/school.webp', 'garden/seahorse-thumb.webp', 'garden/seahorse.webp', 'garden/seaweed-thumb.webp', 'garden/seaweed.webp', 'garden/snow-house10.webp', 'garden/snow-house4.webp', 'garden/snow-house6.webp', 'garden/snow-house8.webp', 'garden/snow-lawn.webp', 'garden/snow-thumb.webp', 'garden/snowman-thumb.webp', 'garden/snowman.webp', 'garden/soil.webp', 'garden/starfish-thumb.webp', 'garden/starfish.webp', 'garden/stars-tank.webp', 'garden/stars.webp', 'garden/sun-thumb.webp', 'garden/sun.webp', 'garden/sunset-thumb.webp', 'garden/swing-thumb.webp', 'garden/swing.webp', 'garden/tang-thumb.webp', 'garden/tang.webp', 'garden/tank1.webp', 'garden/tank10.webp', 'garden/tank2.webp', 'garden/tank4.webp', 'garden/tank6.webp', 'garden/tank8.webp', 'garden/tree-autumn.webp', 'garden/tree-snow.webp', 'garden/tree-thumb.webp', 'garden/tree.webp', 'garden/turtle-thumb.webp', 'garden/turtle.webp', 'garden/violet-thumb.webp', 'garden/violet.webp'];
const FONT_HOSTS = ['cdn.jsdelivr.net'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('wcp-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res;
    })));
    return;
  }
  if (url.origin !== self.location.origin) return; // Supabase API and anything else go straight to the network

  // no-cache: revalidate with the server so a deploy never mixes old and new modules.
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});

self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) { data = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(data.title || '오늘도 한칸', {
    body: data.body || '오늘 루틴을 확인하세요.',
    icon: 'icons/icon-192.png',
    badge: 'icons/badge-96.png',
    tag: data.tag || 'planner',
    data: { url: data.url || './#home' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = new URL(e.notification.data && e.notification.data.url || './#home', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    if (open) return open.focus().then(c => c.navigate ? c.navigate(target) : c);
    return self.clients.openWindow(target);
  }));
});
