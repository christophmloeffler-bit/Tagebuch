// Bei jeder neuen Version die Nummer erhöhen.
const CACHE = 'tagebuch-app-1.13';
const FILES = ['./', './index.html', './manifest.json', './orte.txt', './onedrive.json', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));

// Nur alte Programmdateien dieser App entfernen. Einträge liegen in IndexedDB und bleiben unberührt.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('tagebuch-app-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim())));

// Zuerst das Netz (höchstens 3 Sekunden), sonst die gespeicherte Fassung.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    // Das große Ortsverzeichnis nur einmal je Version laden.
    if (e.request.url.endsWith('/orte.txt')) {
      const own = await c.match(e.request);
      if (own) return own;
    }
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    net.catch(() => {});
    const hit = await c.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await c.match('./index.html'));
    if (!hit) return net;
    return Promise.race([net.then(r => r.ok ? r : hit).catch(() => hit), new Promise(r => setTimeout(() => r(hit), 3000))]);
  })());
});
