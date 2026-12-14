/* AreWarin Tutor — Lightweight PWA Service Worker (Network-First) */
const CACHE = 'arewarin-v11';
const ASSETS = ['./', './index.html', './student.css', './student-portal.js', './lib/awt-tools.js', './manifest.json', './assets/arewarin-logo.png', './assets/icon-192.png', './assets/card-art-vellum.jpg', './assets/serine-avatar.jpg', './assets/hero-bg.jpg', './assets/bio-daily-cover.jpg', './assets/bento-faculty.jpg', './assets/bento-focus.jpg', './assets/spot-exam.jpg', './assets/spot-video.jpg', './assets/spot-mistake.jpg', './assets/spot-vip.jpg', './assets/spot-vault.jpg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (
    e.request.method !== 'GET' ||
    e.request.url.includes('/api/') ||
    e.request.url.includes('supabase.co') ||
    e.request.url.includes('manager')
  ) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok && e.request.url.startsWith(self.location.origin)) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
