const CACHE_NAME = 'bazzar-admin-v2.3.5';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './manifest.json?v=2.3.4',
  './favicon.ico',
  './apple-touch-icon.png',
  './css/main.css?v=2.3.4',
  './css/components.css?v=2.3.4',
  './css/pos.css?v=2.3.4',
  './css/print.css?v=2.3.4',
  './css/auth.css?v=2.3.4',
  './css/notifications.css?v=2.3.4',
  './css/redesign-v22.css?v=2.3.4',
  './icons/favicon.ico',
  './icons/favicon-16.png',
  './icons/favicon-32.png',
  './icons/favicon-48.png',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
  './icons/icon-1024.png',
  './icons/logo-shaffof.png',
  './js/chart.umd.min.js',
  './js/supabase.min.js',
  './js/i18n.js?v=2.3.4',
  './js/supabase.js?v=2.3.5',
  './js/utils.js?v=2.3.4',
  './js/store.js?v=2.3.4',
  './js/cloud-sync.js?v=2.3.5',
  './js/auth.js?v=2.3.4',
  './js/notifications.js?v=2.3.4',
  './js/modules/dashboard.js?v=2.3.4',
  './js/modules/products.js?v=2.3.5',
  './js/modules/sales.js?v=2.3.4',
  './js/modules/customers.js?v=2.3.4',
  './js/modules/debts.js?v=2.3.4',
  './js/modules/returns.js?v=2.3.4',
  './js/modules/suppliers.js?v=2.3.4',
  './js/modules/expenses.js?v=2.3.4',
  './js/modules/reports.js?v=2.3.4',
  './js/modules/settings.js?v=2.3.5',
  './js/modules/pos.js?v=2.3.5',
  './js/app.js?v=2.3.5'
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
