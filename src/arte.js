// Arte procedural original: todo se dibuja con Canvas 2D en "unidades de casilla" (1 = una casilla).
import { rng } from './util.js';

export const sombra = (c, x, y, rx, ry, a = 0.3) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = `rgba(10,28,8,${a})`; c.fill(); };
export function esfera(c, x, y, r, l, m, o) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r * 1.05);
  g.addColorStop(0, l); g.addColorStop(0.55, m); g.addColorStop(1, o);
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill();
}
const lg = (c, x0, y0, x1, y1, st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
export function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

export const PALETAS = {
  verde: ['#9bdc62', '#4f9a36', '#2a6a2a'], oscuro: ['#72bb50', '#2f7a33', '#184d27'],
  oro: ['#dcdc62', '#9ab33a', '#5d7a28'], otono: ['#ecc050', '#b97d2a', '#7a4a1a'],
};

export function arbol(c, x, y, s, pal, seed) {
  const r = rng(seed);
  sombra(c, x + 0.14 * s, y + 0.05 * s, 0.52 * s, 0.17 * s, 0.34);
  c.beginPath(); c.moveTo(x - 0.09 * s, y); c.quadraticCurveTo(x - 0.05 * s, y - 0.2 * s, x - 0.05 * s, y - 0.42 * s); c.lineTo(x + 0.05 * s, y - 0.42 * s); c.quadraticCurveTo(x + 0.05 * s, y - 0.2 * s, x + 0.09 * s, y);
  c.fillStyle = lg(c, x - 0.09 * s, 0, x + 0.09 * s, 0, [[0, '#94632f'], [1, '#442810']]); c.fill();
  const cy = y - 0.66 * s;
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = r() * 0.3 * s; esfera(c, x + Math.cos(a) * d, cy + 0.08 * s + Math.sin(a) * d * 0.7, (0.25 + r() * 0.09) * s, pal[1], pal[2], '#0f2e18'); }
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = r() * 0.3 * s; esfera(c, x + Math.cos(a) * d, cy - 0.02 * s + Math.sin(a) * d * 0.7, (0.19 + r() * 0.08) * s, pal[0], pal[1], pal[2]); }
  for (let i = 0; i < 6; i++) { const a = -2.4 + r() * 1.5, d = 0.12 * s + r() * 0.2 * s; c.beginPath(); c.arc(x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, (0.05 + r() * 0.05) * s, 0, 7); c.fillStyle = 'rgba(255,255,200,.2)'; c.fill(); }
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 0.38 * s; c.beginPath(); c.arc(x + Math.cos(a) * d, cy + Math.sin(a) * d * 0.75, 0.012 * s, 0, 7); c.fillStyle = r() > 0.5 ? 'rgba(20,60,20,.5)' : 'rgba(210,240,140,.5)'; c.fill(); }
}
export function pino(c, x, y, s, seed) {
  sombra(c, x + 0.12 * s, y + 0.04 * s, 0.4 * s, 0.13 * s, 0.34);
  c.fillStyle = '#5a3818'; c.fillRect(x - 0.045 * s, y - 0.3 * s, 0.09 * s, 0.3 * s);
  for (let i = 0; i < 4; i++) {
    const yy = y - 0.18 * s - i * 0.22 * s, w = (0.4 - i * 0.075) * s, h = 0.4 * s;
    c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - h); c.lineTo(x + w, yy); c.quadraticCurveTo(x, yy + 0.06 * s, x - w, yy);
    c.fillStyle = lg(c, x - w, 0, x + w, 0, [[0, '#4cae5c'], [0.45, '#2c8a4a'], [1, '#14502d']]); c.fill();
    c.beginPath(); c.moveTo(x - w * 0.9, yy - 0.02 * s); c.lineTo(x, yy - h * 0.95); c.lineTo(x - w * 0.2, yy - 0.02 * s); c.fillStyle = 'rgba(190,255,170,.18)'; c.fill();
  }
}
export function arbusto(c, x, y, s, seed) {
  const r = rng(seed); sombra(c, x + 0.05 * s, y + 0.03 * s, 0.34 * s, 0.1 * s, 0.3);
  for (let i = 0; i < 5; i++) esfera(c, x + (r() - 0.5) * 0.4 * s, y - 0.1 * s - r() * 0.1 * s, (0.13 + r() * 0.06) * s, '#8ad65a', '#3f9034', '#1d5a27');
  if (r() > 0.55) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * 0.4 * s, y - 0.12 * s - r() * 0.1 * s, 0.02 * s, 0, 7); c.fillStyle = ['#ff6b8b', '#fff', '#ffd23f'][i % 3]; c.fill(); }
}
export function roca(c, x, y, s, seed, musgo = true) {
  const r = rng(seed), n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 - 1.2, rr2 = s * (0.8 + r() * 0.28); pts.push([x + Math.cos(a) * rr2, y - s * 0.28 + Math.sin(a) * rr2 * 0.68]); }
  sombra(c, x + s * 0.16, y + s * 0.18, s * 1.0, s * 0.26, 0.34);
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
  c.fillStyle = lg(c, x - s, y - s, x + s, y + s * 0.4, [[0, '#cfcabb'], [0.5, '#9d9889'], [1, '#5f5a50']]); c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 4; i++) { const p = pts[(i * 2) % n], q = pts[(i * 2 + 2) % n]; c.beginPath(); c.moveTo(x, y - s * 0.3); c.lineTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.closePath(); c.fillStyle = i < 2 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.2)'; c.fill(); }
  if (musgo) for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x - s * 0.4 + r() * s * 0.8, y - s * 0.62 + r() * s * 0.2, s * (0.1 + r() * 0.12), s * 0.07, 0, 0, 7); c.fillStyle = 'rgba(90,170,60,.8)'; c.fill(); }
  c.restore();
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.strokeStyle = 'rgba(40,30,20,.45)'; c.lineWidth = 0.018; c.stroke();
}
export function tronco(c, x, y, len, rad, ang, seed = 1) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); rr(c, -len / 2, -rad, len, rad * 2, rad * 0.5); c.fillStyle = lg(c, 0, -rad, 0, rad, [[0, '#c48a4a'], [0.5, '#8a5a2b'], [1, '#52301a']]); c.fill();
  c.strokeStyle = 'rgba(40,20,8,.35)'; c.lineWidth = 0.012;
  for (let i = 0; i < 6; i++) { const yy = -rad * 0.8 + i * rad * 0.3; c.beginPath(); c.moveTo(-len / 2 + rad * 0.5, yy); c.lineTo(len / 2 - rad * 0.5, yy + (i % 2 ? 0.01 : -0.01)); c.stroke(); }
  c.beginPath(); c.ellipse(len / 2, 0, rad * 0.45, rad, 0, 0, 7); c.fillStyle = '#ecc68a'; c.fill(); c.strokeStyle = 'rgba(80,40,10,.6)'; c.lineWidth = 0.014; c.stroke();
  c.beginPath(); c.ellipse(len / 2, 0, rad * 0.22, rad * 0.55, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(len / 2, 0, rad * 0.08, rad * 0.22, 0, 0, 7); c.stroke();
  c.restore();
}
export function pilaTroncos(c, n) {
  sombra(c, 0.04, 0.2, 0.46, 0.13, 0.32);
  const filas = n >= 5 ? 3 : n >= 3 ? 2 : 1; let k = 0;
  for (let f = 0; f < filas; f++) for (let i = 0; i < filas - f + (n >= 5 ? 1 : 0) && k < Math.max(n, 1) + 2; i++, k++) tronco(c, -0.18 + i * 0.2 + f * 0.1, 0.1 - f * 0.13, 0.52, 0.075, -0.05 + (k % 3) * 0.03);
}
export function pilaPiedras(c, n) {
  sombra(c, 0.04, 0.2, 0.44, 0.12, 0.32);
  const cnt = Math.min(2 + n, 6), r = rng(9);
  for (let i = 0; i < cnt; i++) roca(c, -0.22 + (i % 3) * 0.22 + (r() - 0.5) * 0.05, 0.14 - Math.floor(i / 3) * 0.16, 0.11 + r() * 0.04, i + 3, false);
}
export function pilaComida(c, n) {
  sombra(c, 0.02, 0.2, 0.42, 0.12, 0.32);
  // barril
  rr(c, -0.3, -0.18, 0.28, 0.34, 0.06); c.fillStyle = lg(c, -0.3, 0, -0.02, 0, [[0, '#b5793a'], [0.5, '#d29a55'], [1, '#6d4219']]); c.fill();
  c.fillStyle = '#3a3a42'; c.fillRect(-0.3, -0.1, 0.28, 0.035); c.fillRect(-0.3, 0.07, 0.28, 0.035);
  // cesta con manzanas
  rr(c, 0.0, -0.02, 0.32, 0.2, 0.05); c.fillStyle = lg(c, 0, 0, 0, 0.2, [[0, '#d9a85a'], [1, '#8c5d28']]); c.fill();
  const r = rng(n + 1); for (let i = 0; i < 3 + n; i++) esfera(c, 0.04 + (i % 4) * 0.075 + r() * 0.01, -0.02 - Math.floor(i / 4) * 0.06, 0.05, '#ff8a7a', '#d92b2b', '#7a1010');
  // saco
  c.beginPath(); c.ellipse(-0.05, 0.08, 0.14, 0.1, 0, 0, 7); c.fillStyle = lg(c, -0.2, 0, 0.1, 0, [[0, '#e8dcb6'], [1, '#b6a577']]); c.fill();
}
export function pilaOro(c, n, t = 0) {
  sombra(c, 0.02, 0.2, 0.4, 0.12, 0.32);
  rr(c, -0.24, -0.08, 0.48, 0.26, 0.05); c.fillStyle = lg(c, 0, -0.08, 0, 0.18, [[0, '#a8672b'], [1, '#5e3515']]); c.fill();
  c.fillStyle = '#e0b030'; c.fillRect(-0.24, 0.0, 0.48, 0.03);
  rr(c, -0.24, -0.2, 0.48, 0.16, 0.06); c.fillStyle = lg(c, 0, -0.2, 0, -0.04, [[0, '#c98a45'], [1, '#8a5522']]); c.fill();
  const r = rng(4); for (let i = 0; i < 7 + n * 2; i++) { const x = -0.2 + r() * 0.4, y = -0.17 + r() * 0.06; esfera(c, x, y, 0.055, '#fff2a0', '#ffc928', '#b8780f'); }
}
export function iconoRecurso(tipo, px = 64) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.setTransform(px, 0, 0, px, px / 2, px * 0.58);
  x.scale(1.5, 1.5);
  if (tipo === 'madera') pilaTroncos(x, 3); else if (tipo === 'piedra') pilaPiedras(x, 2); else if (tipo === 'comida') pilaComida(x, 2); else pilaOro(x, 2);
  return c.toDataURL();
}

