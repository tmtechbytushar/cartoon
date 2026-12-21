// ToonGram 2D Service Worker:
// 1. Aggressive Browser/Phone Cache Offload (Zero Hostinger Server Load for static assets, fonts & catalog)
// 2. Native Web Push & Firebase Cloud Messaging (FCM) Background Notification Handler

const STATIC_CACHE = 'toongram-static-v4';
const RUNTIME_CACHE = 'toongram-runtime-v4';

const PRECACHE_URLS = ['/', '/manifest.json'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== STATIC_CACHE && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache dynamic Auth, Admin, or Notification endpoints
  if (
    url.pathname.startsWith('/api/v1/auth') ||
    url.pathname.startsWith('/api/v1/admin') ||
    url.pathname.startsWith('/api/v1/notifications')
  ) {
    return;
  }

  // 1. Immutable Hashed Vite Assets (/assets/*), Story AI Voices (/story-voices/*) & Google Fonts -> Cache-First
  if (
    (url.origin === self.location.origin &&
      (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/story-voices/'))) ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com')
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put(req, clone));
          }
          return res;
        });
      })
    );
    return;
  }

  // 2. Static Scene/Character Catalog (/api/v1/catalog) -> Stale-While-Revalidate
  if (url.origin === self.location.origin && url.pathname === '/api/v1/catalog') {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const networkPromise = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || networkPromise;
      })
    );
    return;
  }

  // 3. HTML App Shell Navigation -> Network-First with Instant Local Cache Fallback
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then((c) => c.put('/', clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match('/')))
    );
  }
});

// Handle Background Firebase Cloud Messaging (FCM) & Standard Web Push Notifications
self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { notification: { title: 'ToonGram 2D', body: event.data.text() } };
    }
  }

  const notif = payload.notification || payload.data || {};
  const title = notif.title || 'ToonGram 2D Studio';
  const options = {
    body: notif.body || notif.message || 'আপনার জন্য নতুন একটি নোটিফিকেশন এসেছে!',
    icon: notif.image || '/manifest.json',
    data: {
      url: notif.link || payload.fcmOptions?.link || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
