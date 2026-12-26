import { iniciarEscena } from './escena.js';
import { VERSION, FASE } from './version.js';
import { Hud } from './hud.js';
import { Juego } from './juego.js';
import { NIVELES } from './niveles.js';
import { Sonido } from './audio.js';

const $ = (id) => document.getElementById(id);
const escena = iniciarEscena($('escena'));
$('version').textContent = `v${VERSION} · ${FASE}`;

let juego = null;
const progreso = () => { try { return JSON.parse(localStorage.getItem('kingdomrestore.progreso') || '{}'); } catch (e) { return {}; } };
const hud = new Hud({ salir: () => mostrarMapa(), nivel: (id) => jugar(id) });

function mostrar(vista) { // 'menu' | 'mapa' | 'juego'
  $('menu').hidden = vista !== 'menu'; $('mapa-niveles').hidden = vista !== 'mapa'; $('juego').hidden = vista !== 'juego'; $('hud').hidden = vista !== 'juego';
  $('overlay').hidden = true; $('escena').hidden = vista === 'juego'; if (vista === 'juego') escena.parar(); else escena.reanudar();
}
function mostrarMapa() { if (juego) { juego.destruir(); juego = null; } mostrar('mapa'); construirMapa(); }
function construirMapa() {
  const p = progreso(), cont = $('ruta-niveles'); cont.querySelectorAll('.nodo').forEach((n) => n.remove());
  const pos = NIVELES.map((_, i) => [8 + i * (84 / (NIVELES.length - 1)), 52 + Math.sin(i * 1.15) * 28]);
  $('ruta-svg').innerHTML = `<path d="M ${pos.map((q) => q[0] + ',' + q[1] * 0.6).join(' L ')}" fill="none" stroke="#fff4d6" stroke-width="1.6" stroke-dasharray="3 2.2" stroke-linecap="round" opacity=".9"/>`;
  let actual = NIVELES.findIndex((n) => !(p[n.id] && p[n.id].estrellas)); if (actual < 0) actual = NIVELES.length - 1;
  NIVELES.forEach((n, i) => {
    const b = document.createElement('button'), est = (p[n.id] && p[n.id].estrellas) || 0, abierto = i === 0 || (p[NIVELES[i - 1].id] && p[NIVELES[i - 1].id].estrellas);
    b.className = 'nodo' + (i === actual ? ' actual' : ''); b.style.left = pos[i][0] + '%'; b.style.top = pos[i][1] + '%'; b.disabled = !abierto; b.title = n.nombre;
    b.innerHTML = `${abierto ? i + 1 : '🔒'}<span class="est">${[1, 2, 3].map((k) => `<span class="${k <= est ? 'on' : ''}">★</span>`).join('')}</span>`;
    b.onclick = () => jugar(n.id); cont.appendChild(b);
  });
}
function jugar(id) {
  Sonido.iniciar(); if (juego) { juego.destruir(); juego = null; } mostrar('juego');
  juego = new Juego($('juego'), hud, id); window.__juego = juego;
}
$('btn-jugar').addEventListener('click', () => { Sonido.iniciar(); mostrarMapa(); });
$('btn-volver').addEventListener('click', () => mostrar('menu'));
if (location.hash.startsWith('#jugar')) jugar(location.hash.split('=')[1] || '1.1');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => {});
let pedido = null; const btn = $('btn-instalar');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; btn.hidden = false; });
btn.addEventListener('click', async () => { if (!pedido) return; pedido.prompt(); await pedido.userChoice; pedido = null; btn.hidden = true; });
