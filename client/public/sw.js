// JalRakshak Service Worker for PWA Web Push Notifications & Emergency Alerts

self.addEventListener('install', (event) => {
    console.log('[JalRakshak SW] Service Worker installed');
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    console.log('[JalRakshak SW] Service Worker activated');
    event.waitUntil(self.clients.claim());
});

// Handle Push Notification events
self.addEventListener('push', (event) => {
    let data = { title: 'JalRakshak Emergency Alert', body: 'High flood risk detected near your location.' };
    
    if (event.data) {
        try {
            data = event.data.json();
        } catch (e) {
            data.body = event.data.text();
        }
    }

    const options = {
        body: data.body,
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        vibrate: [300, 100, 300, 100, 500],
        tag: 'jalrakshak-emergency-alert',
        renotify: true,
        data: {
            url: data.url || '/'
        },
        actions: [
            { action: 'view_map', title: '🌊 View Risk Map' },
            { action: 'call_112', title: '🚨 Call Emergency 112' }
        ]
    };

    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// Handle notification click action
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    if (event.action === 'call_112') {
        clients.openWindow('tel:112');
        return;
    }

    const targetUrl = event.notification.data?.url || '/';

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            for (const client of clientList) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(targetUrl);
            }
        })
    );
});
