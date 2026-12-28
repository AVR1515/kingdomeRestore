// Service worker: juego 100 % offline. Cambia VERSION en cada publicación (src/version.js debe coincidir).
const VERSION = 'v1.23.0';
const CACHE = `kingdom-restore-${VERSION}`;
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest',
  'src/styles.css', 'src/main.js', 'src/escena.js', 'src/version.js', 'src/util.js', 'src/niveles.js', 'src/mapas.js', 'src/arte.js', 'src/render.js', 'src/juego.js', 'src/hud.js', 'src/audio.js', 'src/final.js', 'src/perfil.js', 'src/ajustes.js', 'src/editor.js', 'src/menus.js',
  'assets/icons/icon.svg', 'assets/icons/icon-180.png', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/icons/icon-maskable-192.png', 'assets/icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  // 'reload' evita copiar a la caché archivos viejos que el navegador tenga guardados en su caché HTTP
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ARCHIVOS.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    if (self.registration.navigationPreload) await self.registration.navigationPreload.disable().catch(() => {});
    for (const k of await caches.keys()) if (k.startsWith('kingdom-restore-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'saltar-espera') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // navegación: se sirve la app desde la caché (funciona sin conexión); si no está, red y por último index.html
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('index.html', { cacheName: CACHE }).then((r) => r || fetch(req)).catch(() => caches.match('index.html')));
    return;
  }
  // recursos: caché primero (ignorando ?parámetros), después red y se guarda
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
    return res;
  })));
});
