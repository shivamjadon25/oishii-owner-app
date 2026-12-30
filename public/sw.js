/* Oishii Owner Service Worker — Background Web Push */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let data = {
    title: 'New Order · Oishii Owner',
    body: 'A new order has arrived. Tap to view.',
    tag: 'oishii-order',
    url: '/',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      data = { ...data, ...parsed };
    } catch {
      const text = event.data.text();
      if (text) data.body = text;
    }
  }

  const options = {
    body: data.body,
    icon: '/logo.jpg',
    badge: '/logo.jpg',
    tag: data.tag || 'oishii-order',
    renotify: true,
    requireInteraction: true,
    vibrate: [200, 80, 200, 80, 300],
    data: {
      url: data.url || '/',
      orderId: data.orderId || null,
    },
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options).then(async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        client.postMessage({
          type: 'PUSH_ORDER_RECEIVED',
          payload: data,
        });
      }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          if ('focus' in client) {
            client.postMessage({
              type: 'NOTIFICATION_CLICKED',
              payload: event.notification.data,
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
