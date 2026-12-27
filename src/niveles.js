import { rng, clamp } from './util.js';
import MAPAS from './mapas.js';
// Definición de niveles y construcción del mapa lógico. Coordenadas en casillas (x,y).
// terreno: p=pasto/bosque  a=agua  r=arena  c=camino  u=puente (sobre agua)
export const DEF_OBSTACULOS = {
  arbol:       { nombre: 'Tronco caído',    coste: { comida: 1 },              tiempo: 2.2, da: { madera: 2 }, puntos: 40 },
  roca:        { nombre: 'Roca grande',     coste: { comida: 1 },              tiempo: 2.6, da: { piedra: 2 }, puntos: 50 },
  camino_roto: { nombre: 'Camino roto',     coste: { comida: 1, piedra: 2 },   tiempo: 3.0, da: {}, puntos: 120, objetivo: 'camino' },
  puente_roto: { nombre: 'Puente roto',     coste: { comida: 1, madera: 3 },   tiempo: 3.2, da: {}, puntos: 150, objetivo: 'puente' },
  maleza:      { nombre: 'Maleza espinosa', coste: { comida: 1 },              tiempo: 2.0, da: { madera: 1 }, puntos: 45 },
  barricada:   { nombre: 'Barricada',       coste: { madera: 2 },              tiempo: 2.8, da: { piedra: 1 }, puntos: 70 },
  edificio_roto: { nombre: 'Edificio en ruinas', coste: { madera: 2 }, tiempo: 3.4, da: {}, puntos: 100 },
  mejora_casa: { nombre: 'Mejorar la cabaña', coste: { madera: 2, piedra: 1 }, tiempo: 4.0, da: {}, puntos: 150 },
  hielo:       { nombre: 'Bloque de hielo', coste: { piedra: 1, comida: 1 },   tiempo: 3.2, da: { madera: 2 }, puntos: 80 },
};
export const NOMBRES_REC = { comida: 'Comida', madera: 'Madera', piedra: 'Piedra', oro: 'Oro' };

export const NIVELES = [{
  id: '1.1', nombre: 'El camino del puerto', cols: 30, rows: 18, tiempo: 150, trabajadores: 2,
  inicio: [2, 16], recursos: { comida: 6, madera: 0, piedra: 0, oro: 0 },
  rio: [13, 14, 14, 15, 15, 14, 14, 13, 13, 13, 14, 14, 15, 15, 14, 14, 13, 13],
  caminos: [
    [[2, 16], [2, 12], [8, 12], [8, 9], [12, 9]], [[15, 9], [22, 9], [22, 4], [27, 4]],
    [[5, 12], [5, 6], [10, 6]], [[8, 12], [8, 15], [12, 15]], [[18, 9], [18, 14], [24, 14]], [[22, 7], [26, 7]],
  ],
  obstaculos: [
    ['arbol', 4, 12], ['camino_roto', 8, 10], ['puente_roto', 13, 9], ['puente_roto', 14, 9],
    ['camino_roto', 20, 9], ['arbol', 22, 5], ['camino_roto', 24, 4], ['roca', 26, 4], ['roca', 20, 14],
  ],
  pilas: [
    ['madera', 5, 9, 2], ['madera', 5, 7, 2], ['oro', 10, 6, 1], ['piedra', 9, 15, 2], ['piedra', 10, 15, 2], ['oro', 12, 15, 2],
    ['comida', 18, 13, 3], ['oro', 18, 11, 1], ['piedra', 22, 14, 2], ['madera', 24, 7, 2], ['oro', 26, 7, 2],
  ],
  productores: [
    { tipo: 'granja', x: 3, y: 14, w: 2, h: 2, sale: [2, 14], recurso: 'comida', cada: 14, cant: 2, max: 6 },
    { tipo: 'aserradero', x: 7, y: 4, w: 2, h: 2, sale: [7, 6], recurso: 'madera', cada: 18, cant: 2, max: 6 },
    { tipo: 'cantera', x: 10, y: 16, w: 2, h: 2, sale: [11, 15], recurso: 'piedra', cada: 20, cant: 2, max: 6 },
    { tipo: 'mina', x: 25, y: 14, w: 2, h: 2, sale: [24, 14], recurso: 'oro', cada: 22, cant: 1, max: 4 },
  ],
  decorados: [
    { tipo: 'casa', x: 6, y: 9, w: 2, h: 2, teja: 'paja' }, { tipo: 'casa', x: 16, y: 11, w: 2, h: 2, teja: 'roja' },
    { tipo: 'casa', x: 19, y: 6, w: 2, h: 2, teja: 'paja' }, { tipo: 'casa', x: 3, y: 9, w: 2, h: 2, teja: 'roja' },
  ],
  castillo: { x: 26, y: 1, w: 3, h: 3 },
  objetivos: [{ tipo: 'camino', texto: 'Reparar tramos de camino' }, { tipo: 'puente', texto: 'Reparar puentes' }, { tipo: 'oro', n: 5, texto: 'Reunir oro' }],
  estrellas: { plata: 0.25, oro: 0.45 }, tema: 'primavera',
}];

// Celdas de agua (puede salirse del mapa para que el agua llegue al borde). Compatible con def.rio (río vertical de 2 casillas).
export function aguaDe(def) {
  if (def.agua) return def.agua;
  const a = []; def.rio.forEach((c, y) => { a.push([c, y], [c + 1, y]); });
  for (let k = 1; k <= 4; k++) { const c0 = def.rio[0], c1 = def.rio[def.rio.length - 1]; a.push([c0, -k], [c0 + 1, -k], [c1, def.rows - 1 + k], [c1 + 1, def.rows - 1 + k]); }
  return a;
}

