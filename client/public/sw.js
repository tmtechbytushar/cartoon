// ToonGram 2D Service Worker:
// 1. Aggressive Browser/Phone Cache Offload (Zero Hostinger Server Load for static assets, fonts & catalog)
// 2. Native Web Push & Firebase Cloud Messaging (FCM) Background Notification Handler

const STATIC_CACHE = 'toongram-static-v4';
const VOICE_CACHE = 'toongram-voices-v1';
const MAX_ASSETS = 16; // enough for the current version, older files make room

const PRECACHE_URLS = ['/', '/icon-192.png'];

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
            .filter((k) => k !== STATIC_CACHE && k !== VOICE_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

/** Scripts, styles and the catalog: names change with the content, so a kept copy is always right. */
async function fromDevice(req) {
  const cached = await caches.match(req);
  if (cached) return cached;
  const res = await fetch(req);
  if (res.status === 200 && !(res.headers.get('content-type') || '').includes('text/html')) {
    const cache = await caches.open(STATIC_CACHE);
    await cache.put(req, res.clone()).catch(() => {});
    const assets = (await cache.keys()).filter((r) => new URL(r.url).pathname.startsWith('/assets/'));
    await Promise.all(assets.slice(0, -MAX_ASSETS).map((r) => cache.delete(r)));
  }
  return res;
}

/** Story voices: the whole file is fetched once, later plays (also partial ones) come from the device. */
async function voiceFromDevice(req) {
  let res = await caches.match(req.url);
  if (!res) {
    res = await fetch(req.url);
    if (res.status !== 200 || !(res.headers.get('content-type') || '').startsWith('audio')) return res;
    const cache = await caches.open(VOICE_CACHE);
    await cache.put(req.url, res.clone()).catch(() => {});
  }
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
  if (!range) return res;
  const body = await res.arrayBuffer();
  const from = Number(range[1]);
  const to = Math.min(range[2] ? Number(range[2]) : Infinity, body.byteLength - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.byteLength}` } });
  return new Response(body.slice(from, to + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('content-type'),
      'Content-Length': String(to - from + 1),
      'Content-Range': `bytes ${from}-${to}/${body.byteLength}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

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

  const own = url.origin === self.location.origin;
  if (own && url.pathname.startsWith('/story-voices/')) {
    event.respondWith(voiceFromDevice(req));
    return;
  }
  if ((own && url.pathname.startsWith('/assets/')) || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(fromDevice(req));
    return;
  }

  // HTML App Shell Navigation -> Network-First with Instant Local Cache Fallback
  // Only the studio itself: story and policy pages must never be kept as if they were the studio
  if (req.mode === 'navigate' && own && url.pathname === '/') {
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

  const notif = { ...payload.data, ...payload.notification };
  const title = notif.title || 'ToonGram 2D Studio';
  const options = {
    body: notif.body || notif.message || 'আপনার জন্য নতুন একটি নোটিফিকেশন এসেছে!',
    icon: '/icon-192.png',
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
          // Only a message with a link of its own leads away from what is open
          if (new URL(targetUrl, self.location.origin).href !== `${self.location.origin}/`) {
            return self.clients.openWindow(targetUrl);
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