// ---------- obstáculos ----------
export function obsArbol(c) { sombra(c, 0.02, 0.2, 0.55, 0.14, 0.34); tronco(c, -0.03, 0.08, 0.95, 0.12, 0.32); tronco(c, 0.04, -0.1, 0.8, 0.1, -0.25);
  for (let i = 0; i < 5; i++) esfera(c, -0.35 + i * 0.12, 0.02 - (i % 2) * 0.12, 0.06, '#8ad65a', '#3f9034', '#1d5a27'); }
export function obsRoca(c) { roca(c, 0, 0.12, 0.34, 21); roca(c, 0.3, 0.2, 0.15, 5, false); roca(c, -0.3, 0.2, 0.12, 8, false); }
export function obsCaminoRoto(c) {
  const r = rng(3);
  c.beginPath(); c.ellipse(0, 0.02, 0.42, 0.3, 0, 0, 7); c.fillStyle = lg(c, 0, -0.3, 0, 0.3, [[0, '#7a5a34'], [1, '#4a3320']]); c.fill();
  c.beginPath(); c.ellipse(0, 0.04, 0.3, 0.2, 0, 0, 7); c.fillStyle = '#2e2014'; c.fill();
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 0.3 + r() * 0.15; roca(c, Math.cos(a) * d, Math.sin(a) * d * 0.7 + 0.1, 0.06 + r() * 0.04, i + 40, false); }
  c.strokeStyle = 'rgba(30,20,10,.7)'; c.lineWidth = 0.018; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo((r() - 0.5) * 0.6, -0.25); c.lineTo((r() - 0.5) * 0.9, 0.3); c.stroke(); }
}
export function dibujarPlanchas(c, rotas) {
  const r = rng(2);
  for (let i = 0; i < 6; i++) {
    const x = -0.42 + i * 0.165; if (rotas && (i === 1 || i === 2 || i === 4)) continue;
    const dy = rotas ? (r() - 0.5) * 0.05 : 0, ro = rotas ? (r() - 0.5) * 0.25 : 0;
    c.save(); c.translate(x + 0.07, dy); c.rotate(ro);
    rr(c, -0.07, -0.5, 0.14, 1.0, 0.015); c.fillStyle = lg(c, -0.07, 0, 0.07, 0, [[0, '#b98448'], [0.5, '#a1703a'], [1, '#6e4724']]); c.fill();
    c.strokeStyle = 'rgba(40,20,8,.45)'; c.lineWidth = 0.012; c.stroke();
    c.fillStyle = 'rgba(30,20,10,.7)'; c.beginPath(); c.arc(0, -0.4, 0.012, 0, 7); c.arc(0, 0.4, 0.012, 0, 7); c.fill();
    c.restore();
  }
}
export function dibujarPuente(c, rotas) {
  // vigas
  [-0.44, 0.44].forEach((y) => { rr(c, -0.5, y - 0.04, 1, 0.08, 0.02); c.fillStyle = '#5a3a1a'; c.fill(); });
  dibujarPlanchas(c, rotas);
  [-0.5, 0.5].forEach((y) => { [-0.5, 0.5].forEach((x) => { rr(c, x - 0.045, y - 0.1, 0.09, 0.18, 0.02); c.fillStyle = lg(c, x - 0.045, 0, x + 0.045, 0, [[0, '#a5733c'], [1, '#583519']]); c.fill(); }); });
  if (!rotas) { c.strokeStyle = '#d8c79a'; c.lineWidth = 0.02; [-0.5, 0.5].forEach((y) => { c.beginPath(); c.moveTo(-0.5, y - 0.07); c.lineTo(0.5, y - 0.07); c.stroke(); }); }
}
export function dibujarCaminoReparado(c) { // adoquines frescos
  const r = rng(77);
  for (let i = 0; i < 14; i++) { const x = (r() - 0.5) * 0.7, y = (r() - 0.5) * 0.7; c.beginPath(); c.ellipse(x, y, 0.09, 0.065, r(), 0, 7); c.fillStyle = ['#e5d7b8', '#d3bf98', '#c2ac86'][i % 3]; c.fill(); c.strokeStyle = 'rgba(70,45,20,.45)'; c.lineWidth = 0.012; c.stroke(); }
}