// ---------- geometría del agua: ríos como curvas suaves de ancho variable, lagos como manchas orgánicas ----------
export function muestrearRio(pts, paso = 0.12) {
  const P = pts, out = [], n = P.length; let s = 0, px = null, py = null;
  for (let i = 0; i < n - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n - 1, i + 2)], L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.max(2, Math.ceil(L / paso));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      const x = f(p0[0], p1[0], p2[0], p3[0]), y = f(p0[1], p1[1], p2[1], p3[1]), w = Math.max(1.2, f(p0[2], p1[2], p2[2], p3[2]));
      if (px !== null) s += Math.hypot(x - px, y - py); px = x; py = y; out.push({ x, y, w, s }); }
  }
  out.push({ x: P[n - 1][0], y: P[n - 1][1], w: P[n - 1][2], s: s + 0.1 });
  for (let i = 0; i < out.length; i++) { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.y - a.y) || 1; out[i].tx = (b.x - a.x) / L; out[i].ty = (b.y - a.y) / L; out[i].nx = -out[i].ty; out[i].ny = out[i].tx; }
  return out;
}
export function radialLago(l, a) { return 1 + Math.sin(a * 3 + l.ph) * 0.11 + Math.sin(a * 5 + l.ph2) * 0.07 + Math.sin(a * 2 + l.ph * 2) * 0.08; }
export function dentroLago(l, x, y, margen = 0) {
  const ca = Math.cos(l.ang), sa = Math.sin(l.ang), dx = x - l.x, dy = y - l.y, u = dx * ca + dy * sa, v = -dx * sa + dy * ca, a = Math.atan2(v / l.ry, u / l.rx);
  return Math.hypot(u / (l.rx + margen), v / (l.ry + margen)) < radialLago(l, a);
}
export function vecAgua(def) {
  const rios = def.rios || []; let r2 = rios;
  if (!rios.length && def.rio) r2 = [{ pts: [[def.rio[0] + 1, -4, 2], ...def.rio.map((c, y) => [c + 1, y + 0.5, 2]), [def.rio[def.rio.length - 1] + 1, def.rows + 4, 2]] }];
  return { rios: r2, lagos: def.lagos || [] };
}
function crearRio(r, cols, rows) {
  const t = r(); let a, b;
  if (t < 0.34) { a = [5 + r() * 20, -3]; b = [5 + r() * 20, rows + 3]; }
  else if (t < 0.68) { a = [-3, 3 + r() * 12]; b = [cols + 3, 3 + r() * 12]; }
  else { const h = r() < 0.5, v = r() < 0.5, A = [-3, 5 + r() * 6], B = [9 + r() * 7, -3]; a = [h ? cols - A[0] : A[0], v ? rows - A[1] : A[1]]; b = [h ? cols - B[0] : B[0], v ? rows - B[1] : B[1]]; }
  if (r() < 0.5) [a, b] = [b, a];
  const n = 3 + Math.floor(r() * 3), L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, pts = [[a[0], a[1], 2.4 + r() * 1.2]]; let sg = r() < 0.5 ? 1 : -1;
  for (let i = 1; i <= n; i++) { const tt = i / (n + 1) + (r() - 0.5) * 0.08, off = sg * (1.6 + r() * 4.2) * (0.6 + 0.4 * Math.sin(tt * Math.PI)); sg = r() < 0.7 ? -sg : sg;
    pts.push([clamp(a[0] + ux * L * tt - uy * off, 1.5, cols - 1.5), clamp(a[1] + uy * L * tt + ux * off, 1.5, rows - 1.5), 1.9 + r() * 2.1]); }
  pts.push([b[0], b[1], 2.4 + r() * 1.2]);
  // tramos de entrada/salida más largos para que el río nazca fuera del mapa
  const ext = (p, q) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [p[0] + (p[0] - q[0]) / l * 3, p[1] + (p[1] - q[1]) / l * 3, p[2]]; };
  pts.unshift(ext(pts[0], pts[1])); pts.push(ext(pts[pts.length - 1], pts[pts.length - 2]));
  return { pts };
}
function celdasRio(rio, cols, rows) {
  const set = new Set(); muestrearRio(rio.pts, 0.15).forEach((q) => { const h = q.w / 2, x0 = Math.max(0, Math.floor(q.x - h - 1)), x1 = Math.min(cols - 1, Math.ceil(q.x + h + 1)), y0 = Math.max(0, Math.floor(q.y - h - 1)), y1 = Math.min(rows - 1, Math.ceil(q.y + h + 1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y) < h) set.add(x + ',' + y); });
  return set;
}

