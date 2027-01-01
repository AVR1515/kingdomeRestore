import { iniciarEscena } from './escena.js';
import { VERSION, FASE } from './version.js';
import { Hud } from './hud.js';
import { Juego } from './juego.js';
import { NIVELES, REGIONES, nivelDiario, nivelPersonal } from './niveles.js';
import { Sonido } from './audio.js';
import { Perfil } from './perfil.js';
import * as Menus from './menus.js';
import './ajustes.js';
// El editor y el final se cargan solo cuando se usan (primera carga más ligera)
const verFinal = (...a) => import('./final.js').then((m) => m.verFinal(...a));
const abrirEditor = (...a) => import('./editor.js').then((m) => m.abrirEditor(...a));

const $ = (id) => document.getElementById(id);
const escena = iniciarEscena($('escena'));
$('version').textContent = `v${VERSION} · ${FASE}`;

let juego = null, modo = 'normal', reg = 0;
const hud = new Hud({ salir: () => mostrarMapa(), nivel: (id) => jugar(id), final: () => { $('overlay').hidden = true; verFinal(() => mostrarMapa()); } });

function mostrar(vista) { // 'menu' | 'mapa' | 'juego'
  $('menu').hidden = vista !== 'menu'; $('mapa-niveles').hidden = vista !== 'mapa'; $('juego').hidden = vista !== 'juego'; $('hud').hidden = vista !== 'juego';
  $('overlay').hidden = true; $('escena').hidden = vista === 'juego'; if (vista !== 'juego') Sonido.tema('menu'); if (vista === 'juego') escena.parar(); else escena.reanudar();
}
const abierto = (i, p) => i === 0 || !!(p[NIVELES[i - 1].id] && p[NIVELES[i - 1].id].estrellas);
const HISTORIA = {
  intro: ['La princesa Elara', 'Un hechizo de tormenta ha roto los caminos del reino y la princesa Elara espera en el castillo. Tus trabajadores solo cuentan con su ingenio, un poco de comida y mucha prisa: ¡repara los caminos y puentes antes de que se acabe el tiempo!'],
  2: ['Bosque Dorado', 'Al otro lado del río, el otoño ha cubierto los senderos de maleza espinosa. Los aldeanos dicen que alguien la ha hecho crecer a propósito…'],
  3: ['Cumbres Heladas', 'El viento del norte trae ventiscas y bloques de hielo. Los soldados levantaron barricadas para frenar al hechizo, pero ahora también te bloquean el paso.'],
  4: ['Valle Encantado', 'Cae la noche y las luciérnagas iluminan el valle. Las hadas te observan: solo ayudarán a quien demuestre ser digno del reino.'],
  5: ['Reino de Ceniza', 'El origen del hechizo está cerca. Entre brasas y barricadas, queda un último esfuerzo hasta el castillo de la princesa.'],
};
function historia(k, alCerrar) { if (Perfil.visto('h' + k)) { alCerrar && alCerrar(); return; } Perfil.marcarVisto('h' + k); const [t, x] = HISTORIA[k]; Menus.modal(t, `<p class="relato">${x}</p>`, [['m-cerrar', 'Continuar', 'btn-principal']]); $('m-cerrar').onclick = () => { Menus.cerrar(); alCerrar && alCerrar(); }; }
function mostrarMapa() { if (juego) { juego.destruir(); juego = null; } mostrar('mapa'); construirMapa(); }
function construirMapa() {
  const p = Perfil.progreso(), cont = $('ruta-niveles'), R = REGIONES[reg]; cont.querySelectorAll('.nodo').forEach((n) => n.remove());
  if (R.id > 1) historia(R.id);
  $('reg-nombre').textContent = R.nombre; $('reg-sub').textContent = R.sub; $('etq-modo-mapa').textContent = { normal: '', relajado: 'Modo relajado: sin límite de tiempo', contrarreloj: 'Modo contrarreloj: ¡menos tiempo, más recompensa!' }[modo];
  $('reg-prev').disabled = reg === 0; $('reg-next').disabled = reg === REGIONES.length - 1 || !abierto(NIVELES.indexOf(NIVELES.find((n) => n.id === REGIONES[reg + 1].ids[0])), p);
  // Disposición en serpentín (2 filas): ningún nivel ni sus estrellas se tocan, sea cual sea el tamaño de pantalla
  const ids = R.ids, porFila = Math.ceil(ids.length / 2), pos = ids.map((_, i) => { const f = Math.floor(i / porFila), c = i % porFila, cc = f % 2 ? porFila - 1 - c : c; return [12 + cc * (76 / (porFila - 1)), f ? 74 : 27]; });
  { const q = pos.map((v) => [v[0], v[1] * 0.6]); let d = `M ${q[0][0]},${q[0][1]}`; for (let i = 1; i < q.length; i++) { const [x0, y0] = q[i - 1], [x1, y1] = q[i]; if (Math.abs(x1 - x0) < 0.5) d += ` C ${x0 + 6},${y0 + (y1 - y0) * 0.2} ${x1 + 6},${y1 - (y1 - y0) * 0.2} ${x1},${y1}`; else d += ` L ${x1},${y1}`; }
    $('ruta-svg').innerHTML = `<path d="${d}" fill="none" stroke="#5a3a14" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="#d9a850" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="#fff3c0" stroke-width="2.5" stroke-dasharray="1 11" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`; }
  let actual = ids.findIndex((id) => !(p[id] && p[id].estrellas)); if (actual < 0) actual = ids.length - 1;
  ids.forEach((id, i) => {
    const gi = NIVELES.findIndex((n) => n.id === id), n = NIVELES[gi], b = document.createElement('button'), est = (p[id] && p[id].estrellas) || 0, ok = abierto(gi, p);
    b.className = 'nodo' + (i === actual && ok ? ' actual' : ''); b.style.left = pos[i][0] + '%'; b.style.top = pos[i][1] + '%'; b.disabled = !ok; b.title = n.nombre;
    b.innerHTML = `${ok ? i + 1 : '🔒'}<span class="est">${[1, 2, 3].map((k) => `<span class="${k <= est ? 'on' : ''}">★</span>`).join('')}</span>`;
    b.onclick = () => jugar(n.id); cont.appendChild(b);
  });
}
document.addEventListener('visibilitychange', () => Sonido.pausar(document.hidden));
let cargando = false;
function jugar(id, def, rapido) {
  if (cargando) return; // evita dobles toques mientras se prepara el nivel
  Sonido.iniciar(); if (juego) { juego.destruir(); juego = null; }
  const crear = () => { try { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* no disponible */ } mostrar('juego'); juego = new Juego($('juego'), hud, id, null, { modo: def ? 'normal' : modo, def }); window.__juego = juego; } finally { cargando = false; $('cargando').hidden = true; } };
  if (rapido) { crear(); return; }
  // respuesta inmediata al toque: primero se muestra «Cargando…» y después se construye el mundo (que es lo que tarda en teléfonos lentos)
  cargando = true; $('cargando').hidden = false; requestAnimationFrame(() => setTimeout(crear, 30));
}
$('btn-jugar').addEventListener('click', () => { Sonido.iniciar(); modo = 'normal'; reg = 0; const p = Perfil.progreso(); const ult = REGIONES.map((R, i) => i).filter((i) => abierto(NIVELES.findIndex((n) => n.id === REGIONES[i].ids[0]), p)).pop(); reg = ult || 0; historia('intro', () => mostrarMapa()); });
$('btn-volver').addEventListener('click', () => mostrar('menu'));
$('reg-prev').onclick = () => { reg = Math.max(0, reg - 1); construirMapa(); }; $('reg-next').onclick = () => { reg = Math.min(REGIONES.length - 1, reg + 1); construirMapa(); };
$('btn-taller').onclick = () => { Sonido.iniciar(); Menus.tienda(); }; $('btn-logros').onclick = () => Menus.logros(); $('btn-ajustes').onclick = () => Menus.ajustes(); $('btn-ayuda').onclick = () => Menus.ayuda();
$('btn-modos').onclick = () => { Sonido.iniciar(); Menus.modos((m, ex) => {
  if (m === 'editor') { abrirEditor((def) => jugar(null, def)); return; }
  if (m === 'personal') { jugar(null, nivelPersonal(ex.codigo, ex.tema, ex.dif)); return; }
  if (m === 'diario') { jugar(null, nivelDiario(new Date().toISOString().slice(0, 10))); return; }
  if (m === 'avispones') { Menus.cazaAvispones((mon, ok) => Menus.modal(ok ? '¡Plaga eliminada!' : 'Se acabó el tiempo', `<p class="monedas">+${mon} monedas</p>`)); return; }
  if (m === 'minijuego') { Menus.lluviaDeOro((mon) => Menus.modal('¡Lluvia de oro!', `<p class="monedas">+${mon} monedas</p>`)); return; }
  modo = m; reg = 0; mostrarMapa();
}); };
if (location.hash.startsWith('#jugar')) { const q = location.hash.slice(1).split('&'); const id = (q[0].split('=')[1]) || '1.1'; if (q[1]) modo = q[1].split('=')[1]; jugar(id, null, true); }

