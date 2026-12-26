import { rng, clamp } from './util.js';
// Definición de niveles y construcción del mapa lógico. Coordenadas en casillas (x,y).
// terreno: p=pasto/bosque  a=agua  r=arena  c=camino  u=puente (sobre agua)
export const DEF_OBSTACULOS = {
  arbol:       { nombre: 'Tronco caído',    coste: { comida: 1 },              tiempo: 2.2, da: { madera: 2 }, puntos: 40 },
  roca:        { nombre: 'Roca grande',     coste: { comida: 1 },              tiempo: 2.6, da: { piedra: 2 }, puntos: 50 },
  camino_roto: { nombre: 'Camino roto',     coste: { comida: 1, piedra: 2 },   tiempo: 3.0, da: {}, puntos: 120, objetivo: 'camino' },
  puente_roto: { nombre: 'Puente roto',     coste: { comida: 1, madera: 3 },   tiempo: 3.2, da: {}, puntos: 150, objetivo: 'puente' },
  maleza:      { nombre: 'Maleza espinosa', coste: { comida: 1 },              tiempo: 2.0, da: { madera: 1 }, puntos: 45 },
  barricada:   { nombre: 'Barricada',       coste: { madera: 2 },              tiempo: 2.8, da: { piedra: 1 }, puntos: 70 },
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

// Transformación geométrica de un nivel (espejos); los mapas son rectángulos 30x18, sin giros de 90°.
export function espejar(d, fx, fy) {
  const C = d.cols, R = d.rows, X = (x) => (fx ? C - 1 - x : x), Y = (y) => (fy ? R - 1 - y : y), P = ([x, y]) => [X(x), Y(y)];
  const E = (e) => ({ ...e, x: fx ? C - e.x - e.w : e.x, y: fy ? R - e.y - e.h : e.y });
  return { ...d, inicio: P(d.inicio), agua: aguaDe(d).map(P), caminos: d.caminos.map((pl) => pl.map(P)), obstaculos: d.obstaculos.map(([t, x, y]) => [t, X(x), Y(y)]), pilas: d.pilas.map(([t, x, y, n]) => [t, X(x), Y(y), n]),
    productores: d.productores.map((p) => ({ ...E(p), sale: P(p.sale) })), decorados: d.decorados.map(E), castillo: E(d.castillo), rio: undefined };
}

// Lagos y mares decorativos en los huecos libres del mapa (los de la orilla se prolongan fuera del borde, como un mar).
export function decorarAgua(d, r) {
  const C = d.cols, R = d.rows, agua = [...aguaDe(d)], hay = new Set(agua.map((a) => a.join(',')));
  const bloq = new Set(), marcar = (x0, y0, w, h, m) => { for (let y = y0 - m; y < y0 + h + m; y++) for (let x = x0 - m; x < x0 + w + m; x++) bloq.add(x + ',' + y); };
  d.caminos.forEach((pl) => { for (let i = 0; i < pl.length - 1; i++) { const [x0, y0] = pl[i], [x1, y1] = pl[i + 1]; for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) marcar(x, y, 1, 1, 2); } });
  [...d.productores, ...d.decorados, d.castillo].forEach((e) => marcar(e.x, e.y, e.w, e.h, 2)); marcar(d.inicio[0], d.inicio[1], 1, 1, 2);
  const cerca = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (hay.has((x + i) + ',' + (y + j))) return true; return false; };
  const nl = r() < 0.4 ? 1 : r() < 0.7 ? 2 : 0, tams = [30 + Math.floor(r() * 30), 8 + Math.floor(r() * 10), 6 + Math.floor(r() * 6)];
  for (let k = 0; k < nl; k++) {
    let semilla = null;
    for (let t = 0; t < 200 && !semilla; t++) { const borde = k === 0 && r() < 0.6, x = borde ? (r() < 0.5 ? 0 : C - 1) : Math.floor(r() * C), y = borde && r() < 0.5 ? (r() < 0.5 ? 0 : R - 1) : Math.floor(r() * R); if (!bloq.has(x + ',' + y) && !cerca(x, y) && x >= 0 && y >= 0 && x < C && y < R) semilla = [x, y]; }
    if (!semilla) continue;
    const mio = new Set([semilla.join(',')]), lista = [semilla], N = tams[k];
    for (let it = 0; it < 400 && lista.length < N; it++) { const [bx, by] = lista[Math.floor(r() * lista.length)], dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(r() * 4)], x = bx + dir[0], y = by + dir[1], q = x + ',' + y;
      if (x < 0 || y < 0 || x >= C || y >= R || mio.has(q) || bloq.has(q) || cerca(x, y) && !mio.has(q)) continue; mio.add(q); lista.push([x, y]); }
    if (lista.length < 5) continue;
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const q = x + ',' + y; if (mio.has(q) || bloq.has(q)) continue; let n = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (mio.has((x + dx) + ',' + (y + dy))) n++; }); if (n >= 3) { mio.add(q); lista.push([x, y]); } }
    lista.forEach(([x, y]) => { agua.push([x, y]); hay.add(x + ',' + y); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { bloq.add((x + i) + ',' + (y + j)); } });
    lista.forEach(([x, y]) => { for (let q = 1; q <= 4; q++) { if (x === 0) agua.push([-q, y]); if (x === C - 1) agua.push([C - 1 + q, y]); if (y === 0) agua.push([x, -q]); if (y === R - 1) agua.push([x, R - 1 + q]); } });
  }
  d.agua = agua; return d;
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
  const productores = def.productores.map((p) => ({ ...p, reloj: p.cada * 0.5 }));
  const ocupado = Array.from({ length: rows }, () => Array(cols).fill(false));
  const marcar = (e) => { for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) ocupado[y][x] = true; };
  [...productores, ...def.decorados, def.castillo].forEach(marcar);
  return { def, agua, cols, rows, terreno: t, obstaculos, pilas, productores, decorados: def.decorados, castillo: def.castillo, ocupado, inicio: def.inicio };
}