// Lagos, estanques y mares decorativos en los huecos libres.
export function decorarAgua(d, r) {
  const C = d.cols, R = d.rows, agua = [...aguaDe(d)], hay = new Set(agua.map((a) => a.join(',')));
  const bloq = new Set(), marcar = (x0, y0, w, h, m) => { for (let y = y0 - m; y < y0 + h + m; y++) for (let x = x0 - m; x < x0 + w + m; x++) bloq.add(x + ',' + y); };
  d.caminos.forEach((pl) => { for (let i = 0; i < pl.length - 1; i++) { const [x0, y0] = pl[i], [x1, y1] = pl[i + 1]; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) marcar(x, y, 1, 1, 2); } });
  [...d.productores, ...d.decorados].forEach((e) => marcar(e.x, e.y, e.w, e.h, 2)); marcar(d.castillo.x - 1, d.castillo.y - 1, d.castillo.w + 2, d.castillo.h + 2, 2); marcar(d.inicio[0], d.inicio[1], 1, 1, 2);
  const lagos = [...(d.lagos || [])];
  const libreBlob = (l, mg) => { for (let y = Math.floor(l.y - l.ry - mg - 2); y <= Math.ceil(l.y + l.ry + mg + 2); y++) for (let x = Math.floor(l.x - l.rx - mg - 2); x <= Math.ceil(l.x + l.rx + mg + 2); x++) { if (!dentroLago(l, x + 0.5, y + 0.5, mg)) continue; if (x >= 0 && y >= 0 && x < C && y < R && (bloq.has(x + ',' + y) || hay.has(x + ',' + y))) return false; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (hay.has((x + i) + ',' + (y + j))) return false; } return true; };
  const poner = (l) => { lagos.push(l); for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (dentroLago(l, x + 0.5, y + 0.5)) { agua.push([x, y]); hay.add(x + ',' + y); } };
  if (r() < 0.38) { const lado = Math.floor(r() * 4);
    for (let prof = 4.5; prof >= 1.8; prof -= 0.5) { const along = r(), rxs = 5 + r() * 5, ry = 4 + r() * 2, ang = 0.2 * (r() - 0.5); let x, y;
      if (lado === 0) { x = 3 + along * (C - 6); y = R + ry - prof; } else if (lado === 1) { x = 3 + along * (C - 6); y = -ry + prof; } else if (lado === 2) { y = 3 + along * (R - 6); x = -ry + prof; } else { y = 3 + along * (R - 6); x = C + ry - prof; }
      const l = lado < 2 ? { x, y, rx: rxs, ry, ang, ph: r() * 6, ph2: r() * 6 } : { x, y, rx: ry, ry: rxs, ang, ph: r() * 6, ph2: r() * 6 }; if (libreBlob(l, 1.6)) { poner(l); break; } } }
  const np = r() < 0.25 ? 0 : 1 + Math.floor(r() * 3);
  for (let k = 0; k < np; k++) for (let t = 0; t < 60; t++) { const big = k === 0 && r() < 0.5, rx = big ? 2 + r() * 1.6 : 0.8 + r() * 1.1, l = { x: 1 + r() * (C - 2), y: 1 + r() * (R - 2), rx, ry: rx * (0.55 + r() * 0.4), ang: r() * 3.14, ph: r() * 6, ph2: r() * 6 }; if (libreBlob(l, 1.6)) { poner(l); break; } }
  d.agua = agua; d.lagos = lagos; return d;
}
export function construir(def) {
  const { cols, rows } = def;
  const t = Array.from({ length: rows }, () => Array(cols).fill('p'));
  const agua = aguaDe(def), esAgua = new Set(agua.map((a) => a.join(',')));
  agua.forEach(([x, y]) => { if (x >= 0 && y >= 0 && x < cols && y < rows) t[y][x] = 'a'; });
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (t[y][x] === 'a') continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (t[y + dy] && t[y + dy][x + dx] === 'a') t[y][x] = 'r';
  }
  def.caminos.forEach((pl) => { for (let i = 0; i < pl.length - 1; i++) {
    const [x0, y0] = pl[i], [x1, y1] = pl[i + 1];
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) t[y][x] = esAgua.has(x + ',' + y) ? 'u' : 'c';
  } });
  const obstaculos = def.obstaculos.map(([tipo, x, y], i) => ({ id: 'o' + i, tipo, x, y, estado: 'activo' }));
  obstaculos.forEach((o) => { if (o.tipo === 'puente_roto') t[o.y][o.x] = 'u'; });
  const pilas = def.pilas.map(([tipo, x, y, n], i) => ({ id: 'p' + i, tipo, x, y, n }));
  // objetivo extra de las regiones 3 y 4: reunir flores silvestres en tramos de camino (como en el original)
  { const reg = +String(def.id).split('.')[0]; if (reg === 3 || reg === 4) { const r = rng(String(def.id).split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)), ocup = new Set([...obstaculos, ...pilas].map((o) => o.x + ',' + o.y)), libres = []; for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (t[y][x] === 'c' && !ocup.has(x + ',' + y) && Math.hypot(x - def.inicio[0], y - def.inicio[1]) > 4) libres.push([x, y]);
    for (let k = 0; k < 3 && libres.length; k++) { const [x, y] = libres.splice(Math.floor(r() * libres.length), 1)[0]; pilas.push({ id: 'f' + k, tipo: 'flor', x, y, n: 1 }); } if (!def.objetivos.some((o) => o.tipo === 'flor') && pilas.some((q) => q.tipo === 'flor')) def = { ...def, objetivos: [...def.objetivos, { tipo: 'flor', n: 3, texto: 'Recoger flores' }] }; } }
  const productores = def.productores.map((p, i) => ({ ...p, reloj: p.cada * 0.5 }));
  productores.forEach((p) => { p.reparado = false; });
  const COSTE_RUINA = { granja: { comida: 1 }, aserradero: { comida: 1 }, cantera: { comida: 1 }, mina: { comida: 2 } };
  productores.forEach((p, i) => { if (!p.reparado) obstaculos.push({ id: 'r' + i, tipo: 'edificio_roto', x: p.sale[0], y: p.sale[1], estado: 'activo', prod: i, costeBase: COSTE_RUINA[p.tipo] || { madera: 2 } }); });
  const ocupado = Array.from({ length: rows }, () => Array(cols).fill(false));
  const marcar = (e) => { for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) ocupado[y][x] = true; };
  [...productores, ...def.decorados, def.castillo].forEach(marcar);
  // cabaña de los trabajadores junto a la casilla de inicio: se mejora para tener más trabajadores (no en los tres primeros niveles)
  let cabana = null, mejorasCasa = 0;
  { const [sx, sy] = def.inicio, ok = (x, y) => x >= 1 && y >= 1 && x <= cols - 2 && y <= rows - 2 && t[y][x] === 'p' && !ocupado[y][x] && !obstaculos.some((o) => o.x === x && o.y === y) && !pilas.some((q) => q.x === x && q.y === y), cands = [];
    for (let bx = sx - 2; bx <= sx + 1; bx++) for (let by = sy - 2; by <= sy + 1; by++) { const ts = [[bx, by], [bx + 1, by], [bx, by + 1], [bx + 1, by + 1]]; if (!ts.every(([x, y]) => ok(x, y))) continue; const ad = ts.find(([x, y]) => Math.abs(x - sx) + Math.abs(y - sy) === 1); if (ad) cands.push({ bx, by, ad, d: Math.hypot(bx + 1 - sx, by + 1 - sy) }); }
    cands.sort((a, b) => a.d - b.d); const c0 = cands[0];
    if (c0) { cabana = { tipo: 'casa', x: c0.bx, y: c0.by, w: 2, h: 2, cabana: true, var: 0 }; marcar(cabana);
      const n = def.trabajadores, [, num] = String(def.id).split('.').map(Number), reg = +String(def.id).split('.')[0];
      mejorasCasa = (reg === 1 && num <= 3) ? 0 : Math.min(2, n - 1);
      if (mejorasCasa > 0) obstaculos.push({ id: 'cab', tipo: 'mejora_casa', x: c0.ad[0], y: c0.ad[1], estado: 'activo', nivel: 0, costeBase: { madera: 2, piedra: 1 } }); } }
  return { def, agua, cols, rows, terreno: t, obstaculos, pilas, productores, decorados: def.decorados, castillo: def.castillo, ocupado, inicio: def.inicio, cabana, mejorasCasa };
}

