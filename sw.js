// Coley's Workout Split - Service Worker
// Handles offline caching so the app works without internet

const CACHE_NAME = 'coleys-split-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-180.png'
];

// Install: pre-cache core assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_ASSETS).catch(err => {
        // Fail gracefully if some icons missing - still cache what we can
        console.log('Cache addAll partial:', err);
      }))
      .then(() => self.skipWaiting())
  );
});

// Activate: clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch: network-first for navigation, cache-first for everything else
self.addEventListener('fetch', event => {
  const req = event.request;

  // Skip cross-origin (like Google Fonts - let browser handle normally)
  if (!req.url.startsWith(self.location.origin)) {
    event.respondWith(
      fetch(req).catch(() => caches.match(req))
    );
    return;
  }

  // For app files: try network, fall back to cache
  event.respondWith(
    fetch(req)
      .then(response => {
        // Cache successful responses
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
        }
        return response;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match('./index.html')))
  );
});