// ---------- obrero ----------
export function obrero(c, x, y, dir, fase, trabajando, t, camisa = '#3b6fd4') {
  c.save(); c.translate(x, y); if (dir < 0) c.scale(-1, 1);
  sombra(c, 0, 0.02, 0.17, 0.06, 0.4);
  const sw = trabajando ? 0 : Math.sin(fase * 11) * 0.05, bob = trabajando ? 0 : Math.abs(Math.sin(fase * 11)) * 0.02;
  c.fillStyle = '#5a3d22'; rr(c, -0.07 + sw, -0.16, 0.06, 0.17, 0.02); c.fill(); rr(c, 0.01 - sw, -0.16, 0.06, 0.17, 0.02); c.fill();
  rr(c, -0.115, -0.38 - bob, 0.23, 0.26, 0.07); c.fillStyle = lg(c, -0.115, 0, 0.115, 0, [[0, camisa], [1, '#1d3f8a']]); c.fill();
  c.fillStyle = '#6a4220'; c.fillRect(-0.115, -0.2 - bob, 0.23, 0.03);
  // brazo + herramienta
  const ang = trabajando ? Math.sin(t * 11) * 0.9 - 0.4 : 0.3 + sw * 3;
  c.save(); c.translate(0.09, -0.34 - bob); c.rotate(ang);
  c.fillStyle = '#f1c9a0'; c.fillRect(-0.025, 0, 0.05, 0.14);
  if (trabajando) { c.fillStyle = '#7a4a21'; c.fillRect(-0.012, 0.08, 0.024, 0.24); c.fillStyle = '#aab2bb'; c.fillRect(-0.07, 0.28, 0.14, 0.06); }
  c.restore();
  c.beginPath(); c.arc(0, -0.46 - bob, 0.085, 0, 7); c.fillStyle = '#f6d0a8'; c.fill();
  c.beginPath(); c.ellipse(0, -0.51 - bob, 0.12, 0.035, 0, 0, 7); c.fillStyle = '#b93a2a'; c.fill();
  c.beginPath(); c.arc(0, -0.52 - bob, 0.075, Math.PI, 0); c.fill();
  c.fillStyle = '#2a1a0c'; c.beginPath(); c.arc(0.03, -0.465 - bob, 0.011, 0, 7); c.fill();
  c.restore();
}

