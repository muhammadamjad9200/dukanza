// Lets the app open with no internet. Change VERSION whenever any app file changes, so phones fetch the new one.
const VERSION = 'karyana-5';
const FILES = ['./', 'index.html', 'app.css', 'core.js', 'i18n.js', 'catalog.js', 'brands.js', 'words.js', 'sample.js', 'db.js', 'app.js', 'entry.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'fonts/baloo.woff2', 'fonts/mukta-400.woff2', 'fonts/mukta-600.woff2', 'fonts/nastaliq.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('karyana-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => await c.match(e.request, { ignoreSearch: true }) || fetch(e.request)));
});
