// GLT2 Phoenix — Service Worker
const CACHE = 'glt2-phoenix-v1';
const ASSETS = ['./index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});

// ── PUSH NOTIFICATIONS ──────────────────────────────────
self.addEventListener('push', e => {
  let data = { title: 'GLT2 Phoenix', body: 'Nouveau message de ta classe', url: './' };
  try { data = { ...data, ...e.data.json() }; } catch {}
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: './icon-192.png',
      badge: './icon-badge.png',
      vibrate: [200, 100, 200, 100, 200],
      tag: data.tag || 'glt2-notif',
      renotify: true,
      data: { url: data.url },
      actions: [
        { action: 'open', title: 'Ouvrir' },
        { action: 'dismiss', title: 'Ignorer' }
      ]
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'dismiss') return;
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
      const url = e.notification.data?.url || './';
      const c = cs.find(x => x.url.includes('GLT2'));
      if (c) { c.focus(); c.navigate(url); }
      else clients.openWindow(url);
    })
  );
});

// ── BACKGROUND SYNC ─────────────────────────────────────
self.addEventListener('sync', e => {
  if (e.tag === 'sync-reminders') {
    e.waitUntil(syncPendingData());
  }
});

async function syncPendingData() {
  const cache = await caches.open(CACHE);
  // Sync logic handled by main app on reconnect
}
