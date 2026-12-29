const CACHE_NAME = 'compendio-dnd-2024-v53';
const CORE_FILES = [
  './',
  './index.html',
  './scripts/mi-personaje.js',
  './manifest.webmanifest',
  './icon.svg',
  './banner.svg',
  './banner.png',
  './data/rules.json',
  './data/traits.json',
  './data/spells.json',
  './data/items.json',
  './data/monsters-es.json',
  './data/monsters.json',
  './plantillas/reglas-generales.webp',
  './plantillas/rasgos.webp',
  './plantillas/magia.webp',
  './plantillas/objetos.webp',
  './plantillas/monstruos.webp',
  './plantillas/reglas-combate.webp',
  './plantillas/mi-personaje.svg'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(CORE_FILES.map(async path => {
      try {
        const response = await fetch(path, { cache: 'reload' });
        if (response.ok) await cache.put(path, response);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('compendio-dnd-2024-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') {
        return (await cache.match('./index.html')) || Response.error();
      }
      return Response.error();
    }
  })());
});
