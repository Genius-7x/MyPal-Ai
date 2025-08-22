// service-worker.js
// Minimal service worker for PWA install (no offline caching)
self.addEventListener("install", () => {
  console.log("✅ Service Worker installed");
  self.skipWaiting();
});
self.addEventListener("activate", () => {
  console.log("✅ Service Worker activated");
  return self.clients.claim();
});