// Posición "visual" de una casilla: el camino serpentea suavemente (la lógica sigue siendo por casillas).
export function nodo(x, y) {
  const a = Math.sin(x * 1.13 + y * 0.71) * 0.26 + Math.sin(x * 0.47 - y * 1.29 + 1.7) * 0.2;
  const b = Math.cos(x * 0.83 - y * 1.07) * 0.26 + Math.sin(x * 1.51 + y * 0.53 + 0.4) * 0.18;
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

function intentar(r, idx, o) {
  const cols = 30, rows = 18, libreM = Array.from({ length: rows }, () => Array(cols).fill(true));
  const pend = (r() - 0.5) * 0.7, base = 13 + Math.floor(r() * 3) - 1; let c = base - pend * 9, w = 2; const rio = [], anc = [];
  for (let y = 0; y < rows; y++) { c += pend + (r() < 0.45 ? (r() < 0.5 ? -1 : 1) * (r() < 0.2 ? 2 : 1) : 0); c = clamp(c, 9.6, 17.4); if (r() < 0.22) w = clamp(w + (r() < 0.5 ? -1 : 1), 2, 4); rio.push(Math.round(c)); anc.push(w); }
  const der = rio.map((v, i) => v + anc[i] - 1), yb = 8 + Math.floor(r() * 3), cb = rio[yb], wb = anc[yb], ya = Math.min(13, yb + 1 + Math.floor(r() * 4));
  const ey = r() < 0.4 ? 12 + Math.floor(r() * 3) : 3 + Math.floor(r() * 3);
  let minW = 99, maxE = 0; for (let y = Math.min(yb, ya); y <= Math.max(yb, ya); y++) minW = Math.min(minW, rio[y]); for (let y = Math.min(ey, yb); y <= Math.max(ey, yb); y++) maxE = Math.max(maxE, der[y]);
  const xa = Math.min(5 + Math.floor(r() * 4), minW - 3), xc = Math.min(maxE + 2 + Math.floor(r() * 2), 24);
  if (xa < 4 || xc <= der[yb] + 1 || Math.abs(ey - yb) < 3) return null;
  const main = [[2, 16], [2, ya], [xa, ya], [xa, yb], [xc, yb], [xc, ey], [27, ey]];
  const tiles = []; for (let i = 0; i < main.length - 1; i++) { const [x0, y0] = main[i], [x1, y1] = main[i + 1], dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0); let x = x0, y = y0; for (;;) { if (!tiles.length || tiles[tiles.length - 1][0] !== x || tiles[tiles.length - 1][1] !== y) tiles.push([x, y]); if (x === x1 && y === y1) break; x += dx; y += dy; } }
  const ocup = new Set(tiles.map((t) => t.join(',')));
  const dR = (x, y) => { const yy = clamp(y, 0, rows - 1), L = rio[yy], R = der[yy]; return x < L ? L - x : x > R ? x - R : 0; };
  const cerca = (x, y, d) => dR(x, y) < d - 0.5;
  const libre = (x, y, w, h, dRio) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { if (i < 1 || j < 1 || i > cols - 2 || j > rows - 2 || ocup.has(i + ',' + j) || cerca(i, j, dRio) || (i >= 24 && j >= ey - 5 && j <= ey + 1)) return false; } return true; };
  const marca = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) ocup.add(i + ',' + j); };
  const esCruce = (x, y) => y === yb && x >= cb - 2 && x <= der[yb] + 2;
  const esq = (i) => i > 0 && i < tiles.length - 1 && (tiles[i - 1][0] !== tiles[i + 1][0] && tiles[i - 1][1] !== tiles[i + 1][1]);
  const caminos = [main], productores = [], ramas = [];
  const tipos = ['granja', 'aserradero', 'cantera', 'mina'].slice(0, 2 + Math.min(2, Math.floor(idx / 3)));
  for (const tipo of tipos) {
    let ok = false;
    for (let t = 0; t < 60 && !ok; t++) {
      const i = 2 + Math.floor(r() * (tiles.length - 5)); if (esq(i) || esCruce(...tiles[i]) || ramas.some((b) => Math.abs(b.i - i) < 3)) continue;
      const [x, y] = tiles[i], horiz = tiles[i - 1][1] === tiles[i + 1][1], s = r() < 0.5 ? 1 : -1, dx = horiz ? 0 : s, dy = horiz ? s : 0, L = 3 + Math.floor(r() * 3);
      const rama = []; let bien = true; for (let k = 1; k <= L; k++) { const bx = x + dx * k, by = y + dy * k; if (!libre(bx, by, 1, 1, 3.2) || D4.some(([ax, ay]) => ocup.has((bx + ax) + ',' + (by + ay)) && !(k === 1 && bx + ax === x && by + ay === y) && !(k > 1 && bx + ax === x + dx * (k - 1) && by + ay === y + dy * (k - 1)))) { bien = false; break; } rama.push([bx, by]); }
      if (!bien) continue; const [ex, ey] = rama[rama.length - 1];
      const cand = dx === 1 ? [[ex + 1, ey], [ex + 1, ey - 1]] : dx === -1 ? [[ex - 2, ey], [ex - 2, ey - 1]] : dy === 1 ? [[ex, ey + 1], [ex - 1, ey + 1]] : [[ex, ey - 2], [ex - 1, ey - 2]];
      const sitio = cand.find(([bx, by]) => libre(bx, by, 2, 2, 3.0)); if (!sitio) continue;
      rama.forEach((t2) => ocup.add(t2.join(','))); marca(sitio[0], sitio[1], 2, 2);
      caminos.push([[x, y], ...rama]); productores.push({ tipo, x: sitio[0], y: sitio[1], w: 2, h: 2, sale: [ex, ey], ...PROD[tipo], cada: PROD[tipo].cada + idx, reloj0: 0 }); ramas.push({ i, rama, tipo }); ok = true;
    }
    if (!ok) return null;
  }
  const decorados = []; for (let t = 0; t < 80 && decorados.length < 4; t++) { const [px, py] = tiles[Math.floor(r() * tiles.length)], x = px + (r() < 0.5 ? 1 : -2), y = py + Math.floor(r() * 3) - 1; if (libre(x, y, 2, 2, 3.0) && !cerca(x, y, 3.0)) { marca(x, y, 2, 2); decorados.push({ tipo: decorados.length === 1 ? 'molino' : decorados.length === 3 && r() < 0.6 ? 'pozo' : 'casa', x, y, w: 2, h: 2, teja: r() < 0.5 ? 'paja' : 'roja' }); } }
  // obstáculos
  const reservados = new Set(); ramas.forEach((b) => reservados.add(tiles[b.i].join(',')));
  const elegibles = tiles.map((t2, i) => i).filter((i) => i >= 3 && i <= tiles.length - 3 && !esCruce(...tiles[i]) && !reservados.has(tiles[i].join(',')));
  const kmain = Math.min(11, 3 + Math.floor(idx / 2), Math.floor(elegibles.length / 3.4)), elegidos = []; for (let t = 0; t < 300 && elegidos.length < kmain; t++) { const i = elegibles[Math.floor(r() * elegibles.length)]; if (elegidos.every((e) => Math.abs(e - i) >= 3)) elegidos.push(i); }
  if (elegidos.length < kmain) return null; elegidos.sort((a, b) => a - b);
  const mezcla = ['camino_roto', 'camino_roto', 'roca', 'arbol', 'camino_roto', 'camino_roto', 'roca', ...(o.extras || [])]; let nCamino = 0;
  const obstaculos = elegidos.map((i, k) => { const tipo = k === 0 ? (r() < 0.5 ? 'arbol' : 'roca') : mezcla[Math.floor(r() * mezcla.length)]; if (tipo === 'camino_roto') nCamino++; return [tipo, ...tiles[i]]; });
  if (nCamino < 2) return null;
  for (let k = 0; k < (wb <= 3 ? 2 : 3); k++) obstaculos.push(['puente_roto', cb + k, yb]);
  ramas.forEach((b) => { if (b.rama.length >= 4 && r() < 0.5) obstaculos.push([r() < 0.5 ? 'roca' : 'arbol', ...b.rama[1]]); });
  const ocupObs = new Set(obstaculos.map((o2) => o2[1] + ',' + o2[2])); ocupObs.add('2,16'); ocupObs.add('2,15');
  const salidas = new Set(productores.map((p) => p.sale.join(',')));
  const disp = [...tiles, ...ramas.flatMap((b) => b.rama)].filter((t2) => !ocupObs.has(t2.join(',')) && !salidas.has(t2.join(',')) && !reservados.has(t2.join(',')) && !(t2[1] === yb && t2[0] >= cb && t2[0] <= der[yb]));
  const pilas = [], usar = (tipo, n, veces) => { for (let k = 0; k < veces; k++) { const t2 = disp.splice(Math.floor(r() * disp.length), 1)[0]; if (t2) { pilas.push([tipo, t2[0], t2[1], n]); } } };
  const oroMeta = Math.min(12, 3 + Math.floor(idx * 0.6));
  usar('comida', 3, 2); usar('madera', 2, 3); usar('piedra', 2, 3); usar('oro', 1, oroMeta); usar('oro', 2, 2); usar('comida', 2, 1);
  const tema = o.tema || (idx >= 8 ? 'nieve' : idx >= 5 ? 'otono' : 'primavera');
  const def = { id: o.id || ('1.' + (idx + 1)), nombre: o.nombre, cols, rows, tiempo: 0, trabajadores: idx >= 5 ? 3 : 2, inicio: [2, 16], recursos: { comida: Math.max(4, 7 - Math.floor(idx / 3)), madera: 0, piedra: 0, oro: 0 },
    agua: (() => { const a = []; rio.forEach((c0, y) => { for (let k = 0; k < anc[y]; k++) a.push([c0 + k, y]); }); for (let q = 1; q <= 4; q++) for (let k = 0; k < anc[0]; k++) a.push([rio[0] + k, -q]); for (let q = 1; q <= 4; q++) for (let k = 0; k < anc[rows - 1]; k++) a.push([rio[rows - 1] + k, rows - 1 + q]); return a; })(),
    caminos, obstaculos, pilas, productores, decorados, castillo: { x: 26, y: ey - 3, w: 3, h: 3 },
    objetivos: [{ tipo: 'camino', texto: 'Reparar tramos de camino' }, { tipo: 'puente', texto: 'Reparar puentes' }, { tipo: 'oro', n: oroMeta, texto: 'Reunir oro' }], estrellas: { plata: 0.2, oro: 0.4 }, tema };
  decorarAgua(def, r); return espejar(def, r() < 0.5, r() < 0.5);
}
function generarNivel(idx, nombre, extra = {}) {
  for (let k = 0; k < 900; k++) { const d = intentar(rng(idx * 7919 + k * 104729 + 13 + (extra.semilla || 0)), idx, { nombre, ...extra }); if (d && resolver(d)) { d.tiempo = Math.round((80 + 7 * d.obstaculos.length + 4 * d.objetivos[2].n) * (1 - 0.04 * Math.floor(idx / 10))); return d; } }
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
decorarAgua(NIVELES[0], rng(1101)); NIVELES[0].nombre = NOMBRES[0]; REGIONES[0].ids.push('1.1');
for (let i = 1; i < 10; i++) { const n = generarNivel(i, NOMBRES[i]); NIVELES.push(n); REGIONES[0].ids.push(n.id); }
for (let i = 0; i < 10; i++) { const n = generarNivel(10 + i, NOMBRES2[i], { id: '2.' + (i + 1), tema: 'otono', extras: ['maleza', 'maleza', 'arbol'], semilla: 5 }); NIVELES.push(n); REGIONES[1].ids.push(n.id); }
for (let i = 0; i < 10; i++) { const n = generarNivel(20 + i, NOMBRES3[i], { id: '3.' + (i + 1), tema: 'nieve', extras: ['barricada', 'hielo', 'hielo', 'roca'], semilla: 9 }); NIVELES.push(n); REGIONES[2].ids.push(n.id); }
for (let i = 0; i < 10; i++) { const n = generarNivel(30 + i, NOMBRES4[i], { id: '4.' + (i + 1), tema: 'crepusculo', extras: ['maleza', 'barricada', 'arbol'], semilla: 13 }); NIVELES.push(n); REGIONES[3].ids.push(n.id); }
for (let i = 0; i < 10; i++) { const n = generarNivel(40 + i, NOMBRES5[i], { id: '5.' + (i + 1), tema: 'ceniza', extras: ['barricada', 'barricada', 'maleza', 'roca'], semilla: 17 }); NIVELES.push(n); REGIONES[4].ids.push(n.id); }
export function nivelDiario(fecha) { // desafío diario: nivel generado con la fecha como semilla
  let h = 0; for (const ch of fecha) h = (h * 31 + ch.charCodeAt(0)) | 0; const tema = ['primavera', 'otono', 'nieve', 'crepusculo', 'ceniza'][Math.abs(h) % 5], g = 8 + (Math.abs(h) % 14);
  const d = generarNivel(g, 'Desafío del día', { id: 'D' + fecha, tema, extras: tema === 'nieve' ? ['barricada', 'hielo'] : tema === 'primavera' ? [] : ['maleza', 'barricada'], semilla: Math.abs(h) % 1000 }); return d;
}

export function nivelPersonal(codigo, tema = 'primavera', dif = 1) { // niveles personalizados: el mismo código genera siempre el mismo nivel
  let h = 7; for (const ch of String(codigo).trim().toLowerCase()) h = (h * 33 + ch.charCodeAt(0)) | 0;
  return generarNivel([4, 14, 26][dif] + (Math.abs(h) % 4), 'Nivel personalizado', { id: 'D' + codigo, tema, extras: tema === 'nieve' ? ['barricada', 'hielo'] : tema === 'primavera' ? [] : ['maleza', 'barricada'], semilla: Math.abs(h) % 5000 });
}