// En la app instalada (sobre todo iOS) la ventana puede medir menos que la pantalla y dejar una franja abajo: se mide la diferencia y el lienzo la cubre.
{ const medir = () => { const ins = navigator.standalone || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches, ap = innerWidth > innerHeight, lado = Math.min(screen.width, screen.height), largo = Math.max(screen.width, screen.height), alto = ap ? lado : largo, d = ins ? Math.max(0, Math.min(80, alto - innerHeight)) : 0, ant = document.documentElement.style.getPropertyValue('--extra');
    if (ant !== d + 'px') { document.documentElement.style.setProperty('--extra', d + 'px'); if (d > 0 || ant) requestAnimationFrame(() => dispatchEvent(new Event('resize'))); } };
  addEventListener('resize', medir); addEventListener('orientationchange', () => setTimeout(medir, 300)); medir(); setTimeout(medir, 600); }
// Diagnóstico: 5 toques seguidos en la esquina superior izquierda muestran las medidas de la pantalla (para depurar franjas en la PWA)
{ let n = 0, t0 = 0, caja = null, iv = 0; const medidas = () => { const v = (id) => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().height) : '-'; }; const vv = window.visualViewport;
    return ['inner ' + innerWidth + 'x' + innerHeight, 'outer ' + outerWidth + 'x' + outerHeight, 'screen ' + screen.width + 'x' + screen.height, 'avail ' + screen.availWidth + 'x' + screen.availHeight, 'visualViewport ' + (vv ? Math.round(vv.width) + 'x' + Math.round(vv.height) + ' off ' + Math.round(vv.offsetTop) : '-'), 'clientH ' + document.documentElement.clientHeight, 'vh ' + v('sonda') + ' lvh ' + v('sonda2') + ' dvh ' + v('sonda3') + ' svh ' + v('sonda4') + ' 100% ' + v('sonda5'), 'safe-bottom ' + v('sonda6'), 'dpr ' + devicePixelRatio, 'standalone ' + (navigator.standalone || matchMedia('(display-mode: standalone)').matches), '--extra ' + document.documentElement.style.getPropertyValue('--extra'), 'fps ' + (window.__juego && window.__juego.ema ? Math.round(1 / window.__juego.ema) : '-') + ' calidad-baja ' + !!(window.__juego && window.__juego.baja) + ' errores-bucle ' + ((window.__juego && window.__juego.errores) || 0) + ' dprR ' + (window.__juego && window.__juego.dprR ? window.__juego.dprR.toFixed(2) : '-') + ' RAM ' + (navigator.deviceMemory || '?') + 'GB cores ' + (navigator.hardwareConcurrency || '?'), 'canvas ' + [...document.querySelectorAll('canvas')].map((c) => c.clientWidth + 'x' + c.clientHeight).join(' ')].join('\n'); };
  addEventListener('pointerdown', (e) => { if (e.clientX > 90 || e.clientY > 90) return; const ahora = Date.now(); n = ahora - t0 < 3000 ? n + 1 : 1; t0 = ahora; if (n >= 5) { n = 0;
    if (caja) { caja.remove(); caja = null; clearInterval(iv); return; }
    ['sonda', 'sonda2', 'sonda3', 'sonda4', 'sonda5', 'sonda6'].forEach((id) => { if (!document.getElementById(id)) { const d = document.createElement('div'); d.id = id; document.body.appendChild(d); } });
    caja = document.createElement('div'); caja.id = 'diag'; document.body.appendChild(caja); const act = () => { caja.textContent = medidas(); }; act(); iv = setInterval(act, 700); } }, true); }
if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js').then((reg) => { reg.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); }).catch(() => {}));
let pedido = null; const btn = $('btn-instalar');
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedido = e; btn.hidden = false; });
btn.addEventListener('click', async () => { if (!pedido) return; pedido.prompt(); await pedido.userChoice; pedido = null; btn.hidden = true; });
