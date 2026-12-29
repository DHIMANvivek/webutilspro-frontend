// Notifications were removed from this site. Browsers that still hold the old worker
// fetch this file on their next visit, switch to it, and it deletes itself.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.registration.unregister()));
