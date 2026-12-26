import { iniciarEscena } from './escena.js';
import { VERSION, FASE } from './version.js';
import { Hud } from './hud.js';
import { Juego } from './juego.js';

const $ = (id) => document.getElementById(id);
const escena = iniciarEscena($('escena'));
$('version').textContent = `v${VERSION} · ${FASE}`;

let juego = null;
const hud = new Hud({ salir: () => salir() });
function jugar() {
  escena.parar(); $('escena').hidden = true; $('menu').hidden = true; $('juego').hidden = false; $('hud').hidden = false; $('overlay').hidden = true;
  juego = new Juego($('juego'), hud, '1.1'); window.__juego = juego;
}
function salir() {
  if (juego) juego.destruir(); juego = null; $('juego').hidden = true; $('hud').hidden = true; $('overlay').hidden = true;
  $('escena').hidden = false; $('menu').hidden = false; escena.reanudar();
}
$('btn-jugar').addEventListener('click', jugar);
if (location.hash === '#jugar') jugar();

// Service worker (ruta relativa: funciona en GitHub Pages bajo /kingdomeRestore/)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => {});

// Botón de instalación PWA
let pedido = null;
const btn = $('btn-instalar');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; btn.hidden = false; });
btn.addEventListener('click', async () => { if (!pedido) return; pedido.prompt(); await pedido.userChoice; pedido = null; btn.hidden = true; });