// Posición "visual" de una casilla: el camino serpentea suavemente (la lógica sigue siendo por casillas).
export function nodo(x, y) {
  const a = Math.sin(x * 1.13 + y * 0.71) * 0.3 + Math.sin(x * 0.47 - y * 1.29 + 1.7) * 0.24;
  const b = Math.cos(x * 0.83 - y * 1.07) * 0.3 + Math.sin(x * 1.51 + y * 0.53 + 0.4) * 0.22;
  return [x + 0.5 + a, y + 0.5 + b];
}

// ---------- generador de niveles (región 1: Praderas) ----------
export const PROD = {
  granja: { recurso: 'comida', cada: 12, cant: 2, max: 6 }, aserradero: { recurso: 'madera', cada: 16, cant: 2, max: 6 },
  cantera: { recurso: 'piedra', cada: 18, cant: 2, max: 6 }, mina: { recurso: 'oro', cada: 20, cant: 1, max: 4 },
};
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function resolver(def) {
  const m = construir(def), rec = { ...def.recursos }, obs = m.obstaculos.map((o) => ({ ...o })), pilas = m.pilas.map((p) => ({ ...p }));
  let oro = 0; const ilim = new Set(), activo = new Set(obs.map((o) => o.x + ',' + o.y));
  const camina = (x, y) => { if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return false; const t = m.terreno[y][x]; return (t === 'c' || t === 'u') && !activo.has(x + ',' + y); };
  for (let vuelta = 0; vuelta < 200; vuelta++) {
    const vis = new Set([m.inicio.join(',')]), q = [m.inicio];
    for (let i = 0; i < q.length; i++) D4.forEach(([dx, dy]) => { const x = q[i][0] + dx, y = q[i][1] + dy, k = x + ',' + y; if (!vis.has(k) && camina(x, y)) { vis.add(k); q.push([x, y]); } });
    let prog = false;
    for (let i = pilas.length - 1; i >= 0; i--) if (vis.has(pilas[i].x + ',' + pilas[i].y)) { const p = pilas.splice(i, 1)[0]; rec[p.tipo] += p.n; if (p.tipo === 'oro') oro += p.n; prog = true; }
    m.productores.forEach((p) => { if (vis.has(p.sale.join(',')) && !ilim.has(p.recurso)) { ilim.add(p.recurso); rec[p.recurso] += 1e6; if (p.recurso === 'oro') oro += 1e6; prog = true; } });
    const orden = [...obs].filter((o) => o.estado === 'activo').sort((a, b) => Object.keys(DEF_OBSTACULOS[a.tipo].coste).length - Object.keys(DEF_OBSTACULOS[b.tipo].coste).length);
    for (const o of orden) {
      if (!D4.some(([dx, dy]) => vis.has((o.x + dx) + ',' + (o.y + dy)))) continue;
      const d = DEF_OBSTACULOS[o.tipo]; if (Object.entries(d.coste).some(([k, v]) => rec[k] < v)) continue;
      Object.entries(d.coste).forEach(([k, v]) => { rec[k] -= v; }); Object.entries(d.da).forEach(([k, v]) => { rec[k] += v; });
      o.estado = 'hecho'; activo.delete(o.x + ',' + o.y); prog = true; break;
    }
    if (!prog) break;
  }
  const falta = obs.filter((o) => o.estado === 'activo' && DEF_OBSTACULOS[o.tipo].objetivo).length;
  const meta = def.objetivos.find((o) => o.tipo === 'oro');
  return falta === 0 && oro >= (meta ? meta.n : 0);
}

