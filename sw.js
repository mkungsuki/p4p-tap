'use strict';
// Service worker — เปิดแอปได้ตอนไม่มีเน็ต: cache ไฟล์แอปตอนติดตั้ง
// เปลี่ยนเลขเวอร์ชันทุกครั้งที่ deploy ไฟล์ใหม่ เพื่อบังคับ refresh cache
var CACHE = 'p4p-v3';
var ASSETS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  // คำขอไป Google Sheet (POST / คนละโดเมน) ปล่อยผ่าน ไม่ cache — คิวในแอปดูแลการส่งซ้ำเอง
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // ตัวหน้า: ลองเน็ตก่อน ได้ของใหม่ทันทีเมื่อออนไลน์ ต่อไม่ได้ค่อยใช้ cache
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () { return caches.match('./index.html'); })
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || fetch(req); })
  );
});
