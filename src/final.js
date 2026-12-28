// Escena final animada: la princesa Elara sale del castillo al encontrarse con los trabajadores.
import * as A from './arte.js';
import { Sonido } from './audio.js';

const LINEAS = [
  [0, 'El último puente está reparado…'],
  [5, 'Los trabajadores recorren el camino hasta las puertas del castillo.'],
  [10.5, '«¡Lo habéis conseguido!», exclama la princesa Elara.'],
  [15.5, 'El hechizo de la tormenta se desvanece y el sol vuelve a brillar sobre el reino.'],
  [21, 'Gracias a ti, los caminos están unidos de nuevo.'],
  [26, 'FIN'],
];
const LINEAS_EP = { 1: '¡Praderas restauradas! Al otro lado del río, el bosque se tiñe de oro…', 2: 'El Bosque Dorado vuelve a ser transitable. Más allá, el aire se enfría…', 3: 'Las cumbres ya no bloquean el paso. Al caer la noche, algo brilla en el valle…', 4: 'El Valle Encantado te abre su sendero. Solo queda el último esfuerzo hasta el castillo…' };
export const epilogoDeRegion = (r) => LINEAS_EP[r] || '';

function princesa(g, x, y, s, t) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = 0.025; g.strokeStyle = '#4a2a1a';
  const b = Math.sin(t * 8) * 0.02;
  g.beginPath(); g.moveTo(-0.1, -0.32 + b); g.lineTo(0.1, -0.32 + b); g.lineTo(0.28, 0.18); g.quadraticCurveTo(0, 0.26, -0.28, 0.18); g.closePath(); g.fillStyle = '#ff7fb0'; g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-0.2, 0.12); g.quadraticCurveTo(0, 0.2, 0.2, 0.12); g.strokeStyle = '#ffd23f'; g.stroke(); g.strokeStyle = '#4a2a1a';
  g.beginPath(); g.arc(0, -0.45 + b, 0.13, 0, 7); g.fillStyle = '#f6d0a8'; g.fill(); g.stroke();
  g.beginPath(); g.arc(0, -0.5 + b, 0.14, Math.PI, 0); g.lineTo(0.14, -0.28 + b); g.quadraticCurveTo(0.2, -0.2, 0.1, -0.2 + b); g.lineTo(-0.1, -0.2 + b); g.quadraticCurveTo(-0.2, -0.2, -0.14, -0.28 + b); g.closePath(); g.fillStyle = '#a0522d'; g.fill(); g.stroke();
  g.beginPath(); g.arc(0, -0.45 + b, 0.1, 0.2, Math.PI - 0.2); g.fillStyle = '#f6d0a8'; g.fill();
  g.fillStyle = '#2a1a05'; g.beginPath(); g.arc(-0.04, -0.46 + b, 0.015, 0, 7); g.arc(0.04, -0.46 + b, 0.015, 0, 7); g.fill();
  g.beginPath(); g.arc(0, -0.42 + b, 0.04, 0.2, Math.PI - 0.2); g.strokeStyle = '#a03a3a'; g.lineWidth = 0.015; g.stroke();
  g.beginPath(); g.moveTo(-0.1, -0.6 + b); g.lineTo(-0.1, -0.7 + b); g.lineTo(-0.04, -0.63 + b); g.lineTo(0, -0.73 + b); g.lineTo(0.04, -0.63 + b); g.lineTo(0.1, -0.7 + b); g.lineTo(0.1, -0.6 + b); g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = '#8a5a00'; g.lineWidth = 0.02; g.stroke();
  const brazo = Math.sin(t * 6) * 0.15; g.strokeStyle = '#f6d0a8'; g.lineWidth = 0.05; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.1, -0.28 + b); g.lineTo(-0.28, -0.5 - brazo + b); g.moveTo(0.1, -0.28 + b); g.lineTo(0.28, -0.5 + brazo + b); g.stroke();
  g.restore();
}

