import { iniciarEscena } from './escena.js';
import { VERSION, FASE } from './version.js';

iniciarEscena(document.getElementById('escena'));
document.getElementById('version').textContent = `v${VERSION} · ${FASE}`;

// Service worker (ruta relativa: funciona en GitHub Pages bajo /kingdomeRestore/)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('service-worker.js').catch(() => {});
}

// Botón de instalación PWA
let pedido = null;
const btn = document.getElementById('btn-instalar');
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault(); pedido = e; btn.hidden = false;
});
btn.addEventListener('click', async () => {
  if (!pedido) return;
  pedido.prompt(); await pedido.userChoice; pedido = null; btn.hidden = true;
});
