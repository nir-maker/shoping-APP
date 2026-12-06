const CACHE_NAME = 'shopping-list-pwa-v3';
const CACHE_PREFIX = 'shopping-list-pwa-v';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const SCOPE = self.registration.scope;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(ASSETS.map(path => new Request(new URL(path, SCOPE), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(SCOPE)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const canonical = new URL('./index.html', SCOPE);
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response.ok && [canonical.pathname, new URL(SCOPE).pathname].includes(new URL(request.url).pathname)) {
          try { await cache.put(canonical, response.clone()); } catch (_) {}
        }
        return response;
      } catch (_) {
        return await cache.match(canonical) || Response.error();
      }
    }
    return await cache.match(request) || await fetch(request);
  })());
});
