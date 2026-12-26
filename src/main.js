import { iniciarEscena } from './escena.js';
import { VERSION, FASE } from './version.js';
import { Hud } from './hud.js';
import { Juego } from './juego.js';
import { NIVELES, REGIONES, nivelDiario } from './niveles.js';
import { Sonido } from './audio.js';
import { Perfil } from './perfil.js';
import * as Menus from './menus.js';

const $ = (id) => document.getElementById(id);
const escena = iniciarEscena($('escena'));
$('version').textContent = `v${VERSION} · ${FASE}`;

let juego = null, modo = 'normal', reg = 0;
const hud = new Hud({ salir: () => mostrarMapa(), nivel: (id) => jugar(id) });

function mostrar(vista) { // 'menu' | 'mapa' | 'juego'
  $('menu').hidden = vista !== 'menu'; $('mapa-niveles').hidden = vista !== 'mapa'; $('juego').hidden = vista !== 'juego'; $('hud').hidden = vista !== 'juego';
  $('overlay').hidden = true; $('escena').hidden = vista === 'juego'; if (vista === 'juego') escena.parar(); else escena.reanudar();
}
const abierto = (i, p) => i === 0 || !!(p[NIVELES[i - 1].id] && p[NIVELES[i - 1].id].estrellas);
function mostrarMapa() { if (juego) { juego.destruir(); juego = null; } mostrar('mapa'); construirMapa(); }
function construirMapa() {
  const p = Perfil.progreso(), cont = $('ruta-niveles'), R = REGIONES[reg]; cont.querySelectorAll('.nodo').forEach((n) => n.remove());
  $('reg-nombre').textContent = R.nombre; $('reg-sub').textContent = R.sub; $('etq-modo-mapa').textContent = { normal: '', relajado: 'Modo relajado: sin límite de tiempo', contrarreloj: 'Modo contrarreloj: ¡menos tiempo, más recompensa!' }[modo];
  $('reg-prev').disabled = reg === 0; $('reg-next').disabled = reg === REGIONES.length - 1 || !abierto(NIVELES.indexOf(NIVELES.find((n) => n.id === REGIONES[reg + 1].ids[0])), p);
  const ids = R.ids, pos = ids.map((_, i) => [8 + i * (84 / (ids.length - 1)), 52 + Math.sin(i * 1.15 + reg) * 28]);
  $('ruta-svg').innerHTML = `<path d="M ${pos.map((q) => q[0] + ',' + q[1] * 0.6).join(' L ')}" fill="none" stroke="#fff4d6" stroke-width="1.6" stroke-dasharray="3 2.2" stroke-linecap="round" opacity=".9"/>`;
  let actual = ids.findIndex((id) => !(p[id] && p[id].estrellas)); if (actual < 0) actual = ids.length - 1;
  ids.forEach((id, i) => {
    const gi = NIVELES.findIndex((n) => n.id === id), n = NIVELES[gi], b = document.createElement('button'), est = (p[id] && p[id].estrellas) || 0, ok = abierto(gi, p);
    b.className = 'nodo' + (i === actual && ok ? ' actual' : ''); b.style.left = pos[i][0] + '%'; b.style.top = pos[i][1] + '%'; b.disabled = !ok; b.title = n.nombre;
    b.innerHTML = `${ok ? i + 1 : '🔒'}<span class="est">${[1, 2, 3].map((k) => `<span class="${k <= est ? 'on' : ''}">★</span>`).join('')}</span>`;
    b.onclick = () => jugar(n.id); cont.appendChild(b);
  });
}
function jugar(id, def) {
  Sonido.iniciar(); if (juego) { juego.destruir(); juego = null; } mostrar('juego');
  juego = new Juego($('juego'), hud, id, null, { modo: def ? 'normal' : modo, def }); window.__juego = juego;
}
$('btn-jugar').addEventListener('click', () => { Sonido.iniciar(); modo = 'normal'; reg = 0; const p = Perfil.progreso(); const ult = REGIONES.map((R, i) => i).filter((i) => abierto(NIVELES.findIndex((n) => n.id === REGIONES[i].ids[0]), p)).pop(); reg = ult || 0; mostrarMapa(); });
$('btn-volver').addEventListener('click', () => mostrar('menu'));
$('reg-prev').onclick = () => { reg = Math.max(0, reg - 1); construirMapa(); }; $('reg-next').onclick = () => { reg = Math.min(REGIONES.length - 1, reg + 1); construirMapa(); };
$('btn-taller').onclick = () => { Sonido.iniciar(); Menus.tienda(); }; $('btn-logros').onclick = () => Menus.logros(); $('btn-ajustes').onclick = () => Menus.ajustes(); $('btn-ayuda').onclick = () => Menus.ayuda();
$('btn-modos').onclick = () => { Sonido.iniciar(); Menus.modos((m) => {
  if (m === 'diario') { jugar(null, nivelDiario(new Date().toISOString().slice(0, 10))); return; }
  if (m === 'minijuego') { Menus.lluviaDeOro((mon) => Menus.modal('¡Lluvia de oro!', `<p class="monedas">+${mon} monedas</p>`)); return; }
  modo = m; reg = 0; mostrarMapa();
}); };
if (location.hash.startsWith('#jugar')) { const q = location.hash.slice(1).split('&'); const id = (q[0].split('=')[1]) || '1.1'; if (q[1]) modo = q[1].split('=')[1]; jugar(id); }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js').catch(() => {});
let pedido = null; const btn = $('btn-instalar');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; btn.hidden = false; });
btn.addEventListener('click', async () => { if (!pedido) return; pedido.prompt(); await pedido.userChoice; pedido = null; btn.hidden = true; });
