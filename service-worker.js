// Service worker: caché offline. Sube VERSION al publicar cambios.
const VERSION = 'v1.13.0';
const CACHE = `kingdom-restore-${VERSION}`;
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest',
  'src/styles.css', 'src/main.js', 'src/escena.js', 'src/version.js', 'src/util.js', 'src/niveles.js', 'src/mapas.js', 'src/arte.js', 'src/render.js', 'src/juego.js', 'src/hud.js', 'src/audio.js', 'src/perfil.js', 'src/ajustes.js', 'src/editor.js', 'src/menus.js',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((r) => r || fetch(e.request).then((res) => {
      const copia = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copia));
      return res;
    }).catch(() => caches.match('index.html')))
  );
});
