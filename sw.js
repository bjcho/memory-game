// 짝꿍 찾기 service worker: keeps the game playable offline.
// When you update any file, bump VERSION so tablets pick up the new files.
const VERSION = 'memory-v1';
// fruits/fruits.json 순서 그대로 (tests/assets.test.js가 빠진 것이 없는지 확인해요)
const FRUITS = ['watermelon', 'cucumber', 'eggplant', 'carrot', 'sweetpotato', 'pumpkin', 'banana', 'strawberry', 'cherry', 'tangerine', 'apple', 'tomato', 'grape', 'peach', 'pear', 'pineapple', 'kiwi', 'lemon', 'melon', 'blueberry', 'persimmon', 'mango', 'pomegranate', 'broccoli', 'corn', 'onion', 'potato', 'mushroom', 'paprika', 'radish', 'cabbage', 'garlic'];
const SHELL = ['./', './index.html', './logic.js', './manifest.webmanifest', './icons/icon-maskable-512.png',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './audio/sounds.json', './audio/bgm.mp3',
  './fruits/fruits.json', ...FRUITS.map(f => './fruits/' + f + '.webp')];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Music is streamed by <audio>, which asks for byte ranges; Safari only plays a 206 answer, so slice the cached file.
  if (req.headers.get('range')) { e.respondWith(rangeFromCache(req)); return; }
  // The game page: try the network first so updates show up, fall back to the cache offline.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return res; }).catch(() => caches.match('./index.html')));
    return;
  }
  // The game's own scripts: network first too, so a new page never runs with old logic or pictures.
  if (url.origin === self.location.origin && (url.pathname.endsWith('.js') || url.pathname.endsWith('.json'))) {
    e.respondWith(fetch(req).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; }).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  // Everything else (icons, Google Fonts): cache first, refresh in the background.
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});

async function rangeFromCache(req) {
  let res = await caches.match(req.url, { ignoreSearch: true });
  if (!res) {
    try { res = await fetch(req.url); if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req.url, copy)); } } catch (e) { return fetch(req); }
  }
  const buf = await res.arrayBuffer(), size = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range')) || [];
  let start = m[1] ? +m[1] : 0, end = m[2] ? +m[2] : size - 1;
  if (!m[1] && m[2]) { start = size - +m[2]; end = size - 1; }
  end = Math.min(end, size - 1);
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
    'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
