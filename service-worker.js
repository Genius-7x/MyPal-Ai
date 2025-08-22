const CACHE_NAME = 'mypal-cache-v1';

const urlsToCache = [
  '/index.html',
  '/create.html',
  '/results.html',
  '/settings.html',
  '/about.html',  
  '/offline.html',
  '/manifest.json',
  '/assets/css/styles.css',
  '/assets/js/main.js',
  '/assets/js/ai.js',
  '/assets/js/memory.js',
  '/assets/js/speech.js',
  '/assets/js/restrictions.js',
  '/assets/images/icon1.webp',
  '/assets/images/icon2.webp'
];

// 🔁 Install: Cache required files
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(urlsToCache))
      .catch(err => console.error("❌ Cache addAll error:", err))
  );
});

// 🚦 Fetch: Serve cached pages or network
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== 'GET' || url.pathname.startsWith('/api/')) return;

  event.respondWith(
    caches.match(req).then(response => {
      return response || fetch(req).catch(() => {
        if (req.headers.get('accept')?.includes('text/html')) {
          return caches.match('/offline.html');
        }
      });
    })
  );
});

// ✅ Activate: Clear old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => 
      Promise.all(
        keys.filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
      )
    )
  );
});
