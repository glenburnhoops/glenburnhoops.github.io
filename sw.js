// Offline cache for the Scorebook app. Bump VERSION whenever any app file changes.
const VERSION = 'scorebook-v38';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// The Firebase library files are kept too, so cloud sync can start later without a fresh download.
// Cache first so the app opens instantly with no signal; refresh the cache in the background when online.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const lib = url.origin === 'https://www.gstatic.com' && url.pathname.startsWith('/firebasejs/');
  // Firebase's own traffic (sign-in, database) goes straight to the network; Firebase handles it.
  if (url.origin !== location.origin && !lib) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
    const net = fetch(e.request).then(r => {
      if (r && r.ok && (lib || url.origin === location.origin)) {
        const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy));
      }
      return r;
    }).catch(() => hit);
    return hit || net;
  }));
});
