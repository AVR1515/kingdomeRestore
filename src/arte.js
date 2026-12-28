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
  verde: ['#a6d65a', '#5fa83a', '#2c6e2c'], oscuro: ['#7cba4c', '#3f8f3a', '#1d5430'],
  oro: ['#d2d764', '#8fb23a', '#4e7228'], otono: ['#e8ae48', '#c0742a', '#703c1a'],
  magia: ['#c79ae0', '#7e4fae', '#43286f'], azul: ['#88b4d8', '#4a739f', '#243e66'], brasa: ['#e08a52', '#a84a22', '#5e2410'], seco: ['#b3a07c', '#7a6446', '#463622'],
};

// utilidades de color para el follaje
const h2r = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezc = (A0, B0, t) => A0.map((v, i) => Math.round(v + (B0[i] - v) * t));
const rgbS = (v, a = 1) => `rgba(${v[0]},${v[1]},${v[2]},${a})`;
// follaje: masa de muchas hojas pequeñas, iluminadas desde arriba-izquierda y oscuras debajo y a la derecha
function follaje(c, cx, cy, R, rx, ry, n, pal, r, tam = 1) {
  const L = h2r(pal[0]), M = h2r(pal[1]), D = h2r(pal[2]), N = mezc(D, [4, 18, 10], 0.55), puffs = [];
  for (let i = 0; i < n; i++) { const a = r() * 6.2832, d = Math.sqrt(r()), px = Math.cos(a) * d * rx, py = Math.sin(a) * d * ry, lum = 0.5 - (px / rx * 0.45 + py / ry * 0.8) * 0.5 + (r() - 0.5) * 0.18 - d * 0.04; puffs.push({ px, py, lum, rad: (0.06 + r() * 0.07) * R * 2.2 * tam * (1.1 - d * 0.35) }); }
  puffs.sort((p, q) => q.py - p.py);
  for (const p of puffs) { const col = p.lum < 0.3 ? mezc(N, D, p.lum / 0.3) : p.lum < 0.55 ? mezc(D, M, (p.lum - 0.3) / 0.25) : mezc(M, L, Math.min(1, (p.lum - 0.55) / 0.35)), x = cx + p.px, y = cy + p.py;
    const g = c.createRadialGradient(x - p.rad * 0.3, y - p.rad * 0.35, p.rad * 0.1, x, y, p.rad); g.addColorStop(0, rgbS(mezc(col, [255, 255, 220], 0.16))); g.addColorStop(0.6, rgbS(col)); g.addColorStop(1, rgbS(mezc(col, N, 0.5)));
    c.beginPath(); c.arc(x, y, p.rad, 0, 7); c.fillStyle = g; c.fill(); }
  // motas de luz entre las hojas
  for (let i = 0; i < n * 0.35; i++) { const a = -2.8 + r() * 2.2, d = r() * 0.85, x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry * 0.9; c.beginPath(); c.ellipse(x, y, 0.035 * R * 2.2, 0.02 * R * 2.2, a, 0, 7); c.fillStyle = rgbS(mezc(L, [255, 255, 200], 0.4), 0.3); c.fill(); }
}
export function arbol(c, x, y, s, pal, seed) {
  const r = rng(seed);
  // sombra proyectada suave
  { c.save(); c.translate(x + 0.2 * s, y + 0.04 * s); c.scale(1, 0.3); const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.5 * s); g.addColorStop(0, 'rgba(8,24,8,.36)'); g.addColorStop(0.7, 'rgba(8,24,8,.2)'); g.addColorStop(1, 'rgba(8,24,8,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.5 * s, 0, 7); c.fill(); c.restore(); }
  // tronco con base ensanchada, corteza y dos ramas que entran en la copa
  const cy = y - 0.74 * s;
  c.beginPath(); c.moveTo(x - 0.1 * s, y + 0.01 * s); c.quadraticCurveTo(x - 0.05 * s, y - 0.2 * s, x - 0.04 * s, y - 0.55 * s); c.lineTo(x + 0.04 * s, y - 0.55 * s); c.quadraticCurveTo(x + 0.05 * s, y - 0.2 * s, x + 0.1 * s, y + 0.01 * s); c.closePath();
  c.fillStyle = lg(c, x - 0.1 * s, 0, x + 0.1 * s, 0, [[0, '#a8743a'], [0.5, '#7a4e24'], [1, '#33200c']]); c.fill();
  c.strokeStyle = 'rgba(30,16,6,.35)'; c.lineWidth = 0.012 * s; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - 0.03 * s + i * 0.03 * s, y - 0.04 * s); c.lineTo(x - 0.025 * s + i * 0.025 * s, y - 0.5 * s); c.stroke(); }
  c.strokeStyle = '#6a4220'; c.lineWidth = 0.035 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 0.5 * s); c.lineTo(x - 0.17 * s, y - 0.72 * s); c.moveTo(x, y - 0.5 * s); c.lineTo(x + 0.16 * s, y - 0.7 * s); c.stroke(); c.lineCap = 'butt';
  // copa: capa trasera más oscura y capa delantera más clara
  const R = 0.52 * s, oscuro = [pal[2], pal[2], mezc(h2r(pal[2]), [4, 20, 10], 0.3).reduce((q, v) => q + v.toString(16).padStart(2, '0'), '#')];
  follaje(c, x, cy + 0.1 * s, R, R * 0.98, R * 0.78, 60, [pal[1], pal[2], oscuro[2]], r);
  follaje(c, x, cy, R, R * 0.95, R * 0.8, 80, pal, r);
  if (seed % 5 === 0 && (pal === PALETAS.verde || pal === PALETAS.oscuro)) for (let i = 0; i < 9; i++) { const a2 = r() * 6.28, d2 = 0.1 + r() * 0.3, fx = x + Math.cos(a2) * d2 * s, fy = cy + Math.sin(a2) * d2 * 0.7 * s; c.beginPath(); c.arc(fx, fy, 0.03 * s, 0, 7); c.fillStyle = '#e23a2a'; c.fill(); c.beginPath(); c.arc(fx - 0.008 * s, fy - 0.01 * s, 0.01 * s, 0, 7); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); }
}
export function pino(c, x, y, s, seed) {
  const r = rng(seed || 1);
  sombra(c, x + 0.16 * s, y + 0.05 * s, 0.5 * s, 0.15 * s, 0.36);
  // tronco cilíndrico con raíces
  c.beginPath(); c.moveTo(x - 0.075 * s, y + 0.01 * s); c.quadraticCurveTo(x - 0.04 * s, y - 0.06 * s, x - 0.04 * s, y - 0.3 * s); c.lineTo(x + 0.04 * s, y - 0.3 * s); c.quadraticCurveTo(x + 0.04 * s, y - 0.06 * s, x + 0.075 * s, y + 0.01 * s); c.closePath();
  c.fillStyle = lg(c, x - 0.08 * s, 0, x + 0.08 * s, 0, [[0, '#8a5a2a'], [0.55, '#5a3818'], [1, '#2c180a']]); c.fill();
  const N = 4;
  for (let i = 0; i < N; i++) {
    const yy = y - 0.16 * s - i * 0.22 * s, w = (0.42 - i * 0.08) * s, h = 0.42 * s, pts = [];
    // borde inferior festoneado (ramas colgantes)
    const m = 7; for (let k = 0; k <= m; k++) { const t = k / m, px = x - w + 2 * w * t; pts.push([px, yy + 0.02 * s + Math.sin(t * Math.PI) * 0.05 * s + (k % 2 ? 0.035 * s : 0) * (0.6 + r() * 0.5)]); }
    // sombra que el piso proyecta sobre el de abajo
    if (i > 0) { c.beginPath(); c.ellipse(x + 0.02 * s, yy + 0.07 * s, w * 0.95, 0.075 * s, 0, 0, 7); c.fillStyle = 'rgba(5,30,15,.34)'; c.fill(); }
    c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - h); c.lineTo(x + w, yy); for (let k = pts.length - 1; k >= 0; k--) c.lineTo(pts[k][0], pts[k][1]); c.closePath();
    c.fillStyle = lg(c, x - w, 0, x + w, 0, [[0, '#6cc76a'], [0.38, '#37995a'], [0.62, '#237a45'], [1, '#0e4527']]); c.fill();
    c.save(); c.clip();
    // mitad derecha en sombra + luz suave en la izquierda
    c.beginPath(); c.moveTo(x, yy - h); c.lineTo(x + w, yy); c.lineTo(x + w, yy + 0.12 * s); c.lineTo(x + 0.02 * s, yy + 0.12 * s); c.closePath(); c.fillStyle = 'rgba(6,36,22,.32)'; c.fill();
    c.beginPath(); c.moveTo(x - w * 0.95, yy); c.lineTo(x - 0.01 * s, yy - h * 0.97); c.lineTo(x - w * 0.18, yy); c.closePath(); c.fillStyle = 'rgba(205,255,175,.2)'; c.fill();
    // ramas: trazos curvos hacia abajo
    c.strokeStyle = 'rgba(8,50,28,.5)'; c.lineWidth = 0.014 * s;
    for (let k = 0; k < 7; k++) { const t = (k + 0.5) / 7, px = x - w * (1 - t) * 0.9 + (t - 0.5) * w * 0.3; c.beginPath(); c.moveTo(x + (t - 0.5) * w * 0.12, yy - h * (0.78 - t * 0.25)); c.quadraticCurveTo(px, yy - h * 0.25, x - w + 2 * w * t, yy + 0.03 * s); c.stroke(); }
    c.restore();
    c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - h); c.lineTo(x + w, yy); for (let k = pts.length - 1; k >= 0; k--) c.lineTo(pts[k][0], pts[k][1]); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(6,34,20,.55)'; c.lineWidth = 0.016 * s; c.stroke();
  }
}
export function arbusto(c, x, y, s, seed) {
  const r = rng(seed); sombra(c, x + 0.07 * s, y + 0.03 * s, 0.34 * s, 0.1 * s, 0.26);
  follaje(c, x, y - 0.13 * s, 0.22 * s, 0.24 * s, 0.14 * s, 22, ['#a4de6a', '#4a9a36', '#1c5a26'], r, 0.9);
  if (r() > 0.55) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * 0.36 * s, y - 0.12 * s - r() * 0.1 * s, 0.022 * s, 0, 7); c.fillStyle = ['#ff6b8b', '#fff', '#ffd23f'][i % 3]; c.fill(); }
}
export function roca(c, x, y, s, seed, musgo = true) {
  const r = rng(seed), n = 9, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 - 1.2, rr2 = s * (0.8 + r() * 0.28); pts.push([x + Math.cos(a) * rr2, y - s * 0.28 + Math.sin(a) * rr2 * 0.68]); }
  // pared lateral: la roca tiene grosor (copia oscura desplazada hacia abajo)
  { const gr = s * 0.2; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + gr) : c.moveTo(p[0], p[1] + gr))); c.closePath(); c.fillStyle = lg(c, x - s, 0, x + s, 0, [[0, '#6e695c'], [1, '#2e2a24']]); c.fill();
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + gr) : c.moveTo(p[0], p[1] + gr))); c.closePath(); c.strokeStyle = 'rgba(28,22,16,.4)'; c.lineWidth = Math.max(0.012, Math.min(0.022, s * 0.1)); c.lineJoin = 'round'; c.stroke(); }
  sombra(c, x + s * 0.16, y + s * 0.18, s * 1.0, s * 0.26, 0.34);
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
  c.fillStyle = lg(c, x - s, y - s, x + s, y + s * 0.4, [[0, '#cfcabb'], [0.5, '#9d9889'], [1, '#5f5a50']]); c.fill();
  c.save(); c.clip();
  for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2 - x, luz = -mx / s + (((p[1] + q[1]) / 2) - (y - s * 0.28)) / s * -0.8; c.beginPath(); c.moveTo(x - s * 0.08, y - s * 0.4); c.lineTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.closePath(); c.fillStyle = luz > 0.15 ? `rgba(255,255,255,${Math.min(0.26, luz * 0.3)})` : `rgba(10,8,4,${Math.min(0.34, 0.1 + -luz * 0.3)})`; c.fill(); }
  { const g = c.createLinearGradient(0, y - s * 0.2, 0, y + s * 0.3); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,25,5,.38)'); c.fillStyle = g; c.fillRect(x - s * 1.2, y - s * 0.2, s * 2.4, s * 0.6); }
  if (musgo) for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x - s * 0.4 + r() * s * 0.8, y - s * 0.62 + r() * s * 0.2, s * (0.1 + r() * 0.12), s * 0.07, 0, 0, 7); c.fillStyle = 'rgba(90,170,60,.8)'; c.fill(); }
  c.restore();
  c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(28,22,16,.4)'; c.lineWidth = Math.max(0.012, Math.min(0.022, s * 0.1)); c.stroke();
  // brillo, grietas y mechones de hierba
  c.beginPath(); c.ellipse(x - s * 0.28, y - s * 0.72, s * 0.3, s * 0.12, -0.5, 0, 7); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
  c.strokeStyle = 'rgba(40,30,20,.5)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(x + s * 0.1, y - s * 0.7); c.lineTo(x + s * 0.02, y - s * 0.45); c.lineTo(x + s * 0.14, y - s * 0.3); c.stroke();
  c.strokeStyle = '#4f9a38'; c.lineWidth = 0.014; for (let i = 0; i < 5; i++) { const gx = x - s * 0.8 + i * s * 0.4 + (r() - 0.5) * s * 0.2, gy = y + s * 0.08; c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + (r() - 0.5) * s * 0.2, gy - s * 0.25, gx + (r() - 0.5) * s * 0.3, gy - s * 0.32); c.stroke(); }
}
export function tronco(c, x, y, len, rad, ang, seed = 1) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); rr(c, -len / 2, -rad, len, rad * 2, rad * 0.5); c.fillStyle = lg(c, 0, -rad, 0, rad, [[0, '#c48a4a'], [0.5, '#8a5a2b'], [1, '#52301a']]); c.fill(); c.strokeStyle = 'rgba(30,18,8,.85)'; c.lineWidth = 0.022; c.stroke();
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
  const r = rng(3), blob = (rx, ry, k, ph) => { c.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, q = 1 + Math.sin(a * 3 + ph) * 0.12 + Math.sin(a * 7 + ph * 2) * 0.08 + (i % 2 ? -0.06 : 0.04) * k; const x = Math.cos(a) * rx * q, y = Math.sin(a) * ry * q; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
  // franja de tierra que corta el camino, con bordes de adoquines rotos
  blob(0.5, 0.4, 1, 0.5); c.fillStyle = 'rgba(30,22,12,.35)'; c.save(); c.translate(0.03, 0.07); c.fill(); c.restore();
  blob(0.5, 0.4, 1, 0.5); c.fillStyle = lg(c, 0, -0.4, 0, 0.4, [[0, '#8a6a40'], [0.5, '#6e5230'], [1, '#4f3a22']]); c.fill(); c.strokeStyle = 'rgba(35,22,10,.55)'; c.lineWidth = 0.02; c.stroke();
  blob(0.34, 0.26, 0.6, 2); c.fillStyle = '#5a4128'; c.fill();
  for (let i = 0; i < 26; i++) { c.fillStyle = ['#7d6240', '#9c7c52', '#634a2c'][i % 3]; c.beginPath(); c.arc((r() - 0.5) * 0.7, (r() - 0.5) * 0.5, 0.012 + r() * 0.018, 0, 7); c.fill(); }
  for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = 0.33 + r() * 0.13; roca(c, Math.cos(a) * d, Math.sin(a) * d * 0.8, 0.045 + r() * 0.05, i + 40, false); }
  c.save(); c.translate(-0.05, 0.02); c.rotate(-0.4); roca(c, 0, 0, 0.07, 77, false); c.restore();
  c.strokeStyle = 'rgba(25,15,6,.75)'; c.lineWidth = 0.016; for (let i = 0; i < 5; i++) { const x = -0.3 + i * 0.15 + (r() - 0.5) * 0.05; c.beginPath(); c.moveTo(x, -0.2 + r() * 0.1); c.lineTo(x + (r() - 0.5) * 0.12, 0); c.lineTo(x + (r() - 0.5) * 0.1, 0.2 - r() * 0.1); c.stroke(); }
  for (let i = 0; i < 9; i++) { const a = r() * 6.28; mataHierba(c, Math.cos(a) * 0.46, Math.sin(a) * 0.36, 0.7, i); }
}
export function dibujarPlanchas(c, rotas) {
  const r = rng(2);
  for (let i = 0; i < 6; i++) {
    const x = -0.42 + i * 0.165; if (rotas && (i === 1 || i === 2 || i === 4)) continue;
    const dy = rotas ? (r() - 0.5) * 0.05 : 0, ro = rotas ? (r() - 0.5) * 0.25 : 0;
    c.save(); c.translate(x + 0.07, dy); c.rotate(ro);
    rr(c, -0.07, -0.5, 0.14, 1.0, 0.015); c.fillStyle = lg(c, -0.07, 0, 0.07, 0, [[0, '#b98448'], [0.5, '#a1703a'], [1, '#6e4724']]); c.fill();
    c.strokeStyle = 'rgba(40,20,8,.45)'; c.lineWidth = 0.012; c.stroke();
    c.strokeStyle = 'rgba(60,35,12,.3)'; c.lineWidth = 0.008; for (let g = 0; g < 3; g++) { c.beginPath(); c.moveTo(-0.04 + g * 0.04, -0.45); c.lineTo(-0.03 + g * 0.04, 0.45); c.stroke(); }
    c.fillStyle = 'rgba(30,20,10,.7)'; c.beginPath(); c.arc(0, -0.4, 0.012, 0, 7); c.arc(0, 0.4, 0.012, 0, 7); c.fill();
    c.restore();
  }
}
export function dibujarPuente(c, rotas) {
  c.beginPath(); c.ellipse(0.02, 0.1, 0.55, 0.58, 0, 0, 7); c.fillStyle = 'rgba(8,30,60,.28)'; c.fill();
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
export function obreroViejo(c, x, y, dir, fase, trabajando, t, camisa = '#3b6fd4') {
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
export function casaVieja(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.55, y + h * 0.95, w * 0.62, h * 0.12, 0.34);
  paredes(c, x, y, w, h);
  rr(c, x + w * 0.4, y + h * 0.66, w * 0.2, h * 0.28, 0.05); c.fillStyle = '#5a3515'; c.fill();
  rr(c, x + w * 0.1, y + h * 0.66, w * 0.18, h * 0.14, 0.03); c.fillStyle = '#ffd88a'; c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 0.02; c.stroke();
  rr(c, x + w * 0.72, y + h * 0.66, w * 0.18, h * 0.14, 0.03); c.fillStyle = '#ffd88a'; c.fill(); c.stroke();
  if (d.teja === 'roja') tejas(c, x, y, w, h, ['#d9694a', '#a43a24']); else paja(c, x, y, w, h);
  rr(c, x + w * 0.72, y - h * 0.08, w * 0.1, h * 0.26, 0.02); c.fillStyle = '#8c8a85'; c.fill();
}
export function aserraderoViejo(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.5, y + h * 0.96, w * 0.62, h * 0.1, 0.3);
  paredes(c, x, y, w, h); rr(c, x + w * 0.1, y + h * 0.62, w * 0.35, h * 0.3, 0.04); c.fillStyle = '#2d1c0e'; c.fill();
  tejas(c, x, y, w, h, ['#9a6a3c', '#6b4425']);
  c.beginPath(); c.arc(x + w * 0.74, y + h * 0.78, 0.2, 0, 7); c.fillStyle = lg(c, 0, y + h * 0.6, 0, y + h * 0.95, [[0, '#d7dde3'], [1, '#8a939c']]); c.fill();
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; c.beginPath(); c.moveTo(x + w * 0.74 + Math.cos(a) * 0.2, y + h * 0.78 + Math.sin(a) * 0.2); c.lineTo(x + w * 0.74 + Math.cos(a + 0.2) * 0.26, y + h * 0.78 + Math.sin(a + 0.2) * 0.26); c.lineTo(x + w * 0.74 + Math.cos(a + 0.4) * 0.2, y + h * 0.78 + Math.sin(a + 0.4) * 0.2); c.fillStyle = '#9aa3ab'; c.fill(); }
  for (let i = 0; i < 4; i++) tronco(c, x - 0.05 + i * 0.0, y + h * 0.98 - i * 0.07, 0.5, 0.06, 0.02);
}
export function canteraVieja(c, d) {
  const { x, y, w, h } = d; sombra(c, x + w * 0.5, y + h * 0.92, w * 0.62, h * 0.12, 0.3);
  c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.58, w * 0.52, h * 0.38, 0, 0, 7); c.fillStyle = lg(c, 0, y, 0, y + h, [[0, '#8f8a7c'], [1, '#55514a']]); c.fill();
  c.beginPath(); c.ellipse(x + w * 0.5, y + h * 0.62, w * 0.34, h * 0.22, 0, 0, 7); c.fillStyle = '#35332e'; c.fill();
  [[0.2, 0.3, 0.2, 1], [0.7, 0.28, 0.17, 2], [0.5, 0.85, 0.18, 3], [0.85, 0.7, 0.14, 4], [0.12, 0.72, 0.13, 5]].forEach(([a, b, s, k]) => roca(c, x + w * a, y + h * b + 0.1, s, k, false));
  c.beginPath(); c.moveTo(x + w * 0.62, y + h * 0.1); c.lineTo(x + w * 0.78, y + h * 0.4); c.strokeStyle = '#7a4a21'; c.lineWidth = 0.05; c.stroke();
}
export function castilloViejo(c, d) {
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

export function mataHierba(c, x, y, s, seed) { const r = rng(seed); // mata suave: manchas difusas, sin trazos
  for (let i = 0; i < 3; i++) { const px = x + (r() - 0.5) * 0.1 * s, py = y - r() * 0.07 * s, rad = (0.045 + r() * 0.035) * s, claro = i === 1, g = c.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, claro ? 'rgba(150,205,90,.5)' : 'rgba(50,105,40,.42)'); g.addColorStop(1, 'rgba(60,110,40,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(px, py, rad, rad * 0.8, 0, 0, 7); c.fill(); } }
export function flor(c, x, y, s, col) { for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; c.beginPath(); c.arc(x + Math.cos(a) * 0.025 * s, y + Math.sin(a) * 0.025 * s, 0.022 * s, 0, 7); c.fillStyle = col; c.fill(); } c.beginPath(); c.arc(x, y, 0.014 * s, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); }

// =====================  ARTE v2 (más detalle, luz y volumen)  =====================
export const efectos = { humos: [], banderas: [], molinos: [] };
export const suave = (c, x, y, rx, ry, a = 0.4) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(8,24,6,${a})`); g.addColorStop(1, 'rgba(8,24,6,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore(); };
function piedras(c, x, y, w, h, seed, base = ['#d9ccb0', '#c9ba98', '#b8a784']) {
  const r = rng(seed); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = base[1]; c.fillRect(x, y, w, h);
  const bh = Math.max(0.09, h / 5); let fila = 0;
  for (let yy = y; yy < y + h; yy += bh, fila++) for (let xx = x - (fila % 2) * bh * 0.9; xx < x + w; xx += bh * 1.9) {
    const ww = bh * (1.5 + r() * 0.4); rr(c, xx + 0.01, yy + 0.01, ww - 0.02, bh - 0.02, 0.018); c.fillStyle = base[Math.floor(r() * 3)]; c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(xx + 0.02, yy + 0.015, ww - 0.04, 0.012); c.fillStyle = 'rgba(40,25,10,.18)'; c.fillRect(xx + 0.02, yy + bh - 0.03, ww - 0.04, 0.014);
  }
  c.restore();
}
function tejado(c, x0, y0, x1, y1, xb0, xb1, tipo, seed) {
  const r = rng(seed), poli = () => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(xb1, y1); c.lineTo(xb0, y1); c.closePath(); };
  const paleta = tipo === 'pizarra' ? ['#9db0c4', '#6c809a', '#3f4f66'] : tipo === 'terracota' ? ['#f0a05e', '#cc6c2e', '#8a3d16'] : tipo === 'paja' ? ['#f2d56e', '#d6aa3c', '#9a7020'] : tipo === 'roja' ? ['#dc7a5c', '#b44c32', '#782c1c'] : ['#b98750', '#8c5f33', '#5c3a1b'];
  poli(); c.fillStyle = lg(c, xb0, 0, xb1, 0, [[0, paleta[0]], [0.55, paleta[1]], [1, paleta[2]]]); c.fill();
  c.save(); poli(); c.clip();
  const filas = 7, alto = (y1 - y0) / filas;
  for (let f = 0; f < filas; f++) {
    const yy = y0 + f * alto; c.beginPath(); c.moveTo(x0 - 1, yy + alto); c.lineTo(x1 + 1, yy + alto); c.strokeStyle = 'rgba(40,15,5,.35)'; c.lineWidth = 0.014; c.stroke();
    if (tipo === 'paja') { for (let k = 0; k < 34; k++) { const px = lerpv(xb0, xb1, r()) , py = yy + r() * alto; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 0.012, py + alto * 1.1); c.strokeStyle = r() > 0.5 ? 'rgba(110,70,10,.4)' : 'rgba(255,245,170,.5)'; c.lineWidth = 0.011; c.stroke(); } }
    else { const n = Math.ceil((xb1 - xb0) / 0.14); for (let k = 0; k < n; k++) { const px = xb0 + k * 0.14 + (f % 2 ? 0.07 : 0); c.beginPath(); c.arc(px, yy + alto * 0.55, 0.07, 0, Math.PI); c.strokeStyle = 'rgba(40,15,5,.3)'; c.lineWidth = 0.012; c.stroke(); if (r() > 0.7) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fill(); } } }
  }
  c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * 0.25, y0); c.lineTo(xb0 + (xb1 - xb0) * 0.12, y1); c.lineTo(xb0, y1); c.closePath(); c.fill();
  c.restore();
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.strokeStyle = 'rgba(255,240,200,.6)'; c.lineWidth = 0.035; c.stroke();
  c.beginPath(); c.moveTo(xb0, y1); c.lineTo(xb1, y1); c.strokeStyle = 'rgba(30,12,4,.55)'; c.lineWidth = 0.04; c.stroke();
  poli(); c.strokeStyle = 'rgba(40,18,6,.55)'; c.lineWidth = 0.016; c.stroke();
}
const lerpv = (a, b, t) => a + (b - a) * t;
function ventanaPostigos(c, x, y, s = 1) {
  rr(c, x - 0.09 * s, y - 0.1 * s, 0.18 * s, 0.2 * s, 0.015); c.fillStyle = lg(c, 0, y - 0.1, 0, y + 0.1, [[0, '#fff0b8'], [1, '#ffb84d']]); c.fill(); c.strokeStyle = '#4a2c12'; c.lineWidth = 0.02; c.stroke();
  c.beginPath(); c.moveTo(x, y - 0.1 * s); c.lineTo(x, y + 0.1 * s); c.moveTo(x - 0.09 * s, y); c.lineTo(x + 0.09 * s, y); c.lineWidth = 0.012; c.stroke();
  [[-1, 0], [1, 0]].forEach(([d]) => { rr(c, x + d * 0.14 * s - 0.035 * s, y - 0.1 * s, 0.07 * s, 0.2 * s, 0.01); c.fillStyle = '#3f8f6a'; c.fill(); c.strokeStyle = '#1f4a38'; c.lineWidth = 0.012; c.stroke(); });
  rr(c, x - 0.1 * s, y + 0.1 * s, 0.2 * s, 0.045 * s, 0.01); c.fillStyle = '#7a4a21'; c.fill();
  for (let i = 0; i < 4; i++) esfera(c, x - 0.07 * s + i * 0.047 * s, y + 0.09 * s, 0.026 * s, ['#ff9ab0', '#ffffff', '#ffd23f', '#ff7a8a'][i], ['#ff5a7a', '#e8e8e8', '#e8a800', '#e0405a'][i], '#2a6a2a');
}
// Casa en proyección oblicua: fachada, pared lateral con hastial y tejado a dos aguas con la cresta paralela a la fachada.
const poly = (c, pts, fill, stroke, lw = 0.015) => { c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); } };
const lerp2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export function casa(c, d) {
  const { x, y, w, h } = d, u = w / 2, r = rng(Math.floor(x * 17 + y * 5)), vr = d.var !== undefined ? d.var : Math.abs(Math.floor(x * 7 + y * 13)) % 3;
  const j1 = 0.9 + r() * 0.2, j2 = 0.9 + r() * 0.2, j3 = 0.9 + r() * 0.25, fx = x + 0.06 * u, fy = y + h * 0.98, Wd = 1.58 * u * j1, Hw = 0.86 * u * j2, Rr = 0.78 * u * j3, v = [0.46 * u, -0.26 * u], ov = 0.12 * u;
  c.save(); c.translate(fx + Wd * 0.5, fy); c.rotate((r() - 0.5) * 0.05); c.translate(-(fx + Wd * 0.5), -fy);
  const tipo = vr === 1 ? 'pizarra' : vr === 2 ? 'terracota' : d.teja === 'roja' ? 'roja' : 'paja';
  const pal = { pizarra: ['#a9bbd0', '#6f849f', '#3f506a'], terracota: ['#f0a05e', '#cf6d30', '#8a3d16'], roja: ['#e0634a', '#b8402a', '#702418'], paja: ['#f0d27a', '#caa043', '#8a6420'] }[tipo];
  const muro = vr === 1 ? ['#cbc6b8', '#9a9588', '#6c685d'] : vr === 2 ? ['#fffaf0', '#e9dfc8', '#b9ad92'] : ['#f3e8c8', '#ddcca2', '#a89570'];
  const A = [fx, fy], B = [fx + Wd, fy], C = [fx + Wd, fy - Hw], D = [fx, fy - Hw], Bp = [B[0] + v[0], B[1] + v[1]], Cp = [C[0] + v[0], C[1] + v[1]];
  const G = [C[0] + v[0] * 0.5, C[1] + v[1] * 0.5 - Rr], Gl = [D[0] + v[0] * 0.5, D[1] + v[1] * 0.5 - Rr];
  suave(c, fx + Wd * 0.7, fy + 0.02, Wd * 0.95, 0.2 * u, 0.5);
  // pared lateral y hastial
  poly(c, [B, Bp, Cp, C], lg(c, B[0], 0, Bp[0], 0, [[0, muro[1]], [1, muro[2]]]), 'rgba(40,25,10,.55)');
  poly(c, [C, G, Cp], lg(c, C[0], 0, Cp[0], 0, [[0, muro[1]], [1, muro[2]]]), 'rgba(40,25,10,.55)');
  if (vr !== 1) { c.strokeStyle = '#4b2e14'; c.lineWidth = 0.035 * u; c.beginPath(); c.moveTo(...lerp2(B, Bp, 0.5)); c.lineTo(...lerp2(C, Cp, 0.5)); c.moveTo(...C); c.lineTo(...Cp); c.moveTo(...lerp2(C, Cp, 0.5)); c.lineTo(...G); c.stroke(); }
  // ventana lateral (paralelogramo) y óculo del hastial
  { const w0 = lerp2(B, Bp, 0.3), w1 = lerp2(B, Bp, 0.7), a = 0.28 * Hw, b = 0.74 * Hw; poly(c, [[w0[0], w0[1] - a], [w1[0], w1[1] - a], [w1[0], w1[1] - b], [w0[0], w0[1] - b]], lg(c, 0, w0[1] - b, 0, w0[1] - a, [[0, '#e8c070'], [1, '#a8742a']]), '#3a2410', 0.02 * u); c.beginPath(); c.moveTo((w0[0] + w1[0]) / 2, w0[1] - a); c.lineTo((w0[0] + w1[0]) / 2, (w0[1] + w1[1]) / 2 - b + (w1[1] - w0[1]) / 2 * 0 + 0.0); c.strokeStyle = '#3a2410'; c.lineWidth = 0.012; c.stroke();
    const gc = [(C[0] + Cp[0]) / 2, (C[1] + Cp[1]) / 2 - Rr * 0.38]; c.beginPath(); c.ellipse(gc[0], gc[1], 0.06 * u, 0.07 * u, 0, 0, 7); c.fillStyle = '#e8c070'; c.fill(); c.strokeStyle = '#3a2410'; c.lineWidth = 0.014; c.stroke(); }
  // fachada
  poly(c, [A, B, C, D], lg(c, A[0], 0, B[0], 0, [[0, muro[0]], [0.65, muro[1]], [1, muro[2]]]), null);
  const wx = (f) => fx + Wd * f, py = fy - Hw;
  if (vr === 1) piedras(c, fx, py, Wd, Hw, Math.floor(x + y), ['#d6d1c4', '#b5b0a2', '#8d897d']);
  else { piedras(c, fx, fy - Hw * 0.26, Wd, Hw * 0.26, Math.floor(x + y), vr === 2 ? ['#cfc7b4', '#b5ab94', '#968c76'] : undefined);
    if (vr === 0) { c.strokeStyle = '#4b2e14'; c.lineWidth = 0.04 * u; c.beginPath(); [0.02, 0.34, 0.66, 0.98].forEach((f) => { c.moveTo(wx(f), py); c.lineTo(wx(f), fy - Hw * 0.26); }); c.moveTo(fx, py + 0.02); c.lineTo(B[0], py + 0.02); c.moveTo(fx, fy - Hw * 0.5); c.lineTo(B[0], fy - Hw * 0.5); c.moveTo(wx(0.34), fy - Hw * 0.5); c.lineTo(wx(0.02), py); c.moveTo(wx(0.66), fy - Hw * 0.5); c.lineTo(wx(0.98), py); c.stroke(); } }
  poly(c, [A, B, C, D], null, 'rgba(40,25,10,.55)', 0.02 * u);
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(fx, py, Wd, 0.07 * u); // sombra del alero sobre la pared
  ventanaPostigos(c, wx(0.17), fy - Hw * 0.58, 0.8 * u); ventanaPostigos(c, wx(0.83), fy - Hw * 0.58, 0.8 * u);
  c.beginPath(); c.moveTo(wx(0.4), fy - 0.01); c.lineTo(wx(0.4), fy - Hw * 0.5); c.arc(wx(0.5), fy - Hw * 0.5, Wd * 0.1, Math.PI, 0); c.lineTo(wx(0.6), fy - 0.01); c.closePath(); c.fillStyle = lg(c, wx(0.4), 0, wx(0.6), 0, [[0, '#8a5a2b'], [1, '#5a3515']]); c.fill(); c.strokeStyle = '#2f1a08'; c.lineWidth = 0.02 * u; c.stroke();
  c.fillStyle = '#e8c15a'; c.beginPath(); c.arc(wx(0.57), fy - Hw * 0.28, 0.012 * u, 0, 7); c.fill(); rr(c, wx(0.38), fy - 0.03, Wd * 0.24, 0.04, 0.01); c.fillStyle = '#9a9a92'; c.fill();
  if (vr === 2) [0.17, 0.83].forEach((f) => { rr(c, wx(f) - 0.1 * u, fy - Hw * 0.58 + 0.1 * u, 0.2 * u, 0.05 * u, 0.01); c.fillStyle = '#8a5a2b'; c.fill(); for (let k = 0; k < 6; k++) esfera(c, wx(f) - 0.08 * u + k * 0.032 * u, fy - Hw * 0.58 + 0.09 * u, 0.024 * u, ['#ff6b8b', '#ffd23f', '#ffffff'][k % 3], ['#e03a5c', '#e0a800', '#d8d8d8'][k % 3], '#7a2030'); });
  if (vr === 1) for (let k = 0; k < 10; k++) esfera(c, fx + Wd * (0.02 + r() * 0.2), fy - Hw * (0.1 + r() * 0.8), (0.04 + r() * 0.03) * u, '#8fc05a', '#4a8a30', '#244a18');
  // tejado: plano frontal (de alero a cresta) con filas de tejas, y borde del hastial
  const P = [[D[0] - ov, D[1] + 0.08 * u], [C[0] + ov, C[1] + 0.08 * u], [G[0] + ov, G[1]], [Gl[0] - ov, Gl[1]]];
  poly(c, P, lg(c, 0, G[1], 0, C[1], [[0, pal[0]], [0.55, pal[1]], [1, pal[2]]]), 'rgba(30,18,8,.7)', 0.025 * u);
  const filas = 9; for (let k = 1; k < filas; k++) { const t = k / filas, a = lerp2(P[3], P[0], t), b = lerp2(P[2], P[1], t); c.strokeStyle = 'rgba(30,18,8,.3)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
    const nt = Math.floor(Wd / (0.15 * u)); for (let q = 0; q < nt; q++) { const f = (q + (k % 2 ? 0.5 : 0)) / nt, p0 = lerp2(a, b, f), p1 = lerp2(lerp2(P[3], P[0], t + 1 / filas), lerp2(P[2], P[1], t + 1 / filas), f); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.strokeStyle = 'rgba(30,18,8,.16)'; c.stroke(); } }
  c.beginPath(); c.moveTo(P[3][0], P[3][1] + 0.01); c.lineTo(P[2][0], P[2][1] + 0.01); c.strokeStyle = pal[0]; c.lineWidth = 0.05 * u; c.lineCap = 'round'; c.stroke();
  c.beginPath(); c.moveTo(P[1][0], P[1][1]); c.lineTo(P[2][0], P[2][1]); c.strokeStyle = pal[2]; c.lineWidth = 0.05 * u; c.stroke();
  // chimenea sobre el plano del tejado
  { const t = 0.68, cb = lerp2(lerp2(P[2], P[1], t), lerp2(P[3], P[0], 0.0), 0), cx = fx + Wd * 0.58 + v[0] * 0.25, ry = G[1] + (C[1] + 0.08 * u - G[1]) * 0.4, cw = 0.17 * u, ch = 0.42 * u;
    poly(c, [[cx + cw, ry + 0.03], [cx + cw + 0.07 * u, ry - 0.02 * u], [cx + cw + 0.07 * u, ry - ch - 0.02 * u], [cx + cw, ry - ch]], '#6f6d66', 'rgba(30,25,20,.6)', 0.012);
    rr(c, cx, ry - ch, cw, ch + 0.03, 0.008); c.fillStyle = lg(c, cx, 0, cx + cw, 0, [[0, '#b2b0a8'], [1, '#85837b']]); c.fill(); piedras(c, cx, ry - ch, cw, ch, 4, ['#bcbab2', '#9a9890', '#7d7b74']); c.strokeStyle = 'rgba(30,25,20,.6)'; c.lineWidth = 0.014; c.stroke(); rr(c, cx - 0.02 * u, ry - ch - 0.04 * u, cw + 0.04 * u, 0.05 * u, 0.008); c.fillStyle = '#9d9b94'; c.fill(); c.stroke();
    efectos.humos.push([cx + cw / 2, ry - ch - 0.05 * u]); }
  // musgo en el tejado y leñera adosada
  for (let k = 0; k < 5; k++) { const t = r(), q = lerp2(lerp2(P[3], P[2], 0.1 + r() * 0.8), lerp2(P[0], P[1], 0.1 + r() * 0.8), 0.2 + t * 0.6); c.beginPath(); c.ellipse(q[0], q[1], (0.06 + r() * 0.07) * u, (0.03 + r() * 0.03) * u, 0, 0, 7); c.fillStyle = vr === 1 ? 'rgba(90,130,60,.55)' : 'rgba(80,120,50,.45)'; c.fill(); }
  if (vr !== 2) { const lx = fx - 0.22 * u; poly(c, [[lx, fy], [fx + 0.02, fy], [fx + 0.02, fy - 0.42 * u], [lx - 0.02, fy - 0.3 * u]], '#8a5a2b', 'rgba(30,18,6,.6)', 0.014); for (let k = 0; k < 4; k++) esfera(c, lx + 0.05 * u + (k % 2) * 0.08 * u, fy - 0.07 * u - Math.floor(k / 2) * 0.1 * u, 0.045 * u, '#d9b676', '#b58a45', '#5a3a1c'); }
  // barril / calabazas en el suelo
  if (vr !== 2) { rr(c, wx(0.86), fy - 0.17 * u, 0.12 * u, 0.15 * u, 0.02); c.fillStyle = lg(c, 0, fy - 0.17, 0, fy, [[0, '#a0733b'], [1, '#583519']]); c.fill(); c.strokeStyle = '#2a1708'; c.lineWidth = 0.012; c.stroke(); esfera(c, wx(0.1), fy + 0.0, 0.055 * u, '#ffb347', '#e07a10', '#8a3a08'); }
  c.restore();
}
// La granja es una casa de tamaño normal; el huerto, las pacas y el espantapájaros se dibujan aparte (ver huerto3d, pacas y espantapajaros)
export function granja(c, d) { casa(c, { x: d.x, y: d.y, w: d.w, h: d.h, teja: 'roja', var: 0 }); }

// Caja con volumen en proyección oblicua: frente, lado derecho (sombra) y tapa (luz). (x, yb) = esquina inferior izquierda del frente.
function caja(c, x, yb, w, h, p, col, lw = 0.012) {
  const px = p * 0.5, py = -p * 0.28, trazo = 'rgba(30,20,10,.38)';
  poly(c, [[x + w, yb], [x + w + px, yb + py], [x + w + px, yb - h + py], [x + w, yb - h]], lg(c, x + w, 0, x + w + px, 0, [[0, col.s[0]], [1, col.s[1]]]), trazo, lw);
  poly(c, [[x, yb - h], [x + w, yb - h], [x + w + px, yb - h + py], [x + px, yb - h + py]], col.t, trazo, lw);
  poly(c, [[x, yb], [x + w, yb], [x + w, yb - h], [x, yb - h]], lg(c, 0, yb - h, 0, yb, [[0, col.f[0]], [1, col.f[1]]]), trazo, lw);
}
const PIEDRA = { f: ['#d6cdb6', '#a89f88'], s: ['#948b76', '#5e5748'], t: '#e8e0cc' };
const MADERA = { f: ['#b98a52', '#7a5430'], s: ['#7a5430', '#3e2a14'], t: '#d3a76a' };
function tronquito(c, x, y, r, seed) { // extremo de tronco con anillos
  esfera(c, x, y, r, '#d9ad72', '#b98650', '#5a3a1a'); c.beginPath(); c.arc(x, y, r * 0.72, 0, 7); c.strokeStyle = 'rgba(90,55,22,.35)'; c.lineWidth = r * 0.14; c.stroke(); c.beginPath(); c.arc(x, y, r * 0.38, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, r * 0.1, 0, 7); c.fillStyle = 'rgba(90,55,22,.5)'; c.fill();
  c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = '#4a2c12'; c.lineWidth = r * 0.12; c.stroke();
}
export function aserradero(c, d) {
  const x = d.x, yb = d.y + d.h * 0.95, r = rng(Math.floor(x * 13 + d.y * 7));
  // serrín y tierra pisada
  for (let i = 0; i < 60; i++) { c.beginPath(); c.arc(x - 0.1 + r() * 2.3, yb + 0.02 + r() * 0.28, 0.015 + r() * 0.02, 0, 7); c.fillStyle = r() < 0.5 ? 'rgba(236,208,150,.85)' : 'rgba(196,158,100,.75)'; c.fill(); }
  // cobertizo: pared del fondo, lado derecho, suelo, postes y tejado de una vertiente (alto detrás)
  const hF = 1.15, hB = 1.45, W = 1.7, px = 0.5, py = -0.28, x0 = x + 0.15;
  poly(c, [[x0 + W, yb], [x0 + W + px, yb + py], [x0 + W + px, yb - hB + py], [x0 + W, yb - hF]], lg(c, x0 + W, 0, x0 + W + px, 0, [[0, '#8a6038'], [1, '#432d16']]), 'rgba(30,20,10,.45)', 0.012);
  caja(c, x0 - 0.05, yb, W + 0.1, 0.09, 0.9, MADERA);
  poly(c, [[x0 + 0.04, yb - 0.09], [x0 + W - 0.04, yb - 0.09], [x0 + W - 0.04, yb - hF + 0.08], [x0 + 0.04, yb - hF + 0.08]], lg(c, 0, yb - hF, 0, yb, [[0, '#2a1a0c'], [1, '#4a3016']]));
  // interior: caballete con un tronco grande, sierra circular y tablas apiladas
  c.fillStyle = '#5a3a1c'; c.fillRect(x0 + 0.25, yb - 0.5, 0.07, 0.42); c.fillRect(x0 + 1.05, yb - 0.5, 0.07, 0.42); c.fillRect(x0 + 0.2, yb - 0.55, 1.0, 0.06);
  c.beginPath(); c.moveTo(x0 + 0.2, yb - 0.58); c.lineTo(x0 + 1.2, yb - 0.58); c.lineTo(x0 + 1.2, yb - 0.84); c.lineTo(x0 + 0.2, yb - 0.84); c.closePath(); c.fillStyle = lg(c, 0, yb - 0.84, 0, yb - 0.58, [[0, '#c89a5e'], [0.5, '#9a6c3a'], [1, '#5a3a1a']]); c.fill(); c.strokeStyle = 'rgba(40,24,10,.6)'; c.lineWidth = 0.014; c.stroke();
  tronquito(c, x0 + 0.2, yb - 0.71, 0.13, 1);
  [0.3, 0.55, 0.8].forEach((k) => { c.fillStyle = 'rgba(60,35,12,.28)'; c.fillRect(x0 + 0.2 + k, yb - 0.82, 0.012, 0.22); });
  for (let i = 0; i < 5; i++) { caja(c, x0 + 1.25, yb - 0.1 - i * 0.07, 0.38, 0.06, 0.22, { f: ['#e0b878', '#b98a52'], s: ['#9a6c3a', '#5a3a1a'], t: '#efd09a' }, 0.008); }
  // postes delanteros con luz a la izquierda
  [x0 - 0.02, x0 + 0.85, x0 + W - 0.08].forEach((px0) => { c.fillStyle = lg(c, px0, 0, px0 + 0.1, 0, [[0, '#b98a52'], [0.5, '#8a6038'], [1, '#4a2e14']]); c.fillRect(px0, yb - hF - 0.02, 0.1, hF + 0.02); c.strokeStyle = 'rgba(30,18,8,.5)'; c.lineWidth = 0.01; c.strokeRect(px0, yb - hF - 0.02, 0.1, hF + 0.02); });
  // viga y tejado con tejas de madera
  c.fillStyle = lg(c, 0, yb - hF - 0.12, 0, yb - hF, [[0, '#a87a42'], [1, '#5a3a1c']]); c.fillRect(x0 - 0.12, yb - hF - 0.12, W + 0.3, 0.14);
  const T = [[x0 - 0.15, yb - hF - 0.1], [x0 + W + 0.18, yb - hF - 0.1], [x0 + W + 0.18 + px + 0.1, yb - hB - 0.1 + py], [x0 - 0.15 + px + 0.1, yb - hB - 0.1 + py]];
  poly(c, T, lg(c, 0, T[2][1], 0, T[0][1], [[0, '#8a5e32'], [0.6, '#a87444'], [1, '#c89462']]), 'rgba(35,20,8,.55)', 0.016);
  c.save(); c.beginPath(); T.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.clip();
  for (let k = 1; k < 6; k++) { const t = k / 6, a0 = [T[0][0] + (T[3][0] - T[0][0]) * t, T[0][1] + (T[3][1] - T[0][1]) * t], a1 = [T[1][0] + (T[2][0] - T[1][0]) * t, T[1][1] + (T[2][1] - T[1][1]) * t]; c.strokeStyle = 'rgba(40,24,10,.22)'; c.lineWidth = 0.01; c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke(); }
  c.restore();
  // sierra circular en el costado y pila de troncos (extremos con anillos)
  { const sx = x0 + W + 0.3, sy = yb - 0.55; c.fillStyle = 'rgba(10,20,6,.3)'; c.beginPath(); c.ellipse(sx + 0.05, yb + 0.02, 0.28, 0.07, 0, 0, 7); c.fill(); c.fillStyle = '#5a3a1c'; c.fillRect(sx - 0.03, sy, 0.06, 0.55);
    c.beginPath(); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.2832, rr0 = k % 2 ? 0.2 : 0.25; k ? c.lineTo(sx + Math.cos(a) * rr0, sy + Math.sin(a) * rr0) : c.moveTo(sx + rr0, sy); } c.closePath(); c.fillStyle = lg(c, sx - 0.25, sy - 0.25, sx + 0.25, sy + 0.25, [[0, '#f0f2f4'], [0.5, '#a8aeb6'], [1, '#5e646c']]); c.fill(); c.strokeStyle = 'rgba(30,34,40,.6)'; c.lineWidth = 0.012; c.stroke(); c.beginPath(); c.arc(sx, sy, 0.05, 0, 7); c.fillStyle = '#3a3e44'; c.fill(); }
  [[0.12, 0], [0.34, 0], [0.56, 0], [0.23, -0.19], [0.45, -0.19], [0.34, -0.38]].forEach(([dx, dy], i) => tronquito(c, x - 0.22 + dx, yb - 0.1 + dy, 0.115, i));
  // tocón con hacha
  { const tx = x + 0.55, ty = yb + 0.22; c.fillStyle = 'rgba(10,20,6,.3)'; c.beginPath(); c.ellipse(tx + 0.05, ty + 0.05, 0.17, 0.05, 0, 0, 7); c.fill(); c.fillStyle = lg(c, tx - 0.13, 0, tx + 0.13, 0, [[0, '#9a6c3a'], [1, '#4a2c12']]); c.fillRect(tx - 0.13, ty - 0.14, 0.26, 0.15); c.beginPath(); c.ellipse(tx, ty - 0.14, 0.13, 0.05, 0, 0, 7); c.fillStyle = '#d9ad72'; c.fill();
    c.strokeStyle = '#6a4220'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(tx, ty - 0.14); c.lineTo(tx + 0.08, ty - 0.4); c.stroke(); c.beginPath(); c.moveTo(tx + 0.04, ty - 0.37); c.lineTo(tx + 0.16, ty - 0.33); c.lineTo(tx + 0.12, ty - 0.45); c.closePath(); c.fillStyle = '#b8bec6'; c.fill(); }
}
export function cantera(c, d) {
  const x = d.x, yb = d.y + d.h * 0.95, r = rng(Math.floor(x * 7 + d.y * 3));
  const ARE = [{ f: ['#dccaa2', '#ab9670'], s: ['#9a8662', '#5c4e36'], t: '#ecdeba' }, { f: ['#d3c096', '#a38e68'], s: ['#907c5a', '#54472f'], t: '#e4d3ac' }, { f: ['#cbb88e', '#9a8662'], s: ['#86734f', '#4c402a'], t: '#dccaa2' }];
  // suelo de la cantera (polvo claro)
  c.beginPath(); c.ellipse(x + 1.1, yb + 0.05, 1.7, 0.36, 0, 0, 7); c.fillStyle = 'rgba(214,196,160,.7)'; c.fill();
  // frente de roca en tres terrazas escalonadas
  caja(c, x + 0.35, yb - 0.45, 2.3, 0.55, 1.1, ARE[0]);
  caja(c, x + 0.05, yb - 0.85, 2.0, 0.6, 0.95, ARE[1]);
  caja(c, x - 0.15, yb - 1.22, 1.6, 0.65, 0.85, ARE[2]);
  // estratos, fisuras y desprendimientos
  [[x + 0.4, yb - 0.4, 2.2], [x + 0.1, yb - 0.8, 1.9], [x - 0.1, yb - 1.17, 1.5]].forEach(([sx, sy, sw]) => { const g = lg(c, 0, sy - 0.5, 0, sy, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(40,28,10,.26)']]); c.fillStyle = g; c.fillRect(sx, sy - 0.5, sw, 0.5); for (let i = 0; i < 9; i++) { c.fillStyle = r() < 0.5 ? 'rgba(90,72,44,.2)' : 'rgba(255,248,225,.2)'; c.fillRect(sx + r() * (sw - 0.3), sy - 0.5 + r() * 0.45, 0.1 + r() * 0.35, 0.03); }
    for (let i = 0; i < 3; i++) { const fx = sx + 0.2 + r() * (sw - 0.4); c.beginPath(); c.moveTo(fx, sy - 0.48); c.lineTo(fx + (r() - 0.5) * 0.08, sy - 0.32); c.lineTo(fx + (r() - 0.5) * 0.1, sy - 0.12); c.strokeStyle = 'rgba(50,38,20,.3)'; c.lineWidth = 0.012; c.stroke(); } });
  // peñascos que rompen las aristas rectas: en las cornisas y al pie de cada terraza
  [[0.55, -0.45, 0.2], [1.2, -0.45, 0.22], [2.1, -0.45, 0.2], [0.3, -0.85, 0.18], [1.0, -0.85, 0.2], [1.75, -0.85, 0.17], [0.05, -1.22, 0.17], [0.7, -1.22, 0.2], [1.3, -1.22, 0.16]].forEach(([dx, dy, rs], i) => roca(c, x + dx + (r() - 0.5) * 0.1, yb + dy + 0.04, rs, 70 + i, i % 3 === 0));
  for (let i = 0; i < 10; i++) { c.beginPath(); c.ellipse(x - 0.1 + r() * 2.2, yb - 1.25 - r() * 0.2, 0.09 + r() * 0.1, 0.035, 0, 0, 7); c.fillStyle = 'rgba(96,150,60,.5)'; c.fill(); }
  // bloques cortados (apilados) con volumen
  const bl = { f: ['#e6dec8', '#b9b09a'], s: ['#a39a84', '#6a6252'], t: '#f2ecd8' };
  caja(c, x + 0.1, yb + 0.28, 0.42, 0.3, 0.3, bl); caja(c, x + 0.6, yb + 0.28, 0.42, 0.3, 0.3, bl); caja(c, x + 0.3, yb - 0.02, 0.42, 0.3, 0.3, bl);
  caja(c, x + 1.9, yb + 0.3, 0.5, 0.34, 0.36, bl);
  // grúa de madera: dos patas en A, pluma, cuerda y bloque suspendido
  { const gx = x + 1.35, gb = yb + 0.12; const viga = (x1, y1, x2, y2, w) => { c.strokeStyle = '#5a3a1a'; c.lineWidth = w + 0.025; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.strokeStyle = lg(c, x1, y1, x2, y2, [[0, '#b98a52'], [1, '#7a5430']]); c.lineWidth = w; c.stroke(); c.lineCap = 'butt'; };
    viga(gx - 0.3, gb, gx, gb - 1.05, 0.06); viga(gx + 0.3, gb, gx, gb - 1.05, 0.06); viga(gx - 0.17, gb - 0.5, gx + 0.17, gb - 0.5, 0.045); viga(gx, gb - 1.05, gx + 0.68, gb - 0.8, 0.055);
    c.strokeStyle = '#d6c08a'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(gx + 0.62, gb - 0.82); c.lineTo(gx + 0.62, gb - 0.42); c.stroke(); caja(c, gx + 0.42, gb - 0.1, 0.4, 0.3, 0.3, bl); }
  // herramientas y escombros
  c.strokeStyle = '#6a4220'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(x + 0.7, yb + 0.55); c.lineTo(x + 0.95, yb + 0.1); c.stroke(); c.beginPath(); c.moveTo(x + 0.85, yb + 0.1); c.quadraticCurveTo(x + 0.97, yb + 0.02, x + 1.08, yb + 0.14); c.strokeStyle = '#8a9098'; c.lineWidth = 0.035; c.stroke();
  for (let i = 0; i < 9; i++) roca(c, x + 0.1 + r() * 2.3, yb + 0.4 + r() * 0.35, 0.035 + r() * 0.05, i + 9, false);
}
export function mina(c, d) {
  const x = d.x, yb = d.y + d.h * 0.95, r = rng(Math.floor(x * 5 + d.y * 11));
  // colina de roca facetada con musgo, hecha de peñascos superpuestos (de atrás hacia delante)
  [[x + 1.0, yb - 1.25, 1.05], [x + 0.2, yb - 0.55, 0.85], [x + 1.9, yb - 0.55, 0.85], [x + 0.55, yb - 1.0, 0.8], [x + 1.5, yb - 1.0, 0.8], [x + 1.0, yb - 1.75, 0.62], [x - 0.1, yb - 0.12, 0.6], [x + 2.2, yb - 0.1, 0.6]].forEach(([rx, ry, rs], i) => roca(c, rx, ry, rs, 40 + i, i % 2 === 0));
  // marco de la entrada: dos postes y dintel con volumen, interior oscuro con brillo cálido al fondo
  const ex = x + 0.62, ew = 0.8, eh = 0.92;
  poly(c, [[ex, yb], [ex, yb - eh + 0.15], [ex + ew * 0.2, yb - eh], [ex + ew * 0.8, yb - eh], [ex + ew, yb - eh + 0.15], [ex + ew, yb]], lg(c, 0, yb - eh, 0, yb, [[0, '#0a0705'], [1, '#2a1c10']]));
  { const g = c.createRadialGradient(ex + ew / 2, yb - 0.35, 0.03, ex + ew / 2, yb - 0.35, 0.55); g.addColorStop(0, 'rgba(255,200,110,.75)'); g.addColorStop(1, 'rgba(255,170,60,0)'); c.save(); c.beginPath(); c.rect(ex, yb - eh, ew, eh); c.clip(); c.fillStyle = g; c.fillRect(ex, yb - eh, ew, eh); c.restore(); }
  [ex - 0.09, ex + ew].forEach((px0) => { c.fillStyle = lg(c, px0, 0, px0 + 0.09, 0, [[0, '#b98a52'], [0.5, '#8a6038'], [1, '#4a2e14']]); c.fillRect(px0, yb - eh - 0.02, 0.09, eh + 0.04); c.strokeStyle = 'rgba(30,18,8,.55)'; c.lineWidth = 0.01; c.strokeRect(px0, yb - eh - 0.02, 0.09, eh + 0.04); });
  caja(c, ex - 0.17, yb - eh + 0.14, ew + 0.34, 0.13, 0.3, MADERA);
  // vías con traviesas en perspectiva, vagoneta con oro y farol colgado
  for (let i = 0; i < 5; i++) { const t = i / 4, yy = yb - 0.02 + t * 0.6, hw = 0.2 + t * 0.14; c.fillStyle = 'rgba(70,44,20,.9)'; c.fillRect(ex + ew / 2 - hw - 0.04, yy, hw * 2 + 0.08, 0.04); }
  c.strokeStyle = '#6e7480'; c.lineWidth = 0.022; [[-1], [1]].forEach(([sg]) => { c.beginPath(); c.moveTo(ex + ew / 2 + sg * 0.2, yb - 0.02); c.lineTo(ex + ew / 2 + sg * 0.34, yb + 0.58); c.stroke(); });
  { const vx = ex + ew / 2 - 0.2, vy = yb + 0.5; c.fillStyle = 'rgba(10,20,6,.3)'; c.beginPath(); c.ellipse(vx + 0.22, vy + 0.03, 0.3, 0.06, 0, 0, 7); c.fill(); caja(c, vx, vy, 0.44, 0.24, 0.3, { f: ['#7a808a', '#3e434a'], s: ['#4e545e', '#262a30'], t: '#2a2218' });
    for (let i = 0; i < 6; i++) esfera(c, vx + 0.06 + (i % 3) * 0.12 + (i > 2 ? 0.05 : 0), vy - 0.24 - (i > 2 ? 0.05 : 0) + 0.03, 0.05, '#fff2a0', '#e8b830', '#8a6a14');
    c.beginPath(); c.arc(vx + 0.08, vy + 0.02, 0.04, 0, 7); c.arc(vx + 0.36, vy + 0.02, 0.04, 0, 7); c.fillStyle = '#20242a'; c.fill(); }
  { const lx = ex + ew + 0.02, ly = yb - eh + 0.35; c.strokeStyle = '#3a2410'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(lx, yb - eh + 0.28); c.lineTo(lx, ly - 0.03); c.stroke(); const g = c.createRadialGradient(lx, ly, 0, lx, ly, 0.3); g.addColorStop(0, 'rgba(255,214,120,.65)'); g.addColorStop(1, 'rgba(255,200,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 0.3, 0, 7); c.fill(); esfera(c, lx, ly, 0.05, '#fff6c0', '#ffc84a', '#a86a14'); }
  // escombrera con mineral y pico apoyado
  for (let i = 0; i < 12; i++) roca(c, x + 1.7 + r() * 0.8, yb + 0.28 + r() * 0.2, 0.04 + r() * 0.06, 90 + i, false);
  esfera(c, x + 2.0, yb + 0.3, 0.05, '#fff2a0', '#e8b830', '#8a6a14'); esfera(c, x + 2.2, yb + 0.36, 0.04, '#fff2a0', '#e8b830', '#8a6a14');
  c.strokeStyle = '#6a4220'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(x + 0.35, yb + 0.5); c.lineTo(x + 0.5, yb + 0.1); c.stroke(); c.beginPath(); c.moveTo(x + 0.4, yb + 0.12); c.quadraticCurveTo(x + 0.52, yb + 0.02, x + 0.64, yb + 0.14); c.strokeStyle = '#8a9098'; c.lineWidth = 0.035; c.stroke();
}
export function castilloV2(c, d) {
  const { x, y, w, h } = d, cx = x + w / 2, by = y + h * 0.99, W = w * 1.55, x0 = cx - W / 2;
  suave(c, cx, by, W * 0.62, h * 0.16, 0.55);
  const torre = (px, pw, top, col, bandera, ancho = 1) => {
    rr(c, px, top, pw, by - top - 0.02, 0.03); c.fillStyle = lg(c, px, 0, px + pw, 0, [[0, '#f3e8cd'], [0.45, '#dccba3'], [1, '#a38f66']]); c.fill();
    piedras(c, px, top, pw, by - top - 0.02, px * 13, ['#e8dcbc', '#d6c6a0', '#bfae88']);
    rr(c, px, top, pw, by - top - 0.02, 0.03); c.fillStyle = lg(c, px, 0, px + pw, 0, [[0, 'rgba(0,0,0,.28)'], [0.22, 'rgba(255,255,255,.12)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(20,10,30,.4)']]); c.fill();
    rr(c, px - 0.03, by - 0.16, pw + 0.06, 0.16, 0.05); c.fillStyle = '#b9a67c'; c.fill(); c.strokeStyle = 'rgba(50,35,15,.55)'; c.lineWidth = 0.016; c.stroke();
    rr(c, px, top, pw, by - top - 0.02, 0.03); c.strokeStyle = 'rgba(50,35,15,.6)'; c.lineWidth = 0.022; c.stroke();
    const n = Math.max(3, Math.round(pw / 0.16)), sp = pw / n; for (let i = 0; i < n; i += 1) { rr(c, px + i * sp + sp * 0.12, top - 0.12, sp * 0.62, 0.14, 0.01); c.fillStyle = '#d9c9a2'; c.fill(); c.strokeStyle = 'rgba(50,35,15,.55)'; c.lineWidth = 0.014; c.stroke(); }
    const rh = pw * 1.25 * ancho; c.beginPath(); c.moveTo(px - 0.07, top - 0.1); c.lineTo(px + pw / 2, top - 0.1 - rh); c.lineTo(px + pw + 0.07, top - 0.1); c.closePath();
    c.fillStyle = lg(c, px, 0, px + pw, 0, [[0, col[0]], [0.5, col[1]], [1, col[2]]]); c.fill(); c.strokeStyle = 'rgba(30,10,5,.6)'; c.lineWidth = 0.02; c.stroke();
    c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 0.012; for (let i = 1; i < 9; i++) { const yy = top - 0.1 - rh * i / 9; for (let xx = px - 0.1; xx < px + pw + 0.1; xx += 0.1) { c.beginPath(); c.arc(xx + (i % 2 ? 0.05 : 0), yy, 0.05, 0, Math.PI); c.stroke(); } } c.restore();
    c.beginPath(); c.moveTo(px + pw / 2, top - 0.1 - rh); c.lineTo(px + pw / 2, top - 0.1 - rh - 0.32); c.strokeStyle = '#3a2410'; c.lineWidth = 0.03; c.stroke();
    if (bandera) efectos.banderas.push({ x: px + pw / 2, y: top - 0.1 - rh - 0.3, len: 0.5, col: bandera });
    for (let i = 0; i < Math.floor((by - top) / 0.62); i++) { const wy = top + 0.28 + i * 0.62; ventanaArco(c, px + pw / 2, wy); }
  };
  const muroY = by - h * 0.46;
  rr(c, x0 + W * 0.12, muroY, W * 0.76, by - muroY - 0.02, 0.03); c.fillStyle = lg(c, x0, 0, x0 + W, 0, [[0, '#f0e5c9'], [0.5, '#dccba3'], [1, '#aa9670']]); c.fill();
  piedras(c, x0 + W * 0.12, muroY, W * 0.76, by - muroY - 0.02, 5, ['#e8dcbc', '#d6c6a0', '#bfae88']); c.strokeStyle = 'rgba(50,35,15,.6)'; c.lineWidth = 0.022; c.stroke();
  const nm = 15, sp = W * 0.76 / nm; for (let i = 0; i < nm; i++) { rr(c, x0 + W * 0.12 + i * sp + sp * 0.12, muroY - 0.12, sp * 0.6, 0.14, 0.01); c.fillStyle = '#d9c9a2'; c.fill(); c.strokeStyle = 'rgba(50,35,15,.5)'; c.lineWidth = 0.012; c.stroke(); }
  torre(x0 + W * 0.02, W * 0.2, by - h * 0.9, ['#ef6e58', '#c04630', '#8a2a1a'], '#ffd23f');
  torre(x0 + W * 0.78, W * 0.2, by - h * 0.9, ['#ef6e58', '#c04630', '#8a2a1a'], '#ffd23f');
  torre(cx - W * 0.13, W * 0.26, by - h * 1.25, ['#6aa5f0', '#3a72c8', '#234a96'], '#ff5a7a', 1.1);
  const pw = W * 0.11, ph = h * 0.34; c.beginPath(); c.moveTo(cx - pw, by - 0.02); c.lineTo(cx - pw, by - ph); c.arc(cx, by - ph, pw, Math.PI, 0); c.lineTo(cx + pw, by - 0.02); c.closePath();
  c.fillStyle = '#1b120a'; c.fill();
  c.save(); c.clip(); c.fillStyle = lg(c, cx - pw, 0, cx + pw, 0, [[0, '#8c5c2d'], [0.5, '#aa7237'], [1, '#6a4120']]); c.fillRect(cx - pw, by - ph - pw, pw * 2, ph + pw);
  c.strokeStyle = 'rgba(30,15,5,.55)'; c.lineWidth = 0.014; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(cx + i * pw / 4.4, by - ph - pw); c.lineTo(cx + i * pw / 4.4, by); c.stroke(); }
  c.strokeStyle = '#33333c'; c.lineWidth = 0.035; [0.2, 0.5].forEach((f) => { c.beginPath(); c.moveTo(cx - pw, by - ph * f); c.lineTo(cx + pw, by - ph * f); c.stroke(); }); c.restore();
  c.beginPath(); c.moveTo(cx - pw, by - 0.02); c.lineTo(cx - pw, by - ph); c.arc(cx, by - ph, pw, Math.PI, 0); c.lineTo(cx + pw, by - 0.02); c.strokeStyle = '#3a2a18'; c.lineWidth = 0.05; c.stroke();
  [-1, 1].forEach((s) => { const tx = cx + s * (pw + 0.12), ty = by - ph * 0.7; const g = c.createRadialGradient(tx, ty, 0, tx, ty, 0.35); g.addColorStop(0, 'rgba(255,190,70,.55)'); g.addColorStop(1, 'rgba(255,190,70,0)'); c.fillStyle = g; c.beginPath(); c.arc(tx, ty, 0.35, 0, 7); c.fill();
    c.beginPath(); c.moveTo(tx, ty - 0.05); c.quadraticCurveTo(tx + 0.07, ty + 0.03, tx, ty + 0.1); c.quadraticCurveTo(tx - 0.07, ty + 0.03, tx, ty - 0.05); c.fillStyle = '#ffa31a'; c.fill(); c.fillStyle = '#5a3515'; c.fillRect(tx - 0.012, ty + 0.1, 0.024, 0.18); });
}
function ventanaArco(c, x, y) { c.beginPath(); c.moveTo(x - 0.06, y + 0.2); c.lineTo(x - 0.06, y); c.arc(x, y, 0.06, Math.PI, 0); c.lineTo(x + 0.06, y + 0.2); c.closePath(); c.fillStyle = lg(c, 0, y - 0.06, 0, y + 0.2, [[0, '#fff2b0'], [1, '#ff9f40']]); c.fill(); c.strokeStyle = '#3a2410'; c.lineWidth = 0.016; c.stroke(); }
export function molino(c, d) {
  const { x, y, w, h } = d, cx = x + w / 2, by = y + h * 0.96, tb = w * 0.3, tt = w * 0.2, ty = y + h * 0.4;
  suave(c, cx + 0.1, by + 0.02, w * 0.62, h * 0.14, 0.55);
  // zócalo de piedra
  c.beginPath(); c.ellipse(cx, by, tb + 0.05, 0.1, 0, 0, 7); c.fillStyle = '#8a7a58'; c.fill();
  // torre troncocónica
  c.beginPath(); c.moveTo(cx - tb, by); c.lineTo(cx - tt, ty); c.lineTo(cx + tt, ty); c.lineTo(cx + tb, by); c.quadraticCurveTo(cx, by + 0.12, cx - tb, by); c.closePath();
  c.fillStyle = lg(c, cx - tb, 0, cx + tb, 0, [[0, '#f6ecd0'], [0.42, '#e0d0a8'], [0.72, '#b8a67c'], [1, '#7a6a48']]); c.fill();
  c.save(); c.clip(); piedras(c, cx - tb, ty, tb * 2, by - ty + 0.1, 31, ['#ebe0c0', '#d8c8a2', '#bfae88']);
  // hiladas curvas (el cilindro se curva hacia abajo)
  c.strokeStyle = 'rgba(70,52,26,.32)'; c.lineWidth = 0.012; for (let k = 1; k < 6; k++) { const yy = ty + (by - ty) * k / 6, ww = tt + (tb - tt) * k / 6; c.beginPath(); c.ellipse(cx, yy, ww, 0.07, 0, 0.05, Math.PI - 0.05); c.stroke(); }
  // sombra del lado derecho y luz del izquierdo
  c.fillStyle = lg(c, cx - tb, 0, cx + tb, 0, [[0, 'rgba(255,255,255,.16)'], [0.45, 'rgba(255,255,255,0)'], [0.7, 'rgba(30,15,40,.18)'], [1, 'rgba(20,10,30,.45)']]); c.fillRect(cx - tb, ty, tb * 2, by - ty + 0.15);
  c.restore();
  c.strokeStyle = 'rgba(50,35,15,.65)'; c.lineWidth = 0.022; c.beginPath(); c.moveTo(cx - tb, by); c.lineTo(cx - tt, ty); c.moveTo(cx + tt, ty); c.lineTo(cx + tb, by); c.stroke();
  // puerta con marco de piedra
  c.beginPath(); c.moveTo(cx - w * 0.1, by + 0.01); c.lineTo(cx - w * 0.1, by - h * 0.2); c.arc(cx, by - h * 0.2, w * 0.1, Math.PI, 0); c.lineTo(cx + w * 0.1, by + 0.01); c.closePath(); c.fillStyle = '#b8a67c'; c.fill();
  c.beginPath(); c.moveTo(cx - w * 0.075, by); c.lineTo(cx - w * 0.075, by - h * 0.2); c.arc(cx, by - h * 0.2, w * 0.075, Math.PI, 0); c.lineTo(cx + w * 0.075, by); c.closePath(); c.fillStyle = lg(c, cx - w * 0.08, 0, cx + w * 0.08, 0, [[0, '#8a5a2c'], [1, '#4a2c12']]); c.fill(); c.strokeStyle = '#2f1a08'; c.lineWidth = 0.015; c.stroke();
  c.beginPath(); c.arc(cx + w * 0.04, by - h * 0.14, 0.014, 0, 7); c.fillStyle = '#e8c36a'; c.fill();
  ventanaArco(c, cx, y + h * 0.56);
  // balcón / anillo de madera bajo el tejado
  c.beginPath(); c.ellipse(cx, ty + 0.03, tt + 0.04, 0.06, 0, 0, 7); c.fillStyle = '#7a4a22'; c.fill(); c.strokeStyle = '#3a2008'; c.lineWidth = 0.012; c.stroke();
  // tejado cónico con alero, tejas y sombra
  const rw = tt + 0.1;
  c.beginPath(); c.ellipse(cx, ty, rw, 0.075, 0, 0, Math.PI); c.fillStyle = '#5a1a0e'; c.fill();
  c.beginPath(); c.moveTo(cx - rw, ty); c.lineTo(cx, y + h * 0.05); c.lineTo(cx + rw, ty); c.quadraticCurveTo(cx, ty + 0.17, cx - rw, ty); c.closePath();
  c.fillStyle = lg(c, cx - rw, 0, cx + rw, 0, [[0, '#f27a62'], [0.4, '#cf4c34'], [0.75, '#962c1a'], [1, '#5e1a0e']]); c.fill();
  c.save(); c.clip(); c.strokeStyle = 'rgba(60,12,5,.35)'; c.lineWidth = 0.012;
  for (let k = 1; k < 5; k++) { const yy = y + h * 0.05 + (ty - y - h * 0.05) * k / 5, ww = rw * k / 5; c.beginPath(); c.ellipse(cx, yy, ww, 0.04, 0, 0.1, Math.PI - 0.1); c.stroke(); }
  for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(cx, y + h * 0.05); c.lineTo(cx + k * rw / 3.2, ty + 0.1); c.stroke(); }
  c.restore(); c.strokeStyle = 'rgba(30,10,5,.65)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(cx - rw, ty); c.lineTo(cx, y + h * 0.05); c.lineTo(cx + rw, ty); c.stroke();
  efectos.molinos.push({ x: cx, y: y + h * 0.36, r: h * 0.62 });
}
export function pozo(c, d) {
  const { x, y, w, h } = d, cx = x + w / 2, cy = y + h * 0.72, R = 0.36, Rh = 0.2, H = 0.3;
  suave(c, cx + 0.08, cy + H + 0.04, 0.62, 0.17, 0.55);
  // cuerpo cilíndrico de piedra
  c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx - R, cy + H); c.ellipse(cx, cy + H, R, Rh, 0, Math.PI, 0, true); c.lineTo(cx + R, cy); c.closePath();
  c.fillStyle = lg(c, cx - R, 0, cx + R, 0, [[0, '#efe3c2'], [0.4, '#d6c6a0'], [0.75, '#a89468'], [1, '#6e5e3e']]); c.fill();
  c.save(); c.clip();
  c.strokeStyle = 'rgba(60,45,20,.4)'; c.lineWidth = 0.014;
  for (let k = 1; k < 3; k++) { c.beginPath(); c.ellipse(cx, cy + H * k / 3, R, Rh, 0, 0.02, Math.PI - 0.02); c.stroke(); }
  for (let k = 0; k < 14; k++) { const a = Math.PI * (k + 0.5) / 14, px = cx - Math.cos(a) * R, row = k % 2; for (let j = row; j < 3; j += 2) { const y0 = cy + H * j / 3 + Math.sin(a) * Rh, y1 = cy + H * (j + 1) / 3 + Math.sin(a) * Rh; c.beginPath(); c.moveTo(px, y0); c.lineTo(px, y1); c.stroke(); } }
  c.restore();
  c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx - R, cy + H); c.ellipse(cx, cy + H, R, Rh, 0, Math.PI, 0, true); c.lineTo(cx + R, cy); c.strokeStyle = 'rgba(45,30,12,.7)'; c.lineWidth = 0.022; c.stroke();
  // borde superior (anillo) y agua interior con profundidad
  c.beginPath(); c.ellipse(cx, cy, R, Rh, 0, 0, 7); c.fillStyle = lg(c, cx - R, 0, cx + R, 0, [[0, '#f4ead0'], [1, '#bda97c']]); c.fill(); c.strokeStyle = 'rgba(45,30,12,.7)'; c.lineWidth = 0.022; c.stroke();
  c.beginPath(); c.ellipse(cx, cy + 0.01, R - 0.07, Rh - 0.045, 0, 0, 7); c.fillStyle = lg(c, 0, cy - Rh, 0, cy + Rh, [[0, '#0b2c4a'], [1, '#2a78ae']]); c.fill();
  c.beginPath(); c.ellipse(cx - 0.08, cy + 0.03, 0.09, 0.03, -0.1, 0, 7); c.fillStyle = 'rgba(190,230,255,.45)'; c.fill();
  // postes y travesaño
  [-1, 1].forEach((k) => { const px = cx + k * (R - 0.04); c.fillStyle = lg(c, px - 0.035, 0, px + 0.035, 0, [[0, '#a8743a'], [1, '#4a2a10']]); c.fillRect(px - 0.032, cy - 0.5, 0.064, 0.52); c.strokeStyle = '#2a1608'; c.lineWidth = 0.01; c.strokeRect(px - 0.032, cy - 0.5, 0.064, 0.52); });
  c.fillStyle = '#7a4a22'; c.fillRect(cx - R - 0.02, cy - 0.46, R * 2 + 0.04, 0.045); c.strokeStyle = '#2a1608'; c.lineWidth = 0.01; c.strokeRect(cx - R - 0.02, cy - 0.46, R * 2 + 0.04, 0.045);
  // manivela
  c.strokeStyle = '#3a2410'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(cx + R + 0.02, cy - 0.44); c.lineTo(cx + R + 0.12, cy - 0.44); c.lineTo(cx + R + 0.12, cy - 0.34); c.stroke();
  // cuerda y cubo
  c.strokeStyle = '#d6c08a'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(cx, cy - 0.44); c.lineTo(cx, cy - 0.12); c.stroke();
  c.beginPath(); c.moveTo(cx - 0.06, cy - 0.15); c.lineTo(cx + 0.06, cy - 0.15); c.lineTo(cx + 0.045, cy - 0.03); c.lineTo(cx - 0.045, cy - 0.03); c.closePath(); c.fillStyle = lg(c, cx - 0.06, 0, cx + 0.06, 0, [[0, '#b27a3a'], [1, '#5a3512']]); c.fill(); c.strokeStyle = '#2a1608'; c.lineWidth = 0.012; c.stroke();
  c.strokeStyle = '#3a3a3e'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(cx - 0.055, cy - 0.1); c.lineTo(cx + 0.055, cy - 0.1); c.stroke();
  // tejadillo a dos aguas con dos planos
  const tx0 = cx - R - 0.1, tx1 = cx + R + 0.1, ty0 = cy - 0.44, tp = cy - 0.76;
  c.beginPath(); c.moveTo(tx0, ty0); c.lineTo(cx, tp); c.lineTo(tx1, ty0); c.closePath(); c.fillStyle = lg(c, tx0, 0, tx1, 0, [[0, '#f27a62'], [0.5, '#c04630'], [0.5, '#8a2a1a'], [1, '#5e1a0e']]); c.fill();
  c.save(); c.clip(); c.strokeStyle = 'rgba(50,10,5,.35)'; c.lineWidth = 0.012; for (let k = 1; k < 4; k++) { const yy = tp + (ty0 - tp) * k / 4; c.beginPath(); c.moveTo(tx0, yy); c.lineTo(tx1, yy); c.stroke(); } c.restore();
  c.strokeStyle = 'rgba(30,10,5,.7)'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(tx0, ty0); c.lineTo(cx, tp); c.lineTo(tx1, ty0); c.closePath(); c.stroke();
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(tx0 + 0.03, ty0, tx1 - tx0 - 0.06, 0.03);
}
// Volumen 3D falso: el edificio se dibuja en un lienzo aparte; después se extruye hacia atrás-derecha (cara lateral oscurecida)
// y se proyecta una sombra alargada sobre el suelo con la forma real del edificio.
export function dibujarEdificio(c, tipo, d) {
  const f = ({ casa, granja, aserradero, cantera, mina, castillo, molino, pozo })[tipo], tm = c.getTransform ? c.getTransform() : null;
  if (!tm || typeof document === 'undefined' || tipo === 'pozo' && false) { f(c, d); return; }
  const s = Math.hypot(tm.a, tm.b), cast = tipo === 'castillo', bx = d.x - 1.5, by = d.y - (cast ? 3.4 : 2.1), bw = d.w + 3.4, bh = d.y + d.h + 1.1 - by;
  const mk = () => { const k = document.createElement('canvas'); k.width = Math.ceil(bw * s); k.height = Math.ceil(bh * s); return k; };
  const A0 = mk(), g0 = A0.getContext('2d'); g0.setTransform(s, 0, 0, s, -bx * s, -by * s); f(g0, d);
  // integración con el entorno: base más oscura y verdosa (oclusión del suelo) y luz cálida desde arriba-izquierda
  { g0.save(); g0.setTransform(1, 0, 0, 1, 0, 0); g0.globalCompositeOperation = 'source-atop'; const H0 = A0.height, g = g0.createLinearGradient(0, H0 * 0.72, 0, H0); g.addColorStop(0, 'rgba(20,45,15,0)'); g.addColorStop(1, 'rgba(20,45,15,.34)'); g0.fillStyle = g; g0.fillRect(0, 0, A0.width, H0); const g2 = g0.createLinearGradient(0, 0, A0.width, H0); g2.addColorStop(0, 'rgba(255,235,190,.1)'); g2.addColorStop(1, 'rgba(10,20,40,.08)'); g0.fillStyle = g2; g0.fillRect(0, 0, A0.width, H0); g0.restore(); }
  const lado = mk(), gl = lado.getContext('2d'); gl.drawImage(A0, 0, 0); gl.globalCompositeOperation = 'source-atop'; gl.fillStyle = 'rgba(52,44,56,.34)'; gl.fillRect(0, 0, lado.width, lado.height);
  const som = mk(), gs = som.getContext('2d'); gs.drawImage(A0, 0, 0); gs.globalCompositeOperation = 'source-in'; gs.fillStyle = '#0a1405'; gs.fillRect(0, 0, som.width, som.height);
  const bxm = d.x + d.w * 0.5, bym = d.y + d.h * 0.97;
  c.save(); c.translate(bxm, bym); c.transform(1, 0, -0.62, -0.26, 0, 0); c.translate(-bxm, -bym); c.globalAlpha = cast ? 0.13 : 0.2; c.drawImage(som, bx, by, bw, bh); c.globalAlpha = cast ? 0.03 : 0.1; c.drawImage(som, bx - 0.05, by - 0.05, bw * 1.04, bh * 1.04); c.restore();
  const N = cast ? 7 : 9, dx = cast ? 0.03 : 0.03, dy = cast ? 0.015 : 0.015;
  if (tipo === 'castillo') for (let i = (tipo === 'granja' ? 3 : tipo === 'cantera' || tipo === 'mina' ? 5 : N); i >= 1; i--) c.drawImage(lado, bx + dx * i, by - dy * i, bw, bh);
  c.globalAlpha = 0.2; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.2832; c.drawImage(som, bx + Math.cos(an) * 0.01, by + Math.sin(an) * 0.01, bw, bh); } c.globalAlpha = 1;
  // sombra de contacto suave bajo la base (se funde con el suelo)
  { const cx0 = d.x + d.w * 0.5, cy0 = d.y + d.h * 0.96, g = c.createRadialGradient(cx0, cy0, 0, cx0, cy0, d.w * 0.62); g.addColorStop(0, 'rgba(12,22,6,.5)'); g.addColorStop(0.6, 'rgba(12,22,6,.22)'); g.addColorStop(1, 'rgba(12,22,6,0)'); c.save(); c.translate(cx0, cy0); c.scale(1, 0.24); c.translate(-cx0, -cy0); c.fillStyle = g; c.beginPath(); c.arc(cx0, cy0, d.w * 0.62, 0, 7); c.fill(); c.restore(); }
  c.drawImage(A0, bx, by, bw, bh);
  // hierba y matas que abrazan la base para fundirla con el terreno
  const r = rng(Math.floor(d.x * 31 + d.y * 17)), n = Math.round(d.w * 9);
  for (let i = 0; i < n; i++) mataHierba(c, d.x - 0.2 + r() * (d.w + 0.7), d.y + d.h * (0.9 + r() * 0.14), 1.2 + r() * 1.0, i + 3);
}

// ---------- obrero v2 (más grande, con contorno suave y detalles) ----------
export function obrero(c, x, y, dir, fase, trabajando, t, camisa = '#3b6fd4') {
  c.save(); c.translate(x, y); c.scale(dir < 0 ? -1.9 : 1.9, 1.9);
  suave(c, 0, 0.02, 0.2, 0.08, 0.5);
  const vh = [...camisa].reduce((a, ch) => a + ch.charCodeAt(0), 0), pelo = ['#4a2a12', '#1d1409', '#c28a2c', '#a8461e'][vh % 4], gorro = vh % 3, pant = ['#5b3d22', '#3f4a5a', '#4a5a3a'][vh % 3];
  const sw = trabajando ? 0 : Math.sin(fase * 11) * 0.06, bob = trabajando ? Math.abs(Math.sin(t * 11)) * 0.015 : Math.abs(Math.sin(fase * 11)) * 0.022;
  const borde = 'rgba(30,18,8,.75)';
  // piernas
  [[-0.06 + sw, pant], [0.02 - sw, shade(pant)]].forEach(([lx, col]) => { rr(c, lx, -0.16, 0.06, 0.17, 0.02); c.fillStyle = col; c.fill(); rr(c, lx - 0.008, -0.025, 0.08, 0.04, 0.015); c.fillStyle = '#2f1d0e'; c.fill(); });
  // brazo trasero que se balancea al caminar
  if (!trabajando) { c.save(); c.translate(-0.09, -0.35 - bob); c.rotate(-0.25 - sw * 3); rr(c, -0.024, 0, 0.048, 0.13, 0.02); c.fillStyle = shade(camisa); c.fill(); c.fillStyle = '#f4cba0'; c.beginPath(); c.arc(0, 0.14, 0.028, 0, 7); c.fill(); c.restore(); }
  // mochila
  rr(c, -0.17, -0.37 - bob, 0.09, 0.15, 0.03); c.fillStyle = '#8a5a2b'; c.fill(); c.strokeStyle = borde; c.lineWidth = 0.008; c.stroke();
  // torso
  rr(c, -0.115, -0.39 - bob, 0.23, 0.27, 0.07); c.fillStyle = lg(c, -0.115, 0, 0.115, 0, [[0, camisa], [1, shade(camisa)]]); c.fill(); c.strokeStyle = borde; c.lineWidth = 0.009; c.stroke();
  c.fillStyle = '#5a3a1a'; c.fillRect(-0.115, -0.21 - bob, 0.23, 0.03); c.fillStyle = '#e8c15a'; c.fillRect(-0.015, -0.215 - bob, 0.03, 0.04);
  // brazo y herramienta
  const ang = trabajando ? Math.sin(t * 11) * 0.95 - 0.5 : 0.35 + sw * 3;
  c.save(); c.translate(0.095, -0.35 - bob); c.rotate(ang);
  rr(c, -0.026, 0, 0.052, 0.14, 0.02); c.fillStyle = camisa; c.fill(); c.fillStyle = '#f4cba0'; c.beginPath(); c.arc(0, 0.15, 0.03, 0, 7); c.fill();
  if (trabajando) { c.fillStyle = '#7a4a21'; c.fillRect(-0.013, 0.1, 0.026, 0.26); c.beginPath(); c.moveTo(-0.08, 0.34); c.lineTo(0.08, 0.34); c.lineTo(0.07, 0.4); c.lineTo(-0.07, 0.4); c.closePath(); c.fillStyle = '#b9c1c9'; c.fill(); c.strokeStyle = borde; c.lineWidth = 0.008; c.stroke(); }
  c.restore();
  // cabeza
  c.beginPath(); c.arc(0, -0.47 - bob, 0.088, 0, 7); c.fillStyle = lg(c, -0.09, 0, 0.09, 0, [[0, '#ffdcb5'], [1, '#e9b48a']]); c.fill(); c.strokeStyle = borde; c.lineWidth = 0.008; c.stroke();
  c.beginPath(); c.arc(0, -0.485 - bob, 0.092, Math.PI * 0.95, Math.PI * 2.05); c.fillStyle = pelo; c.fill();
  if (gorro === 0) { c.beginPath(); c.ellipse(0, -0.53 - bob, 0.135, 0.04, 0, 0, 7); c.fillStyle = '#d6a73a'; c.fill(); c.strokeStyle = borde; c.stroke(); c.beginPath(); c.arc(0, -0.54 - bob, 0.08, Math.PI, 0); c.fillStyle = '#e8bc4a'; c.fill(); c.stroke(); c.fillStyle = '#a0301e'; c.fillRect(-0.08, -0.545 - bob, 0.16, 0.014); }
  else if (gorro === 1) { c.beginPath(); c.arc(0, -0.52 - bob, 0.098, Math.PI, 0); c.fillStyle = '#4a8a3a'; c.fill(); c.strokeStyle = borde; c.stroke(); c.beginPath(); c.ellipse(0.07, -0.515 - bob, 0.07, 0.02, 0, 0, 7); c.fillStyle = '#3a7a2e'; c.fill(); c.stroke(); }
  else { c.beginPath(); c.arc(0, -0.515 - bob, 0.1, Math.PI, 0); c.fillStyle = lg(c, -0.1, 0, 0.1, 0, [[0, '#d9dde2'], [1, '#8a949e']]); c.fill(); c.strokeStyle = borde; c.stroke(); c.fillStyle = '#6a737c'; c.fillRect(-0.108, -0.52 - bob, 0.216, 0.018); c.fillStyle = '#e8b13a'; c.fillRect(-0.012, -0.612 - bob, 0.024, 0.04); }
  c.strokeStyle = pelo; c.lineWidth = 0.012; c.beginPath(); c.moveTo(0.012, -0.495 - bob); c.lineTo(0.06, -0.5 - bob); c.stroke();
  c.fillStyle = '#2a1a0c'; c.beginPath(); c.arc(0.035, -0.47 - bob, 0.012, 0, 7); c.fill();
  c.beginPath(); c.arc(0.02, -0.44 - bob, 0.025, 0.3, Math.PI - 0.8); c.strokeStyle = '#a0523a'; c.lineWidth = 0.008; c.stroke();
  c.restore();
}
function shade(col) { const n = parseInt(col.slice(1), 16); const f = (v) => Math.max(0, Math.floor(v * 0.55)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
export function pinoNieve(c, x, y, s) {
  const r = rng(Math.floor(x * 131 + y * 17) % 997 + 3);
  { c.save(); c.translate(x + 0.16 * s, y + 0.04 * s); c.scale(1, 0.3); const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.5 * s); g.addColorStop(0, 'rgba(40,60,100,.3)'); g.addColorStop(1, 'rgba(40,60,100,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.5 * s, 0, 7); c.fill(); c.restore(); }
  c.beginPath(); c.moveTo(x - 0.075 * s, y + 0.01 * s); c.quadraticCurveTo(x - 0.04 * s, y - 0.06 * s, x - 0.04 * s, y - 0.3 * s); c.lineTo(x + 0.04 * s, y - 0.3 * s); c.quadraticCurveTo(x + 0.04 * s, y - 0.06 * s, x + 0.075 * s, y + 0.01 * s); c.closePath();
  c.fillStyle = lg(c, x - 0.08 * s, 0, x + 0.08 * s, 0, [[0, '#7a5230'], [0.55, '#4e3218'], [1, '#26160a']]); c.fill();
  const nv = (px, py, rad) => { const g = c.createRadialGradient(px - rad * 0.3, py - rad * 0.35, rad * 0.1, px, py, rad); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#eaf2fa'); g.addColorStop(1, '#a9bfd8'); c.beginPath(); c.arc(px, py, rad, 0, 7); c.fillStyle = g; c.fill(); };
  for (let i = 0; i < 4; i++) {
    const yy = y - 0.16 * s - i * 0.22 * s, w = (0.42 - i * 0.08) * s, h = 0.42 * s, pts = [], m = 7;
    for (let k = 0; k <= m; k++) { const t = k / m; pts.push([x - w + 2 * w * t, yy + 0.02 * s + Math.sin(t * Math.PI) * 0.05 * s + (k % 2 ? 0.035 * s : 0) * (0.6 + r() * 0.5)]); }
    if (i > 0) { c.beginPath(); c.ellipse(x + 0.02 * s, yy + 0.07 * s, w * 0.95, 0.075 * s, 0, 0, 7); c.fillStyle = 'rgba(5,30,28,.32)'; c.fill(); }
    const contorno = () => { c.beginPath(); c.moveTo(x - w, yy); c.lineTo(x, yy - h); c.lineTo(x + w, yy); for (let k = pts.length - 1; k >= 0; k--) c.lineTo(pts[k][0], pts[k][1]); c.closePath(); };
    contorno(); c.fillStyle = lg(c, x - w, 0, x + w, 0, [[0, '#4a9a78'], [0.4, '#2c7258'], [0.7, '#1c5442'], [1, '#0e3028']]); c.fill();
    c.save(); contorno(); c.clip(); c.beginPath(); c.moveTo(x, yy - h); c.lineTo(x + w, yy); c.lineTo(x + w, yy + 0.12 * s); c.lineTo(x + 0.02 * s, yy + 0.12 * s); c.closePath(); c.fillStyle = 'rgba(4,28,28,.3)'; c.fill(); c.restore();
    // nieve acumulada sobre las vertientes y borlas en el borde
    c.beginPath(); c.moveTo(x - w * 0.96, yy - 0.01 * s); c.lineTo(x, yy - h * 0.99); c.lineTo(x + w * 0.96, yy - 0.01 * s);
    for (let k = 0; k <= 8; k++) { const t = 1 - k / 8; c.lineTo(x - w * 0.96 + 2 * w * 0.96 * t, yy - 0.01 * s - (0.06 + 0.05 * Math.sin(k * 2.3 + i) + 0.04 * (k % 2)) * s * (0.7 + 0.5 * Math.sin(t * Math.PI))); }
    c.closePath(); c.fillStyle = lg(c, x - w, 0, x + w, 0, [[0, '#ffffff'], [0.55, '#eef4fa'], [1, '#aebfd6']]); c.fill();
    for (let k = 0; k <= 6; k++) { const t = k / 6, rad = (0.045 + r() * 0.03) * s; nv(x - w * 0.9 + 1.8 * w * t, yy + 0.02 * s + Math.sin(t * Math.PI) * 0.04 * s - rad * 0.3, rad); }
    contorno(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(14,40,40,.28)'; c.lineWidth = 0.012 * s; c.stroke();
  }
  nv(x, y - 0.16 * s - 3 * 0.22 * s - 0.4 * s, 0.05 * s);
}

// ---------- obstáculos de regiones 2 y 3 ----------
export function obsMaleza(c) {
  const r = rng(77); sombra(c, 0.04, 0.2, 0.5, 0.15, 0.35);
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 0.28; esfera(c, Math.cos(a) * d, 0.05 + Math.sin(a) * d * 0.6, 0.15 + r() * 0.08, '#8ab04a', '#4f7a28', '#243d12'); }
  c.strokeStyle = '#4a2f18'; c.lineWidth = 0.028; c.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = -3.0 + r() * 2.9, d = 0.2 + r() * 0.2; c.beginPath(); c.moveTo(Math.cos(a) * 0.05, 0.05); c.quadraticCurveTo(Math.cos(a) * d * 0.6, -0.12 + Math.sin(a) * 0.1, Math.cos(a) * d * 1.6, -0.1 + Math.sin(a) * d * 0.9); c.stroke(); }
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = r() * 0.36; c.beginPath(); c.moveTo(Math.cos(a) * d, Math.sin(a) * d * 0.5 - 0.05); c.lineTo(Math.cos(a) * d + 0.04, Math.sin(a) * d * 0.5 - 0.12); c.lineTo(Math.cos(a) * d + 0.07, Math.sin(a) * d * 0.5 - 0.04); c.fillStyle = '#e8dcbc'; c.fill(); }
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = r() * 0.3; esfera(c, Math.cos(a) * d, Math.sin(a) * d * 0.5 - 0.1, 0.04, '#ff8a8a', '#d02a3a', '#5a0a14'); }
}
export function obsBarricada(c) {
  sombra(c, 0.05, 0.22, 0.55, 0.14, 0.38);
  [[-0.42, 0.4], [-0.15, 0.55], [0.15, 0.5], [0.42, 0.4]].forEach(([x, h]) => { c.beginPath(); c.moveTo(x - 0.06, 0.2); c.lineTo(x - 0.06, 0.2 - h); c.lineTo(x, 0.2 - h - 0.1); c.lineTo(x + 0.06, 0.2 - h); c.lineTo(x + 0.06, 0.2); c.closePath(); c.fillStyle = lg(c, x - 0.06, 0, x + 0.06, 0, [[0, '#b98448'], [1, '#5a3a1a']]); c.fill(); c.strokeStyle = '#2a170a'; c.lineWidth = 0.018; c.stroke(); });
  [-0.12, 0.1].forEach((y, i) => { c.save(); c.translate(0, y - 0.05); c.rotate(i ? -0.06 : 0.05); rr(c, -0.55, -0.05, 1.1, 0.1, 0.02); c.fillStyle = lg(c, 0, -0.05, 0, 0.05, [[0, '#c48a4a'], [1, '#6e4724']]); c.fill(); c.strokeStyle = '#2a170a'; c.lineWidth = 0.016; c.stroke(); c.restore(); });
  c.strokeStyle = '#8a8a92'; c.lineWidth = 0.02; [-0.42, -0.15, 0.15, 0.42].forEach((x) => { c.beginPath(); c.arc(x, -0.1, 0.02, 0, 7); c.stroke(); });
}
export function obsHielo(c) {
  const r = rng(91); sombra(c, 0.04, 0.2, 0.5, 0.14, 0.3);
  [[0, 0, 0.32, 0.55], [-0.28, 0.1, 0.18, 0.32], [0.3, 0.08, 0.2, 0.4], [0.12, 0.14, 0.14, 0.22]].forEach(([x, y, w, h]) => {
    c.beginPath(); c.moveTo(x - w, y + 0.1); c.lineTo(x - w * 0.6, y - h * 0.5); c.lineTo(x - w * 0.1, y - h); c.lineTo(x + w * 0.5, y - h * 0.6); c.lineTo(x + w, y + 0.1); c.closePath();
    c.fillStyle = lg(c, x - w, y - h, x + w, y + 0.1, [[0, '#f4fdff'], [0.5, '#a6defa'], [1, '#4c97d4']]); c.fill(); c.strokeStyle = 'rgba(20,60,120,.6)'; c.lineWidth = 0.02; c.stroke();
    c.beginPath(); c.moveTo(x - w * 0.5, y - h * 0.4); c.lineTo(x - w * 0.1, y - h * 0.9); c.lineTo(x + w * 0.1, y - h * 0.2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill(); });
  for (let i = 0; i < 6; i++) { const x = (r() - 0.5) * 0.7, y = -0.2 - r() * 0.3; c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(x - 0.012, y - 0.04, 0.024, 0.08); c.fillRect(x - 0.04, y - 0.012, 0.08, 0.024); }
}

// ---------- puente de madera continuo (n casillas de largo); mask[i] = tramo i roto ----------
export function puenteLargo(c, n, mask) {
  const L = n + 0.5, r = rng(40 + n * 3 + mask.map((m) => (m ? 1 : 0)).join('').length), tramo = (x) => Math.max(0, Math.min(n - 1, Math.floor(x + L / 2 - 0.25)));
  { const g = c.createLinearGradient(0, -0.3, 0, 0.9); g.addColorStop(0, 'rgba(4,20,44,.38)'); g.addColorStop(1, 'rgba(4,20,44,0)'); c.save(); c.translate(0.03, 0.2); rr(c, -L / 2 + 0.2, -0.45, L - 0.4, 1.1, 0.2); c.fillStyle = g; c.fill(); c.restore(); }
  for (let i = 0; i <= Math.round(L * 1.3); i++) { const x = -L / 2 + 0.15 + i * (L - 0.3) / Math.round(L * 1.3); if (mask[tramo(x)] && r() < 0.5) continue; [-1, 1].forEach((sg) => { const py = sg * 0.62;
    c.beginPath(); c.ellipse(x, py + 0.2, 0.15, 0.05, 0, 0, 7); c.fillStyle = 'rgba(235,248,255,.28)'; c.fill();
    c.fillStyle = lg(c, x - 0.05, 0, x + 0.05, 0, [[0, '#6a4824'], [0.5, '#4a3018'], [1, '#1e1208']]); c.fillRect(x - 0.05, sg < 0 ? py - 0.05 : py - 0.2, 0.1, 0.35); }); }
  [-0.4, 0.4].forEach((y) => { c.fillStyle = lg(c, 0, y - 0.06, 0, y + 0.07, [[0, '#7a5430'], [1, '#2e1c0c']]); c.fillRect(-L / 2, y - 0.06, L, 0.13); });
  const np = Math.floor(L / 0.165), paso = L / np;
  for (let i = 0; i < np; i++) {
    const x = -L / 2 + (i + 0.5) * paso, rota = mask[tramo(x)];
    if (rota && (i % 3 !== 0)) { if (r() < 0.45) continue; }
    c.save(); c.translate(x, rota ? (r() - 0.5) * 0.08 : 0); c.rotate(rota ? (r() - 0.5) * 0.35 : (r() - 0.5) * 0.02);
    const w = paso * 0.92, h = rota ? 0.7 + r() * 0.25 : 0.92, t = r();
    c.fillStyle = 'rgba(0,12,28,.35)'; c.fillRect(-w / 2 + 0.02, -h / 2 + 0.03, w, h);
    c.fillStyle = lg(c, -w / 2, 0, w / 2, 0, [[0, t < 0.5 ? '#d2a468' : '#c49660'], [0.55, '#a87a44'], [1, '#7a5430']]); c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = lg(c, 0, h / 2 - 0.05, 0, h / 2, [[0, 'rgba(40,22,8,0)'], [1, 'rgba(40,22,8,.55)']]); c.fillRect(-w / 2, h / 2 - 0.05, w, 0.05);
    c.fillStyle = 'rgba(255,236,190,.22)'; c.fillRect(-w / 2, -h / 2, w * 0.35, h);
    c.fillStyle = 'rgba(40,22,8,.5)'; c.beginPath(); c.arc(0, -h / 2 + 0.05, 0.011, 0, 7); c.arc(0, h / 2 - 0.07, 0.011, 0, 7); c.fill(); c.restore();
  }
  [-1, 1].forEach((sg) => {
    const y = sg * 0.49;
    for (let i = 0; i <= Math.round(L * 2); i++) { const x = -L / 2 + 0.05 + i * (L - 0.1) / Math.round(L * 2), rota = mask[tramo(x)]; if (rota && r() < 0.55) continue; const alto = 0.22 + (rota ? -r() * 0.06 : 0);
      c.fillStyle = 'rgba(0,12,28,.3)'; c.fillRect(x - 0.025 + 0.04, y + 0.02, 0.06, 0.05);
      c.fillStyle = lg(c, x - 0.032, 0, x + 0.032, 0, [[0, '#c8975a'], [0.5, '#9a6c3a'], [1, '#583519']]); c.fillRect(x - 0.032, y - alto, 0.064, alto + 0.03);
      c.fillStyle = '#d6aa72'; c.fillRect(x - 0.036, y - alto - 0.015, 0.072, 0.02); }
    for (let t = 0; t < n; t++) { if (mask[t]) { c.save(); c.translate(-L / 2 + 0.25 + t + 0.5, y - 0.15); c.rotate(sg * 0.18); c.fillStyle = '#7a5428'; c.fillRect(-0.25, -0.025, 0.4, 0.05); c.restore(); continue; }
      const x0 = -L / 2 + 0.25 + t; c.fillStyle = 'rgba(0,12,28,.28)'; c.fillRect(x0 + 0.02, y - 0.07, 1.0, 0.05);
      c.fillStyle = lg(c, 0, y - 0.19, 0, y - 0.11, [[0, '#d9ad72'], [0.35, '#b88850'], [1, '#6a4622']]); c.fillRect(x0, y - 0.19, 1.0, 0.08); }
  });
}

// ---------- castillo v3: fortaleza de piedra con torreón, muralla, puerta y torres ----------
export function castillo(c, d) {
  const { x, y, w, h } = d, cx = x + w / 2, by = y + h * 0.99, W = w * 1.75, x0 = cx - W / 2;
  const PIEDRA = ['#d3c7a8', '#b8aa88', '#8c7d62'], PEDR2 = ['#d8ccae', '#c0b190', '#a0916f'];
  suave(c, cx, by + 0.05, W * 0.62, h * 0.17, 0.6);
  // terraza de piedra
  rr(c, x0 + W * 0.03, by - 0.2, W * 0.94, 0.26, 0.06); c.fillStyle = lg(c, 0, by - 0.2, 0, by + 0.06, [[0, '#a89a7c'], [1, '#6e6249']]); c.fill(); c.strokeStyle = 'rgba(40,30,18,.6)'; c.lineWidth = 0.02; c.stroke();
  const muro = (px, pw, top, bot) => { rr(c, px, top, pw, bot - top, 0.02); c.fillStyle = lg(c, px, 0, px + pw, 0, [[0, PEDR2[0]], [0.5, PEDR2[1]], [1, PEDR2[2]]]); c.fill(); piedras(c, px, top, pw, bot - top, px * 7 + 3, PIEDRA); c.strokeStyle = 'rgba(40,30,18,.65)'; c.lineWidth = 0.022; c.stroke(); };
  const almenas = (px, pw, top, n) => { const sp = pw / n; for (let i = 0; i < n; i++) { rr(c, px + i * sp + sp * 0.12, top - 0.14, sp * 0.62, 0.16, 0.01); c.fillStyle = lg(c, 0, top - 0.14, 0, top, [[0, '#e0d4b6'], [1, '#b0a07e']]); c.fill(); c.strokeStyle = 'rgba(40,30,18,.6)'; c.lineWidth = 0.014; c.stroke(); } };
  const cono = (px, pw, base, alto, col, bandera, seed) => {
    const r = rng(seed); c.beginPath(); c.moveTo(px - 0.1, base); c.lineTo(px + pw / 2, base - alto); c.lineTo(px + pw + 0.1, base); c.quadraticCurveTo(px + pw / 2, base + 0.1, px - 0.1, base); c.closePath();
    c.fillStyle = lg(c, px - 0.1, 0, px + pw + 0.1, 0, [[0, col[0]], [0.45, col[1]], [1, col[2]]]); c.fill(); c.save(); c.clip();
    for (let f = 1; f < 10; f++) { const yy = base - alto * f / 10; c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 0.012; for (let xx = px - 0.2; xx < px + pw + 0.2; xx += 0.1) { c.beginPath(); c.arc(xx + (f % 2 ? 0.05 : 0), yy, 0.05, 0, Math.PI); c.stroke(); } }
    c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.moveTo(px + pw / 2, base - alto); c.lineTo(px + pw * 0.3, base); c.lineTo(px - 0.1, base); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = 'rgba(25,10,5,.7)'; c.lineWidth = 0.022; c.beginPath(); c.moveTo(px - 0.1, base); c.lineTo(px + pw / 2, base - alto); c.lineTo(px + pw + 0.1, base); c.stroke();
    c.strokeStyle = '#3a2410'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(px + pw / 2, base - alto); c.lineTo(px + pw / 2, base - alto - 0.34); c.stroke();
    if (bandera) efectos.banderas.push({ x: px + pw / 2, y: base - alto - 0.32, len: 0.5, col: bandera });
  };
  const torre = (px, pw, top, col, bandera, altoCono, ventanas, seed) => {
    muro(px, pw, top, by - 0.05);
    c.fillStyle = lg(c, px, 0, px + pw, 0, [[0, 'rgba(0,0,0,.32)'], [0.25, 'rgba(255,255,255,.1)'], [0.6, 'rgba(0,0,0,0)'], [1, 'rgba(15,10,30,.42)']]); c.fillRect(px, top, pw, by - top - 0.05);
    almenas(px - 0.03, pw + 0.06, top, Math.max(3, Math.round(pw / 0.17))); rr(c, px - 0.04, top - 0.02, pw + 0.08, 0.07, 0.02); c.fillStyle = '#9a8c6c'; c.fill();
    cono(px, pw, top - 0.1, altoCono, col, bandera, seed);
    for (let i = 0; i < ventanas; i++) ventanaArco(c, px + pw / 2, top + 0.3 + i * (by - top - 0.7) / Math.max(1, ventanas - 1 || 1));
    rr(c, px - 0.03, by - 0.18, pw + 0.06, 0.15, 0.04); c.fillStyle = '#a69776'; c.fill(); c.strokeStyle = 'rgba(40,30,18,.55)'; c.lineWidth = 0.016; c.stroke();
  };
  // torreón trasero
  const kw = W * 0.24, kx = cx - kw / 2, ktop = by - h * 1.25;
  torre(kx, kw, ktop, ['#6f8fb5', '#41608c', '#263a5e'], '#c8553f', 0.9, 4, 11);
  // muralla
  const mt = by - h * 0.42; muro(x0 + W * 0.1, W * 0.8, mt, by - 0.05);
  const mur2 = c.createLinearGradient(0, mt, 0, by); mur2.addColorStop(0, 'rgba(0,0,0,.28)'); mur2.addColorStop(0.25, 'rgba(0,0,0,0)'); c.fillStyle = mur2; c.fillRect(x0 + W * 0.1, mt, W * 0.8, by - mt - 0.05);
  almenas(x0 + W * 0.1, W * 0.8, mt, 16);
  for (let i = 0; i < 7; i++) { const px = x0 + W * (0.17 + i * 0.11); if (Math.abs(px - cx) < W * 0.14) continue; c.fillStyle = 'rgba(30,22,14,.8)'; rr(c, px - 0.02, mt + 0.18, 0.04, 0.14, 0.015); c.fill(); }
  [0.16, 0.34, 0.66, 0.84].forEach((f) => { rr(c, x0 + W * f - 0.04, mt - 0.02, 0.08, by - mt - 0.1, 0.015); c.fillStyle = 'rgba(70,58,40,.45)'; c.fill(); });
  // torres laterales
  torre(x0 + W * 0.01, W * 0.19, by - h * 0.92, ['#c0705a', '#9a4632', '#62281a'], '#e8b84a', 0.62, 3, 21);
  torre(x0 + W * 0.8, W * 0.19, by - h * 0.92, ['#c0705a', '#9a4632', '#62281a'], '#e8b84a', 0.62, 3, 22);
  // garita de la puerta
  const gw = W * 0.3, gx = cx - gw / 2, gt = by - h * 0.6; muro(gx, gw, gt, by - 0.05);
  c.fillStyle = lg(c, gx, 0, gx + gw, 0, [[0, 'rgba(0,0,0,.2)'], [0.5, 'rgba(255,255,255,.08)'], [1, 'rgba(0,0,0,.3)']]); c.fillRect(gx, gt, gw, by - gt - 0.05); almenas(gx - 0.02, gw + 0.04, gt, 6);
  const pw = gw * 0.34, ph = h * 0.3; c.beginPath(); c.moveTo(cx - pw, by - 0.05); c.lineTo(cx - pw, by - ph); c.arc(cx, by - ph, pw, Math.PI, 0); c.lineTo(cx + pw, by - 0.05); c.closePath(); c.fillStyle = '#150e08'; c.fill();
  c.save(); c.clip(); c.fillStyle = lg(c, cx - pw, 0, cx + pw, 0, [[0, '#7c5226'], [0.5, '#9c6a32'], [1, '#5e3a1a']]); c.fillRect(cx - pw, by - ph - pw, pw * 2, ph + pw);
  c.strokeStyle = 'rgba(25,12,4,.6)'; c.lineWidth = 0.014; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(cx + i * pw / 5, by - ph - pw); c.lineTo(cx + i * pw / 5, by); c.stroke(); }
  c.strokeStyle = '#2e2e36'; c.lineWidth = 0.035; [0.18, 0.5, 0.82].forEach((f2) => { c.beginPath(); c.moveTo(cx - pw, by - ph * f2); c.lineTo(cx + pw, by - ph * f2); c.stroke(); }); c.beginPath(); c.moveTo(cx, by - ph - pw); c.lineTo(cx, by); c.stroke(); c.restore();
  c.beginPath(); c.moveTo(cx - pw, by - 0.05); c.lineTo(cx - pw, by - ph); c.arc(cx, by - ph, pw, Math.PI, 0); c.lineTo(cx + pw, by - 0.05); c.strokeStyle = '#4a3c26'; c.lineWidth = 0.06; c.stroke();
  c.beginPath(); c.arc(cx, by - ph, pw + 0.07, Math.PI, 0); c.strokeStyle = 'rgba(210,198,165,.9)'; c.lineWidth = 0.05; c.stroke();
  ventanaArco(c, cx, gt + 0.3); c.fillStyle = '#c8553f'; c.beginPath(); c.moveTo(cx - 0.16, gt + 0.62); c.lineTo(cx + 0.16, gt + 0.62); c.lineTo(cx + 0.16, gt + 0.9); c.lineTo(cx, gt + 0.82); c.lineTo(cx - 0.16, gt + 0.9); c.closePath(); c.fill(); c.strokeStyle = '#4a1a0a'; c.lineWidth = 0.015; c.stroke();
  [-1, 1].forEach((s) => { const tx = cx + s * (pw + 0.2), ty = by - ph * 0.7, gl = c.createRadialGradient(tx, ty, 0, tx, ty, 0.38); gl.addColorStop(0, 'rgba(255,190,70,.6)'); gl.addColorStop(1, 'rgba(255,190,70,0)'); c.fillStyle = gl; c.beginPath(); c.arc(tx, ty, 0.38, 0, 7); c.fill();
    c.fillStyle = '#5a3515'; c.fillRect(tx - 0.012, ty + 0.05, 0.024, 0.13); c.beginPath(); c.moveTo(tx, ty - 0.07); c.quadraticCurveTo(tx + 0.08, ty + 0.03, tx, ty + 0.1); c.quadraticCurveTo(tx - 0.08, ty + 0.03, tx, ty - 0.07); c.fillStyle = '#ffa31a'; c.fill(); });
  // hiedra y musgo
  const r = rng(77); for (let i = 0; i < 16; i++) { const px = x0 + W * (0.12 + r() * 0.76), py = by - 0.1 - r() * h * 0.3; esfera(c, px, py, 0.05 + r() * 0.05, '#7da04a', '#46692c', '#243d16'); }
}

// Muralla baja de piedra con almenas, vista en perspectiva oblicua (cara frontal, cara superior y torreón en el extremo)
export function muralla(c, x0, x1, y, torre = 1) {
  const H = 0.36, T = 0.16, L = x1 - x0, r = rng(Math.floor(x0 * 19 + y * 7));
  suave(c, (x0 + x1) / 2 + 0.1, y + 0.04, L * 0.55, 0.11, 0.5);
  // cara superior (hacia atrás-derecha) y cara frontal
  poly(c, [[x0, y - H], [x1, y - H], [x1 + 0.1, y - H - T * 0.5], [x0 + 0.1, y - H - T * 0.5]], lg(c, 0, y - H - T, 0, y - H, [[0, '#e6dcc4'], [1, '#c4b894']]), 'rgba(40,28,14,.7)', 0.018);
  poly(c, [[x0, y], [x1, y], [x1, y - H], [x0, y - H]], lg(c, 0, y - H, 0, y, [[0, '#cdbf9c'], [1, '#8c7e60']]), 'rgba(40,28,14,.75)', 0.022);
  piedras(c, x0, y - H, L, H, Math.floor(x0 * 7 + y), ['#d3c6a4', '#b9aa86', '#8f8164']);
  // almenas
  const n = Math.max(3, Math.round(L / 0.36)), aw = L / n * 0.55;
  for (let i = 0; i < n; i++) { const ax = x0 + (i + 0.22) * L / n; poly(c, [[ax, y - H], [ax + aw, y - H], [ax + aw, y - H - 0.12], [ax, y - H - 0.12]], lg(c, ax, 0, ax + aw, 0, [[0, '#dcd0b0'], [1, '#aa9c7a']]), 'rgba(40,28,14,.75)', 0.016); poly(c, [[ax + aw, y - H], [ax + aw + 0.07, y - H - 0.04], [ax + aw + 0.07, y - H - 0.16], [ax + aw, y - H - 0.12]], '#85775b', 'rgba(40,28,14,.7)', 0.012); }
  // torreón redondo en el extremo exterior
  if (torre) { const tx = torre > 0 ? x0 : x1, tw = 0.2; rr(c, tx - tw, y - H - 0.34, tw * 2, H + 0.34, 0.06); c.fillStyle = lg(c, tx - tw, 0, tx + tw, 0, [[0, '#e6dcc4'], [0.6, '#bfb08c'], [1, '#85775b']]); c.fill(); c.strokeStyle = 'rgba(40,28,14,.8)'; c.lineWidth = 0.022; c.stroke();
    piedras(c, tx - tw, y - H - 0.3, tw * 2, H + 0.3, 5, ['#d9ccb0', '#bcae8a', '#8c7e60']);
    poly(c, [[tx - tw - 0.05, y - H - 0.32], [tx, y - H - 0.62], [tx + tw + 0.05, y - H - 0.32]], lg(c, tx - tw, 0, tx + tw, 0, [[0, '#ff6a52'], [0.6, '#d93a2b'], [1, '#8f1f18']]), 'rgba(40,20,10,.85)', 0.022); }
  // hierba que abraza la base
  for (let i = 0; i < Math.round(L * 5); i++) mataHierba(c, x0 + r() * L, y - 0.02 + r() * 0.08, 0.8 + r() * 0.6, i + 9);
}

// Señales sobre un edificio en ruinas (tablones cruzados y martillo) y de mejora de la cabaña (cartel con flecha)
export function obsRuina(c) {
  suave(c, 0, 0.18, 0.5, 0.14, 0.4);
  c.save(); c.lineJoin = 'round';
  [[-0.35, 0.3], [0.35, -0.3]].forEach(([a, sg], i) => { c.save(); c.translate(0, 0.02); c.rotate(a * (i ? 1 : 1)); rr(c, -0.42, -0.06, 0.84, 0.12, 0.02); c.fillStyle = lg(c, 0, -0.06, 0, 0.06, [[0, '#c48a4a'], [1, '#7a4f25']]); c.fill(); c.strokeStyle = '#2f1a08'; c.lineWidth = 0.02; c.stroke(); c.restore(); });
  // martillo
  c.save(); c.translate(0.02, -0.02); c.rotate(-0.6); rr(c, -0.03, -0.3, 0.06, 0.52, 0.02); c.fillStyle = '#8a5a2b'; c.fill(); c.strokeStyle = '#2f1a08'; c.lineWidth = 0.02; c.stroke(); rr(c, -0.14, -0.36, 0.28, 0.12, 0.02); c.fillStyle = lg(c, 0, -0.36, 0, -0.24, [[0, '#d7dde2'], [1, '#7f8a95']]); c.fill(); c.stroke(); c.restore();
  c.restore();
}
export function obsMejora(c) {
  suave(c, 0, 0.2, 0.4, 0.12, 0.4);
  c.lineJoin = 'round'; rr(c, -0.04, -0.2, 0.08, 0.44, 0.02); c.fillStyle = '#7a4f25'; c.fill(); c.strokeStyle = '#2f1a08'; c.lineWidth = 0.02; c.stroke();
  rr(c, -0.3, -0.52, 0.6, 0.38, 0.06); c.fillStyle = lg(c, 0, -0.52, 0, -0.14, [[0, '#ffe27a'], [1, '#e0a020']]); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(0, -0.46); c.lineTo(-0.16, -0.3); c.lineTo(-0.06, -0.3); c.lineTo(-0.06, -0.2); c.lineTo(0.06, -0.2); c.lineTo(0.06, -0.3); c.lineTo(0.16, -0.3); c.closePath(); c.fillStyle = '#3a8a2a'; c.fill(); c.strokeStyle = '#1c4a14'; c.lineWidth = 0.02; c.stroke();
}

// Ramillete de flores silvestres que se recoge para un objetivo
export function pilaFlor(c, n) {
  suave(c, 0, 0.16, 0.3, 0.09, 0.35);
  [[-0.17, 0.02, '#ff6a8a'], [0.15, 0.0, '#ffd23f'], [0, -0.12, '#b98aff'], [-0.02, 0.1, '#ff9a4a']].forEach(([x, y, col]) => {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x * 0.6, 0.2); c.strokeStyle = '#2f7a24'; c.lineWidth = 0.035; c.stroke();
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.beginPath(); c.arc(x + Math.cos(a) * 0.065, y + Math.sin(a) * 0.065, 0.055, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(60,30,40,.6)'; c.lineWidth = 0.014; c.stroke(); }
    c.beginPath(); c.arc(x, y, 0.04, 0, 7); c.fillStyle = '#fff4b0'; c.fill(); });
}

// ---- Detalles propios de cada región (calabazas, muñecos de nieve, setas luminosas, lava...) ----
const sombraP = (c, x, y, r) => { c.beginPath(); c.ellipse(x, y + r * 0.1, r, r * 0.3, 0, 0, 7); c.fillStyle = 'rgba(10,20,10,.3)'; c.fill(); };
export function calabaza(c, x, y, s) {
  sombraP(c, x, y, 0.2 * s); c.lineJoin = 'round';
  [[-0.1, '#e07a1a'], [0.1, '#e07a1a'], [0, '#f08a24']].forEach(([dx, col]) => { c.beginPath(); c.ellipse(x + dx * s, y - 0.1 * s, 0.14 * s, 0.12 * s, 0, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = '#6a3008'; c.lineWidth = 0.02; c.stroke(); });
  c.beginPath(); c.moveTo(x, y - 0.22 * s); c.lineTo(x + 0.02 * s, y - 0.3 * s); c.strokeStyle = '#3a6a1a'; c.lineWidth = 0.035; c.stroke();
}
export function hojas(c, x, y, s) {
  sombraP(c, x, y, 0.3 * s); ['#d9701a', '#e9a21e', '#b8451a', '#c9a020'].forEach((col, i) => { for (let k = 0; k < 5; k++) { const a = i * 1.7 + k * 1.3; c.beginPath(); c.ellipse(x + Math.cos(a) * 0.2 * s, y - 0.03 * s + Math.sin(a) * 0.07 * s, 0.07 * s, 0.035 * s, a, 0, 7); c.fillStyle = col; c.fill(); } });
}
export function seta(c, x, y, s, brillo) {
  if (brillo) { const g = c.createRadialGradient(x, y - 0.1 * s, 0, x, y - 0.1 * s, 0.55 * s); g.addColorStop(0, 'rgba(160,255,230,.55)'); g.addColorStop(1, 'rgba(160,255,230,0)'); c.fillStyle = g; c.fillRect(x - 0.6 * s, y - 0.7 * s, 1.2 * s, 1.2 * s); }
  sombraP(c, x, y, 0.15 * s); c.lineJoin = 'round'; c.lineWidth = 0.02; c.strokeStyle = brillo ? '#0a5a5a' : '#5a1a1a';
  c.fillStyle = '#f2ead2'; c.fillRect(x - 0.03 * s, y - 0.15 * s, 0.06 * s, 0.15 * s); c.beginPath(); c.ellipse(x, y - 0.17 * s, 0.14 * s, 0.1 * s, 0, Math.PI, 0); c.closePath(); c.fillStyle = brillo ? '#4de0c8' : '#d33a2a'; c.fill(); c.stroke();
  c.fillStyle = brillo ? '#d9fff6' : '#fff'; [[-0.06, -0.2], [0.05, -0.22], [0, -0.26]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx * s, y + dy * s, 0.02 * s, 0, 7); c.fill(); });
}
export function muneco(c, x, y, s) {
  sombraP(c, x, y, 0.2 * s); c.lineWidth = 0.02; c.strokeStyle = '#7a8fa8'; c.fillStyle = '#fff';
  [[0, -0.1, 0.17], [0, -0.3, 0.12], [0, -0.45, 0.09]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); c.fill(); c.stroke(); });
  c.fillStyle = '#e07a1a'; c.beginPath(); c.moveTo(x, y - 0.45 * s); c.lineTo(x + 0.13 * s, y - 0.43 * s); c.lineTo(x, y - 0.41 * s); c.fill();
  c.fillStyle = '#222'; [[-0.03, -0.47], [0.03, -0.47]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx * s, y + dy * s, 0.012 * s, 0, 7); c.fill(); });
  c.fillStyle = '#c0392b'; c.fillRect(x - 0.1 * s, y - 0.37 * s, 0.2 * s, 0.04 * s); c.fillStyle = '#222'; c.fillRect(x - 0.08 * s, y - 0.58 * s, 0.16 * s, 0.07 * s); c.fillRect(x - 0.11 * s, y - 0.52 * s, 0.22 * s, 0.015 * s);
  c.strokeStyle = '#5a3a1c'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(x - 0.12 * s, y - 0.3 * s); c.lineTo(x - 0.28 * s, y - 0.4 * s); c.moveTo(x + 0.12 * s, y - 0.3 * s); c.lineTo(x + 0.28 * s, y - 0.4 * s); c.stroke();
}
export function cristal(c, x, y, s, col = '#9ad8ff') {
  sombraP(c, x, y, 0.2 * s); c.lineJoin = 'round'; c.lineWidth = 0.02; c.strokeStyle = 'rgba(30,50,90,.8)';
  [[-0.1, 0.3, 0.1], [0.09, 0.4, 0.11], [0, 0.22, 0.08]].forEach(([dx, h, w], i) => { const bx = x + dx * s; c.beginPath(); c.moveTo(bx - w * s, y); c.lineTo(bx - w * 0.5 * s, y - h * s); c.lineTo(bx + w * 0.2 * s, y - (h + 0.07) * s); c.lineTo(bx + w * s, y - 0.02 * s); c.closePath(); const g = c.createLinearGradient(bx - w * s, y - h * s, bx + w * s, y); g.addColorStop(0, '#f4fbff'); g.addColorStop(0.5, col); g.addColorStop(1, '#4a88c8'); c.fillStyle = g; c.fill(); c.stroke(); });
}
export function lava(c, x, y, s) {
  c.beginPath(); c.ellipse(x, y, 0.45 * s, 0.2 * s, 0, 0, 7); c.fillStyle = '#2a1008'; c.fill();
  const g = c.createRadialGradient(x, y, 0, x, y, 0.4 * s); g.addColorStop(0, '#ffe27a'); g.addColorStop(0.45, '#ff8a1a'); g.addColorStop(1, '#c2300a'); c.beginPath(); c.ellipse(x, y, 0.37 * s, 0.15 * s, 0, 0, 7); c.fillStyle = g; c.fill();
  const h = c.createRadialGradient(x, y, 0.2 * s, x, y, 0.9 * s); h.addColorStop(0, 'rgba(255,120,30,.28)'); h.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = h; c.fillRect(x - s, y - 0.6 * s, 2 * s, 1.2 * s);
}
export function troncoQuemado(c, x, y, s) {
  sombraP(c, x, y, 0.22 * s); c.lineJoin = 'round'; c.lineWidth = 0.025; c.strokeStyle = '#0c0806'; c.fillStyle = '#2a211c';
  c.beginPath(); c.moveTo(x - 0.1 * s, y); c.lineTo(x - 0.08 * s, y - 0.35 * s); c.lineTo(x - 0.03 * s, y - 0.28 * s); c.lineTo(x + 0.03 * s, y - 0.42 * s); c.lineTo(x + 0.1 * s, y - 0.3 * s); c.lineTo(x + 0.12 * s, y); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ff7a1a'; [[-0.04, -0.12], [0.05, -0.2]].forEach(([dx, dy]) => { c.beginPath(); c.arc(x + dx * s, y + dy * s, 0.018 * s, 0, 7); c.fill(); });
}
export function florGrande(c, x, y, s, col) {
  sombraP(c, x, y, 0.15 * s); c.strokeStyle = '#2f7a24'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 0.3 * s); c.stroke();
  for (let i = 0; i < 6; i++) { const a = i * 1.047; c.beginPath(); c.ellipse(x + Math.cos(a) * 0.08 * s, y - 0.3 * s + Math.sin(a) * 0.08 * s, 0.065 * s, 0.045 * s, a, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(60,20,40,.5)'; c.lineWidth = 0.012; c.stroke(); }
  c.beginPath(); c.arc(x, y - 0.3 * s, 0.045 * s, 0, 7); c.fillStyle = '#ffd23f'; c.fill();
}


// ---------- Huerto nuevo (único modelo de cultivo) ----------
// Bancal bajo con borde de tablas, montículos sombreados y plantas con volumen. o = { x, y, w, h, tipo: 'hortaliza' | 'trigo' } (x, y = centro)
export function huerto3d(c, o, nieve) {
  const w = o.w, h = o.h, t = 0.06, B = 0.08, trigo = o.tipo === 'trigo', r = rng(Math.floor(o.x * 97 + o.y * 41) + 7);
  c.save(); c.translate(o.x, o.y);
  // sombra proyectada suave (abajo-derecha)
  { c.save(); c.translate(0.07, h / 2 + 0.05); c.scale(1, 0.22); const g = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.7); g.addColorStop(0, 'rgba(10,20,6,.42)'); g.addColorStop(1, 'rgba(10,20,6,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, w * 0.7, 0, 7); c.fill(); c.restore(); }
  const madera = (x0, y0, ww, hh, vert) => { const g = vert ? lg(c, x0, 0, x0 + ww, 0, [[0, '#b98a50'], [1, '#6a4422']]) : lg(c, 0, y0, 0, y0 + hh, [[0, nieve ? '#eef2f6' : '#c79a5c'], [0.18, nieve ? '#d4dde6' : '#a87a42'], [1, nieve ? '#8e99a6' : '#4e3216']]); c.fillStyle = g; c.fillRect(x0, y0, ww, hh); };
  // tablas trasera y laterales (la trasera queda detrás de las plantas)
  madera(-w / 2 - t, -h / 2 - t - B, w + 2 * t, t + B, false);
  madera(-w / 2 - t, -h / 2 - B, t, h + B, true); madera(w / 2, -h / 2 - B, t, h + B, true);
  // tierra
  { const g = lg(c, 0, -h / 2, 0, h / 2, [[0, nieve ? '#4a3622' : '#4a3118'], [1, nieve ? '#6e5238' : '#6b4a28']]); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); }
  // sombra de la tabla trasera sobre la tierra
  { const g = lg(c, 0, -h / 2, 0, -h / 2 + 0.16, [[0, 'rgba(0,0,0,.4)'], [1, 'rgba(0,0,0,0)']]); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, 0.16); }
  const filas = Math.max(3, Math.round(h / 0.3)), ah = h / filas, cols = Math.max(3, Math.floor(w / 0.24));
  c.save(); c.beginPath(); c.rect(-w / 2, -h / 2, w, h); c.clip();
  for (let k = 0; k < filas; k++) { const y = -h / 2 + (k + 0.5) * ah, mh = ah * 0.66;
    // caballón: cilindro tumbado, luz arriba y sombra abajo, con la sombra proyectada delante
    c.fillStyle = 'rgba(15,8,0,.42)'; c.beginPath(); c.ellipse(0, y + mh * 0.5 + 0.015, w * 0.52, 0.03, 0, 0, 7); c.fill();
    const g = lg(c, 0, y - mh / 2, 0, y + mh / 2, [[0, nieve ? '#ffffff' : '#a67d4a'], [0.5, nieve ? '#eaf0f6' : '#7d5732'], [1, nieve ? '#aebccb' : '#3e2812']]); c.fillStyle = g; rr(c, -w / 2 + 0.06, y - mh / 2, w - 0.12, mh * 0.9, mh / 2); c.fill();
    if (nieve) continue;
    for (let i = 0; i < cols; i++) { const x = -w / 2 + (i + 0.5) * w / cols + (r() - 0.5) * 0.03, yb = y - mh * 0.15;
      if (trigo) { const alt = 0.17 + r() * 0.05; c.fillStyle = 'rgba(10,6,0,.28)'; c.beginPath(); c.ellipse(x + 0.03, yb + 0.03, 0.07, 0.025, 0, 0, 7); c.fill();
        for (let q = -1; q <= 1; q++) { const tx = x + q * 0.035 + (r() - 0.5) * 0.015, tl = alt * (0.85 + r() * 0.3); c.fillStyle = lg(c, tx, yb, tx, yb - tl, [[0, '#8a9a38'], [1, '#c9a838']]); c.beginPath(); c.moveTo(tx - 0.012, yb); c.lineTo(tx + 0.012, yb); c.lineTo(tx + 0.006, yb - tl); c.lineTo(tx - 0.006, yb - tl); c.closePath(); c.fill(); c.beginPath(); c.ellipse(tx, yb - tl, 0.017, 0.04, (q * 0.15), 0, 7); c.fillStyle = k % 2 ? '#e6c85a' : '#dcb948'; c.fill(); } }
      else if ((k + i) % 5 === 4) { // tomatera: mata verde con frutos y tutor
        c.fillStyle = 'rgba(10,6,0,.3)'; c.beginPath(); c.ellipse(x + 0.04, yb + 0.03, 0.09, 0.03, 0, 0, 7); c.fill(); c.fillStyle = '#6a4a26'; c.fillRect(x - 0.008, yb - 0.26, 0.016, 0.28);
        esfera(c, x, yb - 0.12, 0.085, '#9fd460', '#3f8a2c', '#1c4a14'); esfera(c, x + 0.04, yb - 0.18, 0.06, '#b0dc70', '#4a982e', '#1c4a14'); [[-0.05, -0.1], [0.05, -0.14], [0.01, -0.06]].forEach(([dx, dy]) => esfera(c, x + dx, yb + dy, 0.028, '#ff8a6a', '#d8321e', '#7a1408')); }
      else { const rad = 0.062 + r() * 0.018, pal = (k + i) % 3 === 0 ? ['#d6f0a0', '#8cc84a', '#2e6a22'] : (k + i) % 3 === 1 ? ['#c0e486', '#62ae38', '#27581c'] : ['#e2b0b8', '#b04e60', '#5a1f2c'];
        c.fillStyle = 'rgba(10,6,0,.34)'; c.beginPath(); c.ellipse(x + 0.04, yb + 0.02, rad * 1.1, rad * 0.45, 0, 0, 7); c.fill();
        esfera(c, x, yb - rad * 0.7, rad, ...pal); esfera(c, x - rad * 0.35, yb - rad * 1.05, rad * 0.55, pal[0], pal[1], pal[2]); } }
  }
  c.restore();
  // luz general sobre la tierra
  { const g = lg(c, -w / 2, -h / 2, w / 2, h / 2, [[0, 'rgba(255,235,180,.14)'], [1, 'rgba(0,0,0,.14)']]); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h); }
  // tabla delantera con canto iluminado, clavos y sombra de contacto
  madera(-w / 2 - t, h / 2 - 0.02, w + 2 * t, B + t + 0.02, false);
  c.fillStyle = 'rgba(255,240,200,.35)'; c.fillRect(-w / 2 - t, h / 2 - 0.02, w + 2 * t, 0.012);
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-w / 2 - t, h / 2 + B + t - 0.015, w + 2 * t, 0.015);
  for (const px of [-w / 2 - t / 2, w / 2 + t / 2]) { c.beginPath(); c.arc(px, h / 2 + 0.05, 0.01, 0, 7); c.fillStyle = '#2a1a08'; c.fill(); }
  // matas y piedrecitas en las esquinas para fundirlo con el suelo
  for (let i = 0; i < 9; i++) { const sx = i % 2 ? 1 : -1, px = sx * (w / 2 + t + 0.02 + r() * 0.12) * (i < 5 ? 1 : 0.2) + (i >= 5 ? (r() - 0.5) * w : 0), py = h / 2 + 0.06 + r() * 0.1 + (i < 5 ? -h * r() : 0); mataHierba(c, px, py, 1 + r() * 0.5, i + 5); }
  c.restore();
}
export function espantapajaros(c, x, y) {
  c.save(); c.translate(x, y); c.fillStyle = 'rgba(10,20,6,.3)'; c.beginPath(); c.ellipse(0.08, 0.02, 0.2, 0.05, 0, 0, 7); c.fill();
  c.fillStyle = lg(c, -0.02, 0, 0.02, 0, [[0, '#8a5a2a'], [1, '#4a2c12']]); c.fillRect(-0.022, -0.62, 0.044, 0.64); c.fillRect(-0.26, -0.45, 0.52, 0.04);
  c.beginPath(); c.moveTo(-0.17, -0.44); c.lineTo(0.17, -0.44); c.lineTo(0.11, -0.2); c.lineTo(-0.11, -0.2); c.closePath(); c.fillStyle = lg(c, -0.17, 0, 0.17, 0, [[0, '#d0583a'], [1, '#8a2a1a']]); c.fill();
  esfera(c, 0, -0.56, 0.085, '#f2d9a0', '#d2ac66', '#8a6a34'); c.beginPath(); c.moveTo(-0.13, -0.6); c.lineTo(0.13, -0.6); c.lineTo(0.06, -0.78); c.lineTo(-0.06, -0.78); c.closePath(); c.fillStyle = '#5a3a1c'; c.fill(); c.fillRect(-0.15, -0.62, 0.3, 0.03);
  c.restore();
}
export function pacas(c, x, y, n = 2) {
  for (let i = 0; i < n; i++) { const px = x + i * 0.3, py = y - i * 0.1; c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(px + 0.04, py + 0.1, 0.19, 0.06, 0, 0, 7); c.fill();
    esfera(c, px, py, 0.15, '#fbe58a', '#e0b838', '#8a6a1e'); c.strokeStyle = 'rgba(120,80,20,.35)'; c.lineWidth = 0.012; c.beginPath(); c.ellipse(px, py, 0.15, 0.15, 0, 0.4, 2.7); c.stroke(); }
}

// Valla de madera con volumen: postes con tapa y sombra, dos travesaños con luz arriba y sombra abajo, y sombra suave en el suelo.
export function valla(c, x0, x1, y) {
  const lon = x1 - x0; if (lon <= 0.05) return;
  c.fillStyle = 'rgba(10,22,6,.26)'; c.fillRect(x0 + 0.03, y + 0.01, lon, 0.05);
  const rail = (yy) => { c.fillStyle = lg(c, 0, yy - 0.025, 0, yy + 0.025, [[0, '#d2a56a'], [0.4, '#a87a42'], [1, '#5e3e1e']]); c.fillRect(x0, yy - 0.025, lon, 0.05); c.fillStyle = 'rgba(255,238,200,.3)'; c.fillRect(x0, yy - 0.025, lon, 0.008); };
  rail(y - 0.12); rail(y - 0.24);
  for (let x = x0; x <= x1 + 0.01; x += 0.24) { c.fillStyle = 'rgba(10,22,6,.28)'; c.fillRect(x - 0.02 + 0.035, y - 0.02, 0.055, 0.045);
    c.fillStyle = lg(c, x - 0.03, 0, x + 0.03, 0, [[0, '#c8975a'], [0.5, '#8e6234'], [1, '#4a2e14']]); c.fillRect(x - 0.03, y - 0.34, 0.06, 0.37);
    c.beginPath(); c.moveTo(x - 0.034, y - 0.34); c.lineTo(x, y - 0.38); c.lineTo(x + 0.034, y - 0.34); c.closePath(); c.fillStyle = '#d8ae78'; c.fill(); }
}
