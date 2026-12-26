// Definición de niveles y construcción del mapa lógico. Coordenadas en casillas (x,y).
// terreno: p=pasto/bosque  a=agua  r=arena  c=camino  u=puente (sobre agua)
export const DEF_OBSTACULOS = {
  arbol:       { nombre: 'Tronco caído',    coste: { comida: 1 },              tiempo: 2.2, da: { madera: 2 }, puntos: 40 },
  roca:        { nombre: 'Roca grande',     coste: { comida: 1 },              tiempo: 2.6, da: { piedra: 2 }, puntos: 50 },
  camino_roto: { nombre: 'Camino roto',     coste: { comida: 1, piedra: 2 },   tiempo: 3.0, da: {}, puntos: 120, objetivo: 'camino' },
  puente_roto: { nombre: 'Puente roto',     coste: { comida: 1, madera: 3 },   tiempo: 3.2, da: {}, puntos: 150, objetivo: 'puente' },
};
export const NOMBRES_REC = { comida: 'Comida', madera: 'Madera', piedra: 'Piedra', oro: 'Oro' };

export const NIVELES = [{
  id: '1.1', nombre: 'El camino del puerto', cols: 30, rows: 18, tiempo: 210, trabajadores: 2,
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
  estrellas: { plata: 0.25, oro: 0.45 },
}];

export function construir(def) {
  const { cols, rows } = def;
  const t = Array.from({ length: rows }, () => Array(cols).fill('p'));
  def.rio.forEach((c, y) => { t[y][c] = 'a'; t[y][c + 1] = 'a'; });
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (t[y][x] === 'a') continue;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (t[y + dy] && t[y + dy][x + dx] === 'a') t[y][x] = 'r';
  }
  def.caminos.forEach((pl) => { for (let i = 0; i < pl.length - 1; i++) {
    const [x0, y0] = pl[i], [x1, y1] = pl[i + 1];
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) t[y][x] = 'c';
  } });
  const obstaculos = def.obstaculos.map(([tipo, x, y], i) => ({ id: 'o' + i, tipo, x, y, estado: 'activo' }));
  obstaculos.forEach((o) => { if (o.tipo === 'puente_roto') t[o.y][o.x] = 'u'; });
  const pilas = def.pilas.map(([tipo, x, y, n], i) => ({ id: 'p' + i, tipo, x, y, n }));
  const productores = def.productores.map((p) => ({ ...p, reloj: p.cada * 0.5 }));
  const ocupado = Array.from({ length: rows }, () => Array(cols).fill(false));
  const marcar = (e) => { for (let y = e.y; y < e.y + e.h; y++) for (let x = e.x; x < e.x + e.w; x++) ocupado[y][x] = true; };
  [...productores, ...def.decorados, def.castillo].forEach(marcar);
  return { def, cols, rows, terreno: t, obstaculos, pilas, productores, decorados: def.decorados, castillo: def.castillo, ocupado, inicio: def.inicio };
}

// Posición "visual" de una casilla: el camino serpentea suavemente (la lógica sigue siendo por casillas).
export function nodo(x, y) {
  const a = Math.sin(x * 1.13 + y * 0.71) * 0.26 + Math.sin(x * 0.47 - y * 1.29 + 1.7) * 0.2;
  const b = Math.cos(x * 0.83 - y * 1.07) * 0.26 + Math.sin(x * 1.51 + y * 0.53 + 0.4) * 0.18;
  return [x + 0.5 + a, y + 0.5 + b];
}