// ---------- edificios (esquina superior izquierda en x,y; tamaño w×h) ----------
function paja(c, x, y, w, h, base = '#e0b536') {
  const r = rng(x * 31 + y);
  c.beginPath(); c.moveTo(x + w * 0.2, y + h * 0.02); c.lineTo(x + w * 0.8, y + h * 0.02); c.lineTo(x + w * 1.04, y + h * 0.56); c.lineTo(x - w * 0.04, y + h * 0.56); c.closePath();
  c.fillStyle = lg(c, 0, y, 0, y + h * 0.56, [[0, '#f3d363'], [1, base]]); c.fill();
  c.save(); c.clip();
  for (let i = 0; i < 90; i++) { const px = x + r() * w, py = y + r() * h * 0.56; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 0.02, py + 0.1); c.strokeStyle = r() > 0.5 ? 'rgba(120,80,10,.35)' : 'rgba(255,240,150,.4)'; c.lineWidth = 0.012; c.stroke(); }
  c.restore();
  c.beginPath(); c.moveTo(x - w * 0.04, y + h * 0.56); c.lineTo(x + w * 1.04, y + h * 0.56); c.strokeStyle = 'rgba(80,50,10,.6)'; c.lineWidth = 0.03; c.stroke();
}
function tejas(c, x, y, w, h, col) {
  c.beginPath(); c.moveTo(x + w * 0.18, y + h * 0.02); c.lineTo(x + w * 0.82, y + h * 0.02); c.lineTo(x + w * 1.05, y + h * 0.56); c.lineTo(x - w * 0.05, y + h * 0.56); c.closePath();
  c.fillStyle = lg(c, 0, y, 0, y + h * 0.56, [[0, col[0]], [1, col[1]]]); c.fill(); c.save(); c.clip();
  c.strokeStyle = 'rgba(60,15,5,.35)'; c.lineWidth = 0.012; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x - 0.1, y + i * h * 0.095); c.lineTo(x + w + 0.1, y + i * h * 0.095); c.stroke(); }
  c.restore();
}
function paredes(c, x, y, w, h) {
  rr(c, x + w * 0.03, y + h * 0.5, w * 0.94, h * 0.44, 0.04); c.fillStyle = lg(c, x, 0, x + w, 0, [[0, '#d9c9a6'], [0.7, '#bba982'], [1, '#8f7d58']]); c.fill();
  c.strokeStyle = 'rgba(70,50,25,.35)'; c.lineWidth = 0.012; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + w * 0.03, y + h * (0.5 + i * 0.11)); c.lineTo(x + w * 0.97, y + h * (0.5 + i * 0.11)); c.stroke(); }
  c.fillStyle = '#4a2c12'; c.fillRect(x + w * 0.03, y + h * 0.5, w * 0.94, 0.03);
}
export function casa(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.55, y + h * 0.95, w * 0.62, h * 0.12, 0.34);
  paredes(c, x, y, w, h);
  rr(c, x + w * 0.4, y + h * 0.66, w * 0.2, h * 0.28, 0.05); c.fillStyle = '#5a3515'; c.fill();
  rr(c, x + w * 0.1, y + h * 0.66, w * 0.18, h * 0.14, 0.03); c.fillStyle = '#ffd88a'; c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 0.02; c.stroke();
  rr(c, x + w * 0.72, y + h * 0.66, w * 0.18, h * 0.14, 0.03); c.fillStyle = '#ffd88a'; c.fill(); c.stroke();
  if (d.teja === 'roja') tejas(c, x, y, w, h, ['#d9694a', '#a43a24']); else paja(c, x, y, w, h);
  rr(c, x + w * 0.72, y - h * 0.08, w * 0.1, h * 0.26, 0.02); c.fillStyle = '#8c8a85'; c.fill();
}
export function granja(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.5, y + h * 0.96, w * 0.6, h * 0.1, 0.3);
  rr(c, x + 0.02, y + h * 0.3, w - 0.04, h * 0.66, 0.06); c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#7a5230'], [1, '#573719']]); c.fill();
  for (let i = 0; i < 5; i++) { const yy = y + h * 0.42 + i * h * 0.11; c.beginPath(); c.moveTo(x + 0.08, yy); c.lineTo(x + w - 0.08, yy); c.strokeStyle = '#3d2610'; c.lineWidth = 0.025; c.stroke();
    for (let k = 0; k < 7; k++) { c.beginPath(); c.ellipse(x + 0.14 + k * (w - 0.3) / 6, yy - 0.025, 0.04, 0.05, 0, 0, 7); c.fillStyle = i % 2 ? '#68c04a' : '#8bd45a'; c.fill(); } }
  casa(c, { x: x + w * 0.05, y: y - h * 0.15, w: w * 0.48, h: h * 0.5, teja: 'roja' });
  esfera(c, x + w * 0.82, y + h * 0.27, 0.12, '#f4dc7a', '#d9b445', '#8a6a1e');
}
export function aserradero(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.5, y + h * 0.96, w * 0.62, h * 0.1, 0.3);
  paredes(c, x, y, w, h); rr(c, x + w * 0.1, y + h * 0.62, w * 0.35, h * 0.3, 0.04); c.fillStyle = '#2d1c0e'; c.fill();
  tejas(c, x, y, w, h, ['#9a6a3c', '#6b4425']);
  c.beginPath(); c.arc(x + w * 0.74, y + h * 0.78, 0.2, 0, 7); c.fillStyle = lg(c, 0, y + h * 0.6, 0, y + h * 0.95, [[0, '#d7dde3'], [1, '#8a939c']]); c.fill();
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; c.beginPath(); c.moveTo(x + w * 0.74 + Math.cos(a) * 0.2, y + h * 0.78 + Math.sin(a) * 0.2); c.lineTo(x + w * 0.74 + Math.cos(a + 0.2) * 0.26, y + h * 0.78 + Math.sin(a + 0.2) * 0.26); c.lineTo(x + w * 0.74 + Math.cos(a + 0.4) * 0.2, y + h * 0.78 + Math.sin(a + 0.4) * 0.2); c.fillStyle = '#9aa3ab'; c.fill(); }
  for (let i = 0; i < 4; i++) tronco(c, x - 0.05 + i * 0.0, y + h * 0.98 - i * 0.07, 0.5, 0.06, 0.02);
}
export function cantera(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.5, y + h * 0.92, w * 0.62, h * 0.12, 0.3);
  c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.58, w * 0.52, h * 0.38, 0, 0, 7); c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#8f8a7c'], [1, '#55514a']]); c.fill();
  c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.62, w * 0.34, h * 0.22, 0, 0, 7); c.fillStyle = '#35332e'; c.fill();
  [[0.2, 0.3, 0.2, 1], [0.7, 0.28, 0.17, 2], [0.5, 0.85, 0.18, 3], [0.85, 0.7, 0.14, 4], [0.12, 0.72, 0.13, 5]].forEach(([a, b, s, k]) => roca(c, x + w * a, y + h * b + 0.1, s, k, false));
  c.beginPath(); c.moveTo(x + w * 0.62, y + h * 0.1); c.lineTo(x + w * 0.78, y + h * 0.4); c.strokeStyle = '#7a4a21'; c.lineWidth = 0.05; c.stroke();
}
export function mina(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.5, y + h * 0.95, w * 0.6, h * 0.1, 0.3);
  c.beginPath(); c.moveTo(x, y + h * 0.9); c.quadraticCurveTo(x + w * 0.05, y + h * 0.1, x + w * 0.5, y + h * 0.05); c.quadraticCurveTo(x + w * 0.95, y + h * 0.1, x + w, y + h * 0.9); c.closePath();
  c.fillStyle = lg(c, x, y, x + w, y + h, [[0, '#b0a898'], [1, '#5f5a50']]); c.fill();
  c.beginPath(); c.moveTo(x + w * 0.25, y + h * 0.9); c.lineTo(x + w * 0.25, y + h * 0.5); c.quadraticCurveTo(x + w * 0.5, y + h * 0.28, x + w * 0.75, y + h * 0.5); c.lineTo(x + w * 0.75, y + h * 0.9); c.closePath(); c.fillStyle = '#17110c'; c.fill();
  c.strokeStyle = '#8a5a2b'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(x + w * 0.25, y + h * 0.9); c.lineTo(x + w * 0.25, y + h * 0.5); c.quadraticCurveTo(x + w * 0.5, y + h * 0.28, x + w * 0.75, y + h * 0.5); c.lineTo(x + w * 0.75, y + h * 0.9); c.stroke();
  rr(c, x + w * 0.38, y + h * 0.7, w * 0.26, h * 0.2, 0.03); c.fillStyle = '#6b6f78'; c.fill(); for (let i = 0; i < 4; i++) esfera(c, x + w * 0.42 + i * 0.07, y + h * 0.69, 0.05, '#fff2a0', '#ffc928', '#b8780f');
}
export function castillo(c, d) {
  const { x, y, w, h } = d, u = w / 6; sombra(c, x + w / 2, y + h * 0.96, w * 0.6, h * 0.1, 0.34);
  const muro = (px, py, pw, ph) => { rr(c, px, py, pw, ph, 0.02); c.fillStyle = lg(c, px, 0, px + pw, 0, [[0, '#ece0c4'], [0.6, '#cdb98c'], [1, '#9c8a63']]); c.fill();
    c.strokeStyle = 'rgba(80,60,30,.3)'; c.lineWidth = 0.01; for (let yy = py + 0.12; yy < py + ph; yy += 0.12) { c.beginPath(); c.moveTo(px, yy); c.lineTo(px + pw, yy); c.stroke(); }
    const n = Math.max(2, Math.round(pw / 0.2)); for (let i = 0; i < n; i++) { c.fillStyle = '#d6c498'; c.fillRect(px + i * pw / n + 0.02, py - 0.09, pw / n * 0.55, 0.1); } };
  const techo = (px, pw, py, ph, col) => { c.beginPath(); c.moveTo(px - 0.06, py); c.lineTo(px + pw / 2, py - ph); c.lineTo(px + pw + 0.06, py); c.closePath(); c.fillStyle = lg(c, px, 0, px + pw, 0, [[0, col[0]], [0.5, col[0]], [0.5, col[1]], [1, col[1]]]); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.015; c.stroke();
    c.beginPath(); c.moveTo(px + pw / 2, py - ph); c.lineTo(px + pw / 2, py - ph - 0.28); c.strokeStyle = '#4a2c12'; c.lineWidth = 0.025; c.stroke(); };
  muro(x + u * 1.2, y + h * 0.48, w - u * 2.4, h * 0.46);
  muro(x + u * 0.1, y + h * 0.3, u * 1.5, h * 0.64); techo(x + u * 0.1, u * 1.5, y + h * 0.3, h * 0.3, ['#e0604a', '#a8382a']);
  muro(x + w - u * 1.6, y + h * 0.3, u * 1.5, h * 0.64); techo(x + w - u * 1.6, u * 1.5, y + h * 0.3, h * 0.3, ['#e0604a', '#a8382a']);
  muro(x + u * 2.3, y + h * 0.2, u * 1.4, h * 0.74); techo(x + u * 2.3, u * 1.4, y + h * 0.2, h * 0.32, ['#4f8fe0', '#2a5cae']);
  c.beginPath(); c.moveTo(x + u * 2.5, y + h * 0.94); c.lineTo(x + u * 2.5, y + h * 0.78); c.arc(x + u * 3, y + h * 0.78, u * 0.5, Math.PI, 0); c.lineTo(x + u * 3.5, y + h * 0.94); c.closePath(); c.fillStyle = '#5a3515'; c.fill();
  [[0.85, 0.5], [5.15, 0.5], [3, 0.4]].forEach(([a, b]) => { rr(c, x + u * a - 0.035, y + h * b, 0.07, 0.14, 0.035); c.fillStyle = '#ffd88a'; c.fill(); });
}
export function dibujarEdificio(c, tipo, d) { ({ casa, granja, aserradero, cantera, mina, castillo })[tipo](c, d); }
export function mataHierba(c, x, y, s, seed) { const r = rng(seed); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x + (i - 2) * 0.02 * s, y); c.quadraticCurveTo(x + (i - 2) * 0.04 * s, y - 0.1 * s, x + (i - 2) * 0.06 * s + (r() - 0.5) * 0.04, y - 0.16 * s - r() * 0.05 * s); c.strokeStyle = r() > 0.5 ? '#3f8a30' : '#79c84a'; c.lineWidth = 0.014; c.stroke(); } }
export function flor(c, x, y, s, col) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; c.beginPath(); c.arc(x + Math.cos(a) * 0.025 * s, y + Math.sin(a) * 0.025 * s, 0.022 * s, 0, 7); c.fillStyle = col; c.fill(); } c.beginPath(); c.arc(x, y, 0.014 * s, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); }
