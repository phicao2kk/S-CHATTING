const CACHE_NAME = 'schat-v2.4';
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
    caches.open(CACHE_NAME).then(c => Promise.allSettled(SHELL_URLS.map(u => c.add(u))))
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

  e.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (url.host === location.host) {
      try {
        const netRes = await fetch(e.request, { cache: 'no-cache' });
        if (netRes && netRes.status === 200) cache.put(e.request, netRes.clone()).catch(() => {});
        return netRes;
      } catch (_) {
        const cached = (await cache.match(e.request)) || (await cache.match(e.request, { ignoreSearch: true }));
        if (cached) return cached;
        if (e.request.mode === 'navigate') return (await cache.match('/index.html')) || new Response('', { status: 503 });
        return new Response('', { status: 503 });
      }
    }
    const cached = await cache.match(e.request);
    const netFetch = fetch(e.request).then(res => {
      if (res && (res.status === 200 || res.type === 'opaque')) {
        cache.put(e.request, res.clone()).catch(() => {});
      }
      return res;
    }).catch(() => null);
    if (cached) return cached;
    const netRes = await netFetch;
    return netRes || new Response('', { status: 503 });
  })());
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

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});