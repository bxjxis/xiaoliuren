/**
 * 小六壬起课 — Service Worker
 * 策略：Cache First（缓存优先），完全离线可用
 */

'use strict';

const CACHE_NAME    = 'xiao-liu-ren-v1.0.0';
const OFFLINE_URL   = './index.html';

// 预缓存的核心资源（App Shell）
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/divination.js',
  './js/app.js',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// ── Install：预缓存 App Shell ────────────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

// ── Activate：清理旧缓存 ─────────────────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// ── Fetch：Cache First 策略 ──────────────────────────────────────
self.addEventListener('fetch', event => {
  // 只处理 GET 请求 & 同源请求
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;

  event.respondWith(
    caches.match(event.request)
      .then(cached => {
        if (cached) return cached;

        // 缓存未命中：网络获取并写入缓存
        return fetch(event.request)
          .then(response => {
            // 只缓存正常响应（200），不缓存 opaque 响应
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            const toCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put(event.request, toCache));
            return response;
          })
          .catch(() => {
            // 网络失败 & 缓存未命中 → 返回离线页
            if (event.request.destination === 'document') {
              return caches.match(OFFLINE_URL);
            }
          });
      })
  );
});

// ── Message：支持手动清缓存 ──────────────────────────────────────
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.delete(CACHE_NAME)
      .then(() => event.ports[0] && event.ports[0].postMessage({ ok: true }));
  }
});
