// Loaded by the generated service worker (see workbox.importScripts in vite.config.ts).
// Reminder pushes arrive empty, so the words live here and no health data passes through Apple or Google.
self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('Time to log', {
      body: 'Add your latest reading or meal.',
      icon: '/icon-192x192.png',
      tag: 'log-reminder',
      renotify: true,
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window' });
      if (!open) return self.clients.openWindow('/add-log');
      try {
        await open.focus();
        if (new URL(open.url).pathname !== '/add-log') await open.navigate('/add-log');
      } catch {
        await self.clients.openWindow('/add-log');
      }
    })()
  );
});
