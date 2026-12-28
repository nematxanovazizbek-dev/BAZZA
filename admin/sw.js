const CACHE_NAME = 'bazzar-admin-v2.2.0';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './manifest.json?v=2.2.0',
  './css/main.css?v=2.2.0',
  './css/components.css?v=2.2.0',
  './css/pos.css?v=2.2.0',
  './css/print.css?v=2.2.0',
  './css/auth.css?v=2.2.0',
  './css/notifications.css?v=2.2.0',
  './css/redesign-v22.css?v=2.2.0',
  './icons/icon-32.png',
  './icons/icon-32.png?v=1.0.6',
  './icons/icon-180.png',
  './icons/icon-180.png?v=1.0.6',
  './icons/icon-192.png',
  './icons/icon-192.png?v=1.0.6',
  './icons/icon-512.png',
  './icons/icon-512.png?v=1.0.6',
  './icons/icon-512-maskable.png',
  './icons/icon-512-maskable.png?v=1.0.6',
  './js/chart.umd.min.js',
  './js/supabase.min.js',
  './js/i18n.js?v=2.2.0',
  './js/supabase.js?v=2.2.0',
  './js/utils.js?v=2.2.0',
  './js/store.js?v=2.2.0',
  './js/auth.js?v=2.2.0',
  './js/notifications.js?v=2.2.0',
  './js/modules/dashboard.js?v=2.2.0',
  './js/modules/products.js?v=2.2.0',
  './js/modules/sales.js?v=2.2.0',
  './js/modules/customers.js?v=2.2.0',
  './js/modules/debts.js?v=2.2.0',
  './js/modules/returns.js?v=2.2.0',
  './js/modules/suppliers.js?v=2.2.0',
  './js/modules/expenses.js?v=2.2.0',
  './js/modules/reports.js?v=2.2.0',
  './js/modules/settings.js?v=2.2.0',
  './js/modules/pos.js?v=2.2.0',
  './js/app.js?v=2.2.0'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' }))
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && !key.startsWith('bazzar-site-'))
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const requestUrl = new URL(event.request.url);
  if (requestUrl.origin !== self.location.origin) return;
  if (requestUrl.pathname.startsWith('/api/')) return;

  // Network-First: serverdagi yangilanishlar darhol ko'rinadi, oflaynda esa keshdan ishlaydi
  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          const fallback = await caches.match('./index.html');
          if (fallback) return fallback;
        }
        return new Response('Oflayn holat: resurs keshda topilmadi.', {
          status: 503,
          statusText: 'Offline',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
  );
});

