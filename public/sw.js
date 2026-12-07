const STATIC_CACHE = 'ignisia-ptnk-static-v15';
const APP_SHELL = ['/', '/manifest.json', '/images/logo-ignisia-160.jpg', '/images/logo-ptnk.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== STATIC_CACHE).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'CLEAR_ALL_CACHES') {
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // TUYỆT ĐỐI KHÔNG CACHE (Network-Only): Supabase, API nội bộ, Google Apps Script và Google Maps
  if (
    url.hostname.endsWith('supabase.co') ||
    url.pathname.startsWith('/api/') ||
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('script.googleusercontent.com') ||
    url.hostname.includes('maps.google.com')
  ) {
    event.respondWith(fetch(request));
    return;
  }

  // Điều hướng trang HTML: luôn ưu tiên mạng để nhận bản cập nhật mới nhất, dự phòng shell khi mất mạng
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/'))
    );
    return;
  }

  // Chỉ cache tài nguyên tĩnh của chính site (JS, CSS, ảnh giao diện, font).
  // KHÔNG chặn ảnh Cloudinary: service worker tải lại ảnh bằng fetch() nên bị CSP "connect-src"
  // chặn (connect-src không có res.cloudinary.com) làm ảnh đại diện/ảnh chiến dịch không hiện.
  // Để trình duyệt tự tải ảnh Cloudinary (đã có cache HTTP của Cloudinary).
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});