export function verFinal(alCerrar) {
  const cv = document.createElement('canvas'); cv.id = 'minijuego'; cv.style.zIndex = 20; document.body.appendChild(cv); const g = cv.getContext('2d');
  let W, H; const ajustar = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; ajustar(); addEventListener('resize', ajustar);
  let t = 0, activo = true, ultimo = performance.now(); const conf = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: Math.random() * -1, v: 0.12 + Math.random() * 0.2, c: ['#ff6b8b', '#ffd23f', '#6ad14a', '#5ab0ff', '#ffffff'][i % 5], r: Math.random() * 6 }));
  Sonido.musica(true, 'menu'); Sonido.victoria();
  const cerrar = () => { if (!activo) return; activo = false; removeEventListener('resize', ajustar); cv.remove(); alCerrar && alCerrar(); };
  const salir = document.createElement('button'); salir.className = 'btn btn-principal'; salir.textContent = 'Volver al mapa'; salir.style.cssText = 'position:fixed;left:50%;bottom:7vh;transform:translateX(-50%);z-index:21;display:none'; salir.onclick = () => { salir.remove(); cerrar(); }; document.body.appendChild(salir);
  const omitir = document.createElement('button'); omitir.className = 'btn'; omitir.textContent = 'Saltar'; omitir.style.cssText = 'position:fixed;right:3vmin;top:max(3vmin,env(safe-area-inset-top,0px));z-index:21;font-size:max(2vmin,14px);padding:.3em .9em'; omitir.onclick = () => { t = Math.max(t, 26.5); }; document.body.appendChild(omitir);
  const bucle = (ms) => {
    if (!activo) { salir.remove(); omitir.remove(); return; } const dt = Math.min(0.05, (ms - ultimo) / 1000); ultimo = ms; t += dt;
    const u = H / 12, hz = H * 0.58;
    const cielo = g.createLinearGradient(0, 0, 0, hz); cielo.addColorStop(0, t < 15 ? '#5a6fb0' : '#2e8ad8'); cielo.addColorStop(1, t < 15 ? '#ffb27a' : '#bfe8ff'); g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,230,150,.9)'; g.beginPath(); g.arc(W * 0.2, hz - Math.min(1, t / 20) * H * 0.3, H * 0.07, 0, 7); g.fill();
    g.fillStyle = '#9ab0d8'; g.beginPath(); g.moveTo(0, hz); for (let x = 0; x <= W; x += W / 12) g.lineTo(x, hz - H * (0.09 + 0.06 * Math.sin(x * 0.004 + 1))); g.lineTo(W, hz); g.fill();
    const col = g.createLinearGradient(0, hz, 0, H); col.addColorStop(0, '#7bd857'); col.addColorStop(1, '#3f8a2a'); g.fillStyle = col; g.fillRect(0, hz, W, H - hz);
    // camino hacia el castillo
    g.beginPath(); g.moveTo(W * 0.02, H * 0.97); g.quadraticCurveTo(W * 0.3, H * 0.78, W * 0.58, H * 0.74); g.quadraticCurveTo(W * 0.7, H * 0.72, W * 0.74, hz + H * 0.08); g.lineTo(W * 0.77, hz + H * 0.08); g.quadraticCurveTo(W * 0.74, H * 0.74, W * 0.66, H * 0.8); g.quadraticCurveTo(W * 0.4, H * 0.9, W * 0.2, H * 1.03); g.closePath(); g.fillStyle = '#e8cf92'; g.fill(); g.strokeStyle = '#a07a3a'; g.lineWidth = 3; g.stroke();
    // castillo
    g.save(); g.translate(W * 0.6, hz - H * 0.2); g.scale(u * 0.55, u * 0.55); A.castillo(g, { x: 0, y: 0, w: 6, h: 6 }); g.restore();
    // trabajadores en fila avanzando
    const avance = Math.min(1, t / 9); for (let i = 0; i < 3; i++) { const p = Math.max(0, avance - i * 0.07), x = W * (0.05 + p * 0.55) + i * 6, y = H * (0.93 - p * 0.18) ; g.save(); g.translate(x, y); g.scale(u * 0.7, u * 0.7); A.obrero(g, 0, 0, 1, t * 5 + i, false, t, ['#3b6fd4', '#c8503a', '#3b9a5a'][i]); g.restore(); }
    // la princesa sale corriendo al encontrarse
    if (t > 9) { const p = Math.min(1, (t - 9) / 4); princesa(g, W * (0.7 - p * 0.12), H * (0.72 + p * 0.03), u * 1.5, t); }
    // confeti
    if (t > 12) conf.forEach((c) => { c.y += c.v * dt; c.r += dt * 4; if (c.y > 1.05) c.y = -0.05; g.save(); g.translate(c.x * W, c.y * H); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-5, -3, 10, 6); g.restore(); });
    // texto
    let txt = ''; LINEAS.forEach(([ti, tx]) => { if (t >= ti) txt = tx; });
    const fin = txt === 'FIN'; g.textAlign = 'center'; g.lineJoin = 'round'; g.font = `bold ${fin ? H * 0.12 : Math.max(18, H * 0.04)}px Georgia`; g.lineWidth = fin ? 12 : 6; g.strokeStyle = '#3a2410'; g.fillStyle = '#fff4d6';
    const y = fin ? H * 0.32 : H * 0.09, partes = []; if (!fin) { const pal = txt.split(' '); let l = ''; pal.forEach((w) => { if ((l + ' ' + w).length > Math.max(24, W / (H * 0.022))) { partes.push(l); l = w; } else l = l ? l + ' ' + w : w; }); partes.push(l); } else partes.push(txt);
    partes.forEach((l, i) => { g.strokeText(l, W / 2, y + i * H * 0.055); g.fillText(l, W / 2, y + i * H * 0.055); });
    if (fin) { g.font = `bold ${H * 0.035}px Georgia`; g.lineWidth = 6; g.strokeText('Gracias por jugar a Kingdom Restore', W / 2, H * 0.4); g.fillText('Gracias por jugar a Kingdom Restore', W / 2, H * 0.4); salir.style.display = 'block'; omitir.style.display = 'none'; }
    requestAnimationFrame(bucle);
  };
  requestAnimationFrame(bucle);
}
