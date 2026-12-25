// Ưu tiên lấy bản mới trên mạng; chỉ dùng bản lưu sẵn khi không có mạng. Đổi VERSION mỗi lần cập nhật.
const VERSION = 'ptp-v43';
const FILES = ['./', './index.html', './core.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
// Bộ dò khuôn mặt (thư viện + mô hình, vài MB) lưu riêng, không xoá khi đổi phiên bản, để xem tướng không cần mạng.
const ML = 'ptp-ml-1';
const ML_HOSTS = ['cdn.jsdelivr.net', 'storage.googleapis.com'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FILES.map((f) => fetch(f, { cache: 'reload' }).then((r) => r.ok && c.put(f, r)).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== ML).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === 'GET' && ML_HOSTS.includes(u.hostname) && /mediapipe/.test(u.pathname)) {
    e.respondWith(caches.open(ML).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then((hit) => hit || caches.match('./index.html'))));
});
