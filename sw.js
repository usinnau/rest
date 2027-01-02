self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL_CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

/* ---------- 🔔 웹 푸시 알림 (Firebase Cloud Messaging 호환) ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch(_) { try { d = { notification: { body: e.data.text() } }; } catch(__) {} }
  const n = (d && d.notification) || d || {};
  const data = (d && d.data) || {};
  const title = n.title || d.title || '마음 쉼터';
  const opts = {
    body: n.body || d.body || '새 소식이 도착했어요.',
    icon: n.icon || 'images/icon-192.png',
    badge: n.badge || 'images/icon-192.png',
    tag: data.tag || 'shimteo',
    data: { url: data.url || data.click_action || (d.fcmOptions && d.fcmOptions.link) || '/rest/' }
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const data = e.notification.data || {};
  let url = (typeof data.url === 'string' && data.url) || '/rest/';
  try { const u = new URL(url, self.location.origin); u.searchParams.set('from', 'push'); url = u.href; }
  catch(_) { url = new URL('/rest/?from=push', self.location.origin).href; }
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) {
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) {
        /* 이미 열린 앱에는 주소(딥링크 쿼리 포함)를 그대로 넘겨 새로고침 없이 해당 편으로 이동하게 합니다.
           대기(MessageChannel/타임아웃) 없이 즉시 넘기고, focus가 실패하면 openWindow로 폴백합니다. */
        try { c.postMessage({ type: 'shimteo-open', url }); } catch(_) {}
        try { const focused = await c.focus(); if (focused) return focused; } catch(_) {}
        if (self.clients.openWindow) return self.clients.openWindow(url);
        return;
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  })());
});

/* ---------- 오프라인 안전망 (network-first · 최신 배포를 막지 않음) ---------- */
const SHELL_CACHE = 'shimteo-shell-v3';
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const reqUrl = new URL(req.url);
  if (reqUrl.origin === self.location.origin && reqUrl.pathname.indexOf('/rest/') === 0 && /\.js$/.test(reqUrl.pathname)) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res && res.ok) { const copy = res.clone(); caches.open(SHELL_CACHE).then(c => c.put(req, copy)).catch(()=>{}); }
        return res;
      } catch(_) {
        const cached = await caches.match(req);
        if (cached) return cached;
        throw _;
      }
    })());
    return;
  }
  if (reqUrl.origin === self.location.origin && reqUrl.pathname.indexOf('/rest/images/desk-') === 0) {
    e.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const cached = await cache.match(req);
      const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()).catch(()=>{}); return res; }).catch(() => null);
      if (cached) { e.waitUntil(net); return cached; }
      const res = await net;
      if (res) return res;
      throw new Error('desk image offline');
    })());
    return;
  }
  if (req.mode !== 'navigate') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin || u.pathname.indexOf('/rest/') !== 0) return;
  /* 큰글: 저장본 먼저 보여주고 뒤에서 새것으로 교체 (수정 반영은 다음 열기부터) */
  if (u.pathname === '/rest/senior.html') {
    e.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const cached = await cache.match('/rest/senior.html');
      const net = fetch(req).then(res => {
        if (res && res.ok) cache.put('/rest/senior.html', res.clone()).catch(()=>{});
        return res;
      }).catch(() => null);
      if (cached) { e.waitUntil(net); return cached; }
      const res = await net;
      if (res) return res;
      return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>마음 쉼터</title><body style="font-family:sans-serif;text-align:center;padding:40px 20px;color:#4C6B53"><h2>지금은 오프라인입니다</h2><p>인터넷에 연결되면 다시 열어 주세요.</p></body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    })());
    return;
  }
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(SHELL_CACHE).then(c => c.put('/rest/', copy)).catch(()=>{});
      }
      return res;
    } catch(_) {
      const cached = await caches.match('/rest/');
      if (cached) return cached;
      return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>마음 쉼터</title><body style="font-family:sans-serif;text-align:center;padding:40px 20px;color:#4C6B53"><h2>지금은 오프라인입니다</h2><p>인터넷에 연결되면 다시 열어 주세요.</p></body>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  })());
});
