const CACHE_NAME = 'schat-v44';
const SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/LOGO%20S-CHATTING.png',
  '/css/app.css',
  '/js/core.js',
  '/js/auth.js',
  '/js/swarm.js',
  '/js/feed.js',
  '/js/stories.js',
  '/js/profile.js',
  '/js/chat.js',
  '/js/features.js',
  '/js/addons.js',
  '/js/litchat.js'
];
const CACHEABLE_HOSTS = [
  location.host,
  'cdn.tailwindcss.com',
  'cdnjs.cloudflare.com',
  'www.gstatic.com',
  'unpkg.com'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(c => c.addAll(SHELL_URLS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.pathname.startsWith('/api/') || url.hostname.includes('firebasedatabase') || url.hostname.includes('googleapis')) return;

  const canCache = CACHEABLE_HOSTS.includes(url.host);
  if (!canCache) return;

  e.respondWith(
    fetch(e.request).then(res => {
      if (res && (res.status === 200 || res.type === 'opaque')) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone)).catch(() => {});
      }
      return res;
    }).catch(async () => {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      if (e.request.mode === 'navigate') return caches.match('/index.html');
      return new Response('', { status: 503 });
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      if (list.length) return list[0].focus();
      return clients.openWindow('/');
    })
  );
});