function distAgua(agSet, cols, rows) { // distancia (Manhattan) de cada casilla al agua más cercana
  const d = Array.from({ length: rows }, () => Array(cols).fill(99)), q = [];
  agSet.forEach((k) => { const [x, y] = k.split(',').map(Number); d[y][x] = 0; q.push([x, y]); });
  for (let i = 0; i < q.length; i++) D4.forEach(([dx, dy]) => { const x = q[i][0] + dx, y = q[i][1] + dy; if (x >= 0 && y >= 0 && x < cols && y < rows && d[y][x] > d[q[i][1]][q[i][0]] + 1) { d[y][x] = d[q[i][1]][q[i][0]] + 1; q.push([x, y]); } });
  return d;
}
// camino más barato entre dos casillas (con ruido para que serpentee); sobre el agua solo en línea recta (puente)
function hpush(h, v) { h.push(v); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }
function hpop(h) { const top = h[0], last = h.pop(); if (h.length) { h[0] = last; let i = 0; for (;;) { let m = i; const l = 2 * i + 1, rr = l + 1; if (l < h.length && h[l][0] < h[m][0]) m = l; if (rr < h.length && h[rr][0] < h[m][0]) m = rr; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return top; }
function ruta(r, ag, bloq, ruido, a, b, cols, rows) {
  const N = cols * rows * 5, dist = new Float64Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), ST = (x, y, d) => (y * cols + x) * 5 + d, cola = [[0, 0, a[0], a[1], 4]], H = (x, y) => Math.abs(x - b[0]) + Math.abs(y - b[1]);
  dist[ST(a[0], a[1], 4)] = 0;
  while (cola.length) {
    const [, c0, x, y, d] = hpop(cola); if (c0 > dist[ST(x, y, d)]) continue;
    if (x === b[0] && y === b[1]) { const out = []; let k = ST(x, y, d); while (k >= 0) { const t = Math.floor(k / 5); out.push([t % cols, Math.floor(t / cols)]); k = prev[k]; } return out.reverse(); }
    const enAgua = ag.has(x + ',' + y);
    for (let nd = 0; nd < 4; nd++) { const nx = x + D4[nd][0], ny = y + D4[nd][1]; if (nx < 1 || ny < 1 || nx > cols - 2 || ny > rows - 2 || bloq.has(nx + ',' + ny)) continue; if (enAgua && d !== 4 && nd !== d) continue;
      const c1 = c0 + 1 + ruido[ny][nx] + (ag.has(nx + ',' + ny) ? 2.2 : 0) + (d !== 4 && nd !== d ? 0.5 : 0), k = ST(nx, ny, nd); if (c1 < dist[k]) { dist[k] = c1; prev[k] = ST(x, y, d); hpush(cola, [c1 + H(nx, ny), c1, nx, ny, nd]); } }
  }
  return null;
}

function intentar(r, idx, o) {
  const cols = 30, rows = 18, rio = crearRio(r, cols, rows), rios = [rio];
  // afluente: nace en un borde y desemboca en el río principal
  if (r() < 0.6) { const mm = muestrearRio(rio.pts, 0.5).filter((q) => q.x > 3 && q.x < cols - 3 && q.y > 3 && q.y < rows - 3); if (mm.length) { const q = mm[Math.floor(r() * mm.length)], lado = Math.floor(r() * 4), E = lado === 0 ? [2 + r() * (cols - 4), -3] : lado === 1 ? [2 + r() * (cols - 4), rows + 3] : lado === 2 ? [-3, 2 + r() * (rows - 4)] : [cols + 3, 2 + r() * (rows - 4)], mx = (E[0] + q.x) / 2 + (r() - 0.5) * 6, my = (E[1] + q.y) / 2 + (r() - 0.5) * 5, ex = E[0] + (E[0] - mx) * 0.15, ey = E[1] + (E[1] - my) * 0.15;
    rios.push({ pts: [[ex, ey, 1.4], [E[0], E[1], 1.4], [clamp(mx, 1.5, cols - 1.5), clamp(my, 1.5, rows - 1.5), 1.5 + r() * 0.4], [q.x, q.y, 2.0]] }); } }
  const ag = new Set(); rios.forEach((rv) => celdasRio(rv, cols, rows).forEach((k) => ag.add(k)));
  const dW = distAgua(ag, cols, rows);
  // regiones de tierra
  const comp = Array.from({ length: rows }, () => Array(cols).fill(-1)); let nc = 0; const tam = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { if (ag.has(x + ',' + y) || comp[y][x] >= 0) continue; const q = [[x, y]]; comp[y][x] = nc; for (let i = 0; i < q.length; i++) D4.forEach(([dx, dy]) => { const a = q[i][0] + dx, b = q[i][1] + dy; if (a >= 0 && b >= 0 && a < cols && b < rows && comp[b][a] < 0 && !ag.has(a + ',' + b)) { comp[b][a] = nc; q.push([a, b]); } }); tam.push(q.length); nc++; }
  const grandes = tam.map((n, i) => [n, i]).filter(([n]) => n >= 28).map(([, i]) => i); if (grandes.length < 2) return null;
  // castillo y punto de inicio en regiones distintas
  let cast = null, S = null;
  for (let t = 0; t < 300 && !S; t++) {
    const cx = 2 + Math.floor(r() * 24), cy = Math.floor(r() * 14), ex = cx + 1, ey = cy + 3; let ok = comp[ey][ex] >= 0 && dW[ey][ex] >= 2;
    for (let y = cy - 1; ok && y <= cy + 3; y++) for (let x = cx - 1; x <= cx + 3; x++) if (x < 0 || x >= cols || y < 0 || y >= rows || ag.has(x + ',' + y) || dW[y][x] < 2) { ok = false; break; }
    if (!ok) continue; const cE = comp[ey][ex]; if (!grandes.includes(cE)) continue;
    for (let u = 0; u < 60; u++) { const x = 1 + Math.floor(r() * 28), y = 1 + Math.floor(r() * 16); if (comp[y][x] < 0 || comp[y][x] === cE || !grandes.includes(comp[y][x]) || dW[y][x] < 3 || Math.min(x, 29 - x, y, 17 - y) > 3) continue; if (Math.abs(x - ex) + Math.abs(y - ey) < 18) continue; cast = { x: cx, y: cy, w: 3, h: 3 }; S = [x, y]; break; }
  }
  if (!S) return null; const E = [cast.x + 1, cast.y + 3], cS = comp[S[1]][S[0]], cE2 = comp[E[1]][E[0]];
  // ruta principal: inicio → puntos intermedios → castillo
  const ruido = Array.from({ length: rows }, () => Array.from({ length: cols }, () => r() * 1.7));
  const vias = (cc, k) => { const v = []; for (let t = 0; t < 80 && v.length < k; t++) { const x = 2 + Math.floor(r() * 26), y = 2 + Math.floor(r() * 14); if (comp[y][x] === cc && dW[y][x] >= 2 && !(x >= cast.x - 2 && x <= cast.x + 4 && y >= cast.y - 2 && y <= cast.y + 5)) v.push([x, y]); } return v; };
  const way = [S, ...vias(cS, 1 + Math.floor(r() * 2)), ...vias(cE2, 1 + Math.floor(r() * 2)), E];
  const bloq = new Set(); for (let y = cast.y - 1; y <= cast.y + 2; y++) for (let x = cast.x - 1; x <= cast.x + 3; x++) bloq.add(x + ',' + y);
  const tiles = [];
  for (let i = 0; i < way.length - 1; i++) { const blq = new Set(bloq); tiles.forEach((t, k) => { if (k >= tiles.length - 3) return; D4.forEach(([dx, dy]) => blq.add((t[0] + dx) + ',' + (t[1] + dy))); }); blq.delete(way[i].join(',')); blq.delete(way[i + 1].join(','));
    const seg = ruta(r, ag, blq, ruido, way[i], way[i + 1], cols, rows); if (!seg) return null; seg.forEach((t, k) => { if (i > 0 && k === 0) return; tiles.push(t); bloq.add(t.join(',')); }); }
  if (tiles.length < 34 || tiles.length > 90) return null;
  for (let i = 0; i < tiles.length; i++) for (let j = i + 2; j < tiles.length; j++) if (Math.abs(tiles[i][0] - tiles[j][0]) + Math.abs(tiles[i][1] - tiles[j][1]) === 1) return null;
  const main = [tiles[0]]; for (let i = 1; i < tiles.length - 1; i++) if (tiles[i + 1][0] - tiles[i][0] !== tiles[i][0] - tiles[i - 1][0] || tiles[i + 1][1] - tiles[i][1] !== tiles[i][1] - tiles[i - 1][1]) main.push(tiles[i]); main.push(tiles[tiles.length - 1]);
  // cruces de agua
  const cruces = []; tiles.forEach((t, i) => { if (ag.has(t.join(','))) { const g = cruces[cruces.length - 1]; if (g && g[g.length - 1] === i - 1) g.push(i); else cruces.push([i]); } });
  if (cruces.length < 1 || cruces.length > 2 || cruces.some((g) => g.length > 6)) return null;
  const cruce = new Set(); cruces.forEach((g) => { for (let i = g[0] - 2; i <= g[g.length - 1] + 2; i++) if (tiles[i]) cruce.add(tiles[i].join(',')); });
  const ocup = new Set(tiles.map((t) => t.join(',')));
  const cerca = (x, y, d) => (dW[clamp(y, 0, rows - 1)][clamp(x, 0, cols - 1)] < d - 0.5);
  const libre = (x, y, w, h, dRio) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { if (i < 1 || j < 1 || i > cols - 2 || j > rows - 2 || ocup.has(i + ',' + j) || cerca(i, j, dRio) || (i >= cast.x - 2 && i <= cast.x + 4 && j >= cast.y - 2 && j <= cast.y + 5)) return false; } return true; };
  const marca = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) ocup.add(i + ',' + j); };
  const esCruce = (x, y) => cruce.has(x + ',' + y);
  const esq = (i) => i > 0 && i < tiles.length - 1 && (tiles[i - 1][0] !== tiles[i + 1][0] && tiles[i - 1][1] !== tiles[i + 1][1]);
  const caminos = [main], productores = [], ramas = [];
  const tipos = ['granja', 'aserradero', 'cantera', 'mina'].slice(0, 2 + Math.min(2, Math.floor(idx / 3)));
  for (const tipo of tipos) {
    let ok = false;
    for (let t = 0; t < 60 && !ok; t++) {
      const i = 2 + Math.floor(r() * (tiles.length - 5)); if (esq(i) || esCruce(...tiles[i]) || ramas.some((b) => Math.abs(b.i - i) < 3)) continue;
      const [x, y] = tiles[i], horiz = tiles[i - 1][1] === tiles[i + 1][1], s = r() < 0.5 ? 1 : -1, dx = horiz ? 0 : s, dy = horiz ? s : 0, L = 3 + Math.floor(r() * 3);
      const rama = []; let bien = true; for (let k = 1; k <= L; k++) { const bx = x + dx * k, by = y + dy * k; if (!libre(bx, by, 1, 1, 2.4) || D4.some(([ax, ay]) => ocup.has((bx + ax) + ',' + (by + ay)) && !(k === 1 && bx + ax === x && by + ay === y) && !(k > 1 && bx + ax === x + dx * (k - 1) && by + ay === y + dy * (k - 1)))) { bien = false; break; } rama.push([bx, by]); }
      if (!bien) continue; const [ex, ey] = rama[rama.length - 1];
      const cand = dx === 1 ? [[ex + 1, ey], [ex + 1, ey - 1]] : dx === -1 ? [[ex - 2, ey], [ex - 2, ey - 1]] : dy === 1 ? [[ex, ey + 1], [ex - 1, ey + 1]] : [[ex, ey - 2], [ex - 1, ey - 2]];
      const sitio = cand.find(([bx, by]) => libre(bx, by, 2, 2, 2.2)); if (!sitio) continue;
      rama.forEach((t2) => ocup.add(t2.join(','))); marca(sitio[0], sitio[1], 2, 2);
      caminos.push([[x, y], ...rama]); productores.push({ tipo, x: sitio[0], y: sitio[1], w: 2, h: 2, sale: [ex, ey], ...PROD[tipo], cada: PROD[tipo].cada + idx, reloj0: 0 }); ramas.push({ i, rama, tipo }); ok = true;
    }
    if (!ok) return null;
  }
  const decorados = []; for (let t = 0; t < 80 && decorados.length < 4; t++) { const [px, py] = tiles[Math.floor(r() * tiles.length)], x = px + (r() < 0.5 ? 1 : -2), y = py + Math.floor(r() * 3) - 1; if (libre(x, y, 2, 2, 2.4) && !cerca(x, y, 2.4)) { marca(x, y, 2, 2); decorados.push({ tipo: decorados.length === 1 ? 'molino' : decorados.length === 3 && r() < 0.6 ? 'pozo' : 'casa', x, y, w: 2, h: 2, teja: r() < 0.5 ? 'paja' : 'roja' }); } }
  // obstáculos
  const reservados = new Set(); ramas.forEach((b) => reservados.add(tiles[b.i].join(',')));
  const elegibles = tiles.map((t2, i) => i).filter((i) => i >= 3 && i <= tiles.length - 3 && !esCruce(...tiles[i]) && !reservados.has(tiles[i].join(',')));
  const kmain = Math.min(11, 3 + Math.floor(idx / 2), Math.floor(elegibles.length / 3.4)), elegidos = []; for (let t = 0; t < 300 && elegidos.length < kmain; t++) { const i = elegibles[Math.floor(r() * elegibles.length)]; if (elegidos.every((e) => Math.abs(e - i) >= 3)) elegidos.push(i); }
  if (elegidos.length < kmain) return null; elegidos.sort((a, b) => a - b);
  const mezcla = ['camino_roto', 'camino_roto', 'roca', 'arbol', 'camino_roto', 'camino_roto', 'roca', ...(o.extras || [])]; let nCamino = 0;
  const obstaculos = elegidos.map((i, k) => { const tipo = k === 0 ? (r() < 0.5 ? 'arbol' : 'roca') : mezcla[Math.floor(r() * mezcla.length)]; if (tipo === 'camino_roto') nCamino++; return [tipo, ...tiles[i]]; });
  if (nCamino < 2) return null;
  cruces.forEach((g) => { for (let k = 0; k < (g.length <= 3 ? Math.min(2, g.length) : 3); k++) obstaculos.push(['puente_roto', ...tiles[g[k]]]); });
  ramas.forEach((b) => { if (b.rama.length >= 4 && r() < 0.5) obstaculos.push([r() < 0.5 ? 'roca' : 'arbol', ...b.rama[1]]); });
  const ocupObs = new Set(obstaculos.map((o2) => o2[1] + ',' + o2[2])); ocupObs.add(S.join(',')); ocupObs.add(tiles[1].join(','));
  const salidas = new Set(productores.map((p) => p.sale.join(',')));
  const disp = [...tiles, ...ramas.flatMap((b) => b.rama)].filter((t2) => !ocupObs.has(t2.join(',')) && !salidas.has(t2.join(',')) && !reservados.has(t2.join(',')) && !ag.has(t2.join(',')));
  const pilas = [], usar = (tipo, n, veces) => { for (let k = 0; k < veces; k++) { const t2 = disp.splice(Math.floor(r() * disp.length), 1)[0]; if (t2) { pilas.push([tipo, t2[0], t2[1], n]); } } };
  const oroMeta = Math.min(12, 3 + Math.floor(idx * 0.6));
  usar('comida', 3, 2); usar('madera', 2, 3); usar('piedra', 2, 3); usar('oro', 1, oroMeta); usar('oro', 2, 2); usar('comida', 2, 1);
  const tema = o.tema || (idx >= 8 ? 'nieve' : idx >= 5 ? 'otono' : 'primavera');
  const def = { id: o.id || ('1.' + (idx + 1)), nombre: o.nombre, cols, rows, tiempo: 0, trabajadores: idx >= 5 ? 3 : 2, inicio: S, recursos: { comida: Math.max(4, 7 - Math.floor(idx / 3)), madera: 0, piedra: 0, oro: 0 },
    agua: [...ag].map((k) => k.split(',').map(Number)), rios,
    caminos, obstaculos, pilas, productores, decorados, castillo: cast,
    objetivos: [{ tipo: 'camino', texto: 'Reparar tramos de camino' }, { tipo: 'puente', texto: 'Reparar puentes' }, { tipo: 'oro', n: oroMeta, texto: 'Reunir oro' }], estrellas: { plata: 0.2, oro: 0.4 }, tema };
  decorarAgua(def, r); return def;
}
function generarNivel(idx, nombre, extra = {}) {
  for (let k = 0; k < 4000; k++) { const d = intentar(rng(idx * 7919 + k * 104729 + 13 + (extra.semilla || 0)), idx, { nombre, ...extra }); if (d && resolver(d)) { d.tiempo = Math.round((80 + 7 * d.obstaculos.length + 4 * d.objetivos[2].n) * (1 - 0.04 * Math.floor(idx / 10))); return d; } }
  throw new Error('No se pudo generar el nivel ' + idx);
}
const NOMBRES = ['El camino del puerto', 'Bosque de los nogales', 'Orillas del río', 'La cantera olvidada', 'Camino de las tormentas', 'Otoño en el valle', 'Colinas doradas', 'El puente viejo', 'Primera nevada', 'Senda helada'];
const NOMBRES2 = ['Hojas caídas', 'El claro de los zorros', 'Maleza del molino', 'Sendero de bellotas', 'La senda ambarina', 'Tras la niebla', 'El roble milenario', 'Puente de musgo', 'Lluvia de oro', 'Atardecer en el bosque'];
const NOMBRES3 = ['Aliento de invierno', 'Pinos escarchados', 'Barricada del paso', 'Lago de cristal', 'La ventisca', 'Cuevas de hielo', 'El desfiladero', 'Noche de estrellas', 'Aurora boreal', 'La cumbre del reino'];
const NOMBRES4 = ['Al caer la tarde', 'Luciérnagas', 'El claro encantado', 'Puente de cristal', 'Susurros del bosque', 'La luna sobre el río', 'Raíces antiguas', 'Camino de las hadas', 'Niebla violeta', 'El portal del valle'];
const NOMBRES5 = ['Cielo de brasas', 'Tierra quemada', 'El paso del humo', 'Puente chamuscado', 'Las minas rojas', 'Tormenta de ceniza', 'Fortaleza caída', 'Sendero del dragón', 'Último esfuerzo', 'El castillo del reino'];
export const REGIONES = [
  { id: 1, nombre: 'Praderas del Reino', sub: 'Restaura los caminos y rescata a la princesa', ids: [] },
  { id: 2, nombre: 'Bosque Dorado', sub: 'El otoño oculta peligros entre la maleza', ids: [] },
  { id: 3, nombre: 'Cumbres Heladas', sub: 'Hielo, barricadas y ventiscas', ids: [] },
  { id: 4, nombre: 'Valle Encantado', sub: 'Luces de hadas y senderos que brillan al anochecer', ids: [] },
  { id: 5, nombre: 'Reino de Ceniza', sub: 'El último desafío, entre brasas y barricadas', ids: [] },
];
// Los 49 niveles generados se calculan con tools/generar.mjs y se guardan en mapas.js (así el juego arranca al instante).
export function generarTodos(aj = {}) {
  const L = [], S = (id, base = 0) => base + (aj[id] || 0) * 101;
  for (let i = 1; i < 10; i++) L.push(generarNivel(i, NOMBRES[i], { id: '1.' + (i + 1), semilla: S('1.' + (i + 1)) }));
  const reg = (k, ini, nombres, tema, extras, sem) => { for (let i = 0; i < 10; i++) { const id = k + '.' + (i + 1); L.push(generarNivel(ini + i, nombres[i], { id, tema, extras, semilla: S(id, sem) })); } };
  reg(2, 10, NOMBRES2, 'otono', ['maleza', 'maleza', 'arbol'], 5); reg(3, 20, NOMBRES3, 'nieve', ['barricada', 'hielo', 'hielo', 'roca'], 9);
  reg(4, 30, NOMBRES4, 'crepusculo', ['maleza', 'barricada', 'arbol'], 13); reg(5, 40, NOMBRES5, 'ceniza', ['barricada', 'barricada', 'maleza', 'roca'], 17);
  return L;
}
decorarAgua(NIVELES[0], rng(1101)); NIVELES[0].nombre = NOMBRES[0]; REGIONES[0].ids.push('1.1');
MAPAS.forEach((n) => { NIVELES.push(n); REGIONES[Number(String(n.id).split('.')[0]) - 1].ids.push(n.id); });
export function nivelDiario(fecha) { // desafío diario: nivel generado con la fecha como semilla
  let h = 0; for (const ch of fecha) h = (h * 31 + ch.charCodeAt(0)) | 0; const tema = ['primavera', 'otono', 'nieve', 'crepusculo', 'ceniza'][Math.abs(h) % 5], g = 8 + (Math.abs(h) % 14);
  const d = generarNivel(g, 'Desafío del día', { id: 'D' + fecha, tema, extras: tema === 'nieve' ? ['barricada', 'hielo'] : tema === 'primavera' ? [] : ['maleza', 'barricada'], semilla: Math.abs(h) % 1000 }); return d;
}

export function nivelPersonal(codigo, tema = 'primavera', dif = 1) { // niveles personalizados: el mismo código genera siempre el mismo nivel
  let h = 7; for (const ch of String(codigo).trim().toLowerCase()) h = (h * 33 + ch.charCodeAt(0)) | 0;
  return generarNivel([4, 14, 26][dif] + (Math.abs(h) % 4), 'Nivel personalizado', { id: 'D' + codigo, tema, extras: tema === 'nieve' ? ['barricada', 'hielo'] : tema === 'primavera' ? [] : ['maleza', 'barricada'], semilla: Math.abs(h) % 5000 });
}
