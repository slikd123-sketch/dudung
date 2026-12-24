// 두둥: 항상 최신을 먼저 받고, 인터넷이 안 되면 마지막으로 본 화면을 보여줘요
const CACHE = 'dudung-1';
self.addEventListener('install', () => self.skipWaiting());
// 같은 주소를 쓰는 신혼여행 앱의 저장분은 건드리지 않게 'dudung-'만 정리
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('dudung-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || (u.origin !== location.origin && u.hostname !== 'cdn.jsdelivr.net')) return;
  if (u.origin !== location.origin) { e.respondWith(caches.match(r).then(c => c || fetch(r).then(x => { if (x.ok || x.type === 'opaque') { const y = x.clone(); caches.open(CACHE).then(k => k.put(r, y)); } return x; }))); return; }
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => { if (x.ok) { const y = x.clone(); caches.open(CACHE).then(k => k.put(r, y)); } return x; })
    .catch(() => caches.open(CACHE).then(k => k.match(r, { ignoreSearch: true })).then(c => c || (r.mode === 'navigate' ? caches.open(CACHE).then(k => k.match('./')) : Response.error()))));
});
