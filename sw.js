/* 拼词战机 Service Worker · 版本号与 src/version.js、manifest.webmanifest 保持一致 */
const APP_VERSION = '5.0.1';
const CACHE_NAME = 'wordstrike-v' + APP_VERSION;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/style.css',
  './src/nova.css',
  './src/version.js',
  './src/books.js',
  './src/order.js',
  './src/dict.js',
  './src/art-data.js',
  './src/sent.js',
  './src/app.js',
  './src/sprites.js',
  './assets/art/hero-keyart.webp',
  './assets/art/battle-sector.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('wordstrike-v') && k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

// 外壳资源（页面/逻辑/样式）网络优先，离线回缓存；词库等大数据缓存优先
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isShell = /(\/|\/index\.html|\/src\/app\.js|\/src\/style\.css|\/src\/version\.js|\/sw\.js|\/manifest\.webmanifest)$/.test(url.pathname);
  const putCache = (res) => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
    }
    return res;
  };
  event.respondWith(
    isShell
      ? fetch(req).then(putCache).catch(() => caches.match(req))
      : caches.match(req).then((cached) => cached || fetch(req).then(putCache))
  );
});
