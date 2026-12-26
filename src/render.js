// Capas estáticas del mundo, todo con formas orgánicas: río con meandros, caminos curvos, bosque natural.
import { rng, crearCanvas, clamp } from './util.js';
import * as A from './arte.js';
import { nodo } from './niveles.js';

export const PAD = 2; // casillas de bosque alrededor del mapa
const TEMAS = {
  primavera: { base: '#4d8d34', grandes: ['#3a7a2b', '#6cae45', '#5a9b3a', '#2f6a27', '#7bbb4d'], finas: ['#3f7a2c', '#63a83f', '#4e9334', '#7abd4d', '#2f6a27'], arena: ['#e4cd92', '#d3b878', '#b9a474'], hierba: true },
  otono: { base: '#718a2f', grandes: ['#8a7a2a', '#a8892e', '#6b8a2e', '#7a6a25', '#9a6b2a'], finas: ['#8a7a2a', '#a8892e', '#6b8a2e', '#b5762a', '#7a6a25'], arena: ['#e0c68a', '#cfb070', '#b59c68'], hierba: true },
  crepusculo: { base: '#3f7a6a', grandes: ['#2f6a5f', '#4f9a80', '#3a7a78', '#2a5a63', '#6ab59a'], finas: ['#2f6a5f', '#4f9a80', '#5a7ab0', '#7a60b0', '#2a5a63'], arena: ['#d9c8e6', '#bfa9d3', '#9f8cb8'], hierba: true },
  ceniza: { base: '#6b5a4c', grandes: ['#5a4a3e', '#7a6656', '#4c3e34', '#8a7260', '#6a4a3a'], finas: ['#5a4a3e', '#7a6656', '#8a5a3a', '#a06a42', '#4c3e34'], arena: ['#c9a878', '#b08a5c', '#8f7048'], hierba: true },
  nieve: { base: '#dde8f1', grandes: ['#ffffff', '#cfdeed', '#eaf2fa', '#b9cce0', '#f6fbff'], finas: ['#ffffff', '#d6e4f1', '#c4d6e8', '#eef5fb', '#b9cce0'], arena: ['#f1f5f9', '#d8e2ec', '#bccad8'], hierba: false },
};

export class Mundo {
  constructor(mapa, T, dpr) {
    this.mapa = mapa; this.T = T; this.dpr = dpr; this.tema = TEMAS[mapa.def.tema] || TEMAS.primavera; this.W = mapa.cols + PAD * 2; this.H = mapa.rows + PAD * 2;
    [this.suelo, this.cs] = crearCanvas(this.W * T * dpr, this.H * T * dpr);
    [this.caminos, this.cc] = crearCanvas(this.W * T * dpr, this.H * T * dpr);
    [this.copas, this.ck] = crearCanvas(this.W * T * dpr, this.H * T * dpr);
    [this.cs, this.cc, this.ck].forEach((c) => { c.setTransform(dpr * T, 0, 0, dpr * T, PAD * dpr * T, PAD * dpr * T); });
    this.geometria(); this.dibujarSuelo(); this.dibujarCaminos(); this.dibujarBosque();
  }
  esCamino(x, y) { const m = this.mapa; if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return false; const t = m.terreno[y][x]; return t === 'c' || t === 'u'; }

  // ----- geometría -----
  geometria() {
    const m = this.mapa, cc = m.def.rio.map((c) => c + 1);
    // centro del río en función de y (interpolación suave + meandro)
    this.rx = (y) => { const f = clamp(y - 0.5, 0, cc.length - 1), i = Math.floor(f), j = Math.min(i + 1, cc.length - 1), u = (1 - Math.cos((f - i) * Math.PI)) / 2;
      return cc[i] + (cc[j] - cc[i]) * u + Math.sin(y * 0.9) * 0.16 + Math.sin(y * 2.3 + 1) * 0.06; };
    // segmentos del camino (curvas)
    const segs = [], vial = [], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      if (!this.esCamino(x, y)) continue; const P = nodo(x, y), vec = [];
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (this.esCamino(x + dx, y + dy)) vec.push(mid(P, nodo(x + dx, y + dy))); });
      if (vec.length === 2) segs.push({ a: vec[0], c: P, b: vec[1] }); else if (vec.length === 0) segs.push({ a: P, b: [P[0] + 0.01, P[1]] }); else vec.forEach((v) => segs.push({ a: v, b: P }));
    }
    segs.forEach((s) => { const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) + (s.c ? 0.15 : 0), n = Math.max(2, Math.ceil(L / 0.12)); s.n = n; s.len = L;
      for (let i = 0; i <= n; i++) vial.push(this.punto(s, i / n)); });
    this.segs = segs; this.vial = vial;
  }
  punto(s, t) { const u = 1 - t; if (s.c) return [u * u * s.a[0] + 2 * u * t * s.c[0] + t * t * s.b[0], u * u * s.a[1] + 2 * u * t * s.c[1] + t * t * s.b[1]]; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; }
  distCamino(x, y) { let d = 9; for (const p of this.vial) { const q = Math.hypot(p[0] - x, p[1] - y); if (q < d) d = q; } return d; }

  // ----- suelo, río, arena -----
  dibujarSuelo() {
    const c = this.cs, m = this.mapa, r = rng(5), X0 = -PAD, X1 = m.cols + PAD, Y0 = -PAD, Y1 = m.rows + PAD;
    const th = this.tema; c.fillStyle = th.base; c.fillRect(X0, Y0, this.W, this.H);
    const mancha = (x, y, rad, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); };
    for (let i = 0; i < 160; i++) mancha(X0 + r() * this.W, Y0 + r() * this.H, 1.5 + r() * 3, th.grandes[i % 5], '66');
    for (let i = 0; i < 2600; i++) mancha(X0 + r() * this.W, Y0 + r() * this.H, 0.25 + r() * 0.5, th.finas[i % 5], '88');
    // río
    const ys = []; for (let y = Y0 - 0.5; y <= Y1 + 0.5; y += 0.08) ys.push(y);
    const ruido = (ph, a) => (y) => Math.sin(y * 2.1 + ph) * a + Math.sin(y * 4.7 + ph * 2) * a * 0.5 + Math.sin(y * 9.3 + ph * 3) * a * 0.2;
    const poli = (base, ph, a) => { const nl = ruido(ph, a), nr = ruido(ph + 2.5, a); c.beginPath(); ys.forEach((y, i) => { const x = this.rx(y) - base - nl(y); i ? c.lineTo(x, y) : c.moveTo(x, y); }); for (let i = ys.length - 1; i >= 0; i--) c.lineTo(this.rx(ys[i]) + base + nr(ys[i]), ys[i]); c.closePath(); };
    poli(2.5, 0.3, 0.22); c.fillStyle = th.arena[0]; c.fill();
    poli(2.0, 1.1, 0.16); c.fillStyle = th.arena[1]; c.fill();
    poli(1.62, 2.0, 0.1); c.fillStyle = th.arena[2]; c.fill();
    poli(1.45, 3.0, 0.08); c.fillStyle = '#f3fbff'; c.fill();
    poli(1.36, 4.0, 0.07); c.fillStyle = '#7fd2f3'; c.fill();
    poli(1.12, 5.0, 0.07); c.fillStyle = '#4aaae8'; c.fill();
    poli(0.8, 6.0, 0.08); c.fillStyle = '#2f86d2'; c.fill();
    poli(0.42, 7.0, 0.08); c.fillStyle = '#2570bd'; c.fill();
    // arena: pintitas, guijarros y juncos
    for (let i = 0; i < 700; i++) { const y = Y0 + r() * this.H, s = r() > 0.5 ? 1 : -1, x = this.rx(y) + s * (1.5 + r() * 0.9); mancha(x, y, 0.1 + r() * 0.2, ['#c9ac68', '#f1dfaa', '#b99a58'][i % 3], '88'); }
    for (let i = 0; i < 140; i++) { const y = Y0 + r() * this.H, s = r() > 0.5 ? 1 : -1, x = this.rx(y) + s * (1.55 + r() * 0.8); A.roca(c, x, y, 0.03 + r() * 0.05, i, false); }
    for (let i = 0; i < 45; i++) { const y = Y0 + r() * this.H, s = r() > 0.5 ? 1 : -1, x = this.rx(y) + s * (1.5 + r() * 0.15);
      for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + k * 0.03, y); c.quadraticCurveTo(x + k * 0.03 + s * 0.04, y - 0.15, x + k * 0.03 + s * 0.08, y - 0.3 - r() * 0.15); c.strokeStyle = '#4d9a3a'; c.lineWidth = 0.02; c.stroke(); c.beginPath(); c.ellipse(x + k * 0.03 + s * 0.08, y - 0.33, 0.015, 0.05, 0, 0, 7); c.fillStyle = '#6b4220'; c.fill(); } }
    // patios de tierra bajo los edificios
    [...m.productores, ...m.decorados].forEach((e) => { for (let i = 0; i < 14; i++) mancha(e.x + e.w / 2 + (r() - 0.5) * e.w * 1.2, e.y + e.h * 0.8 + (r() - 0.5) * 0.7, 0.45 + r() * 0.4, ['#8a6c3e', '#a38552', '#7a5c32'][i % 3], '77'); });
    // matas, flores y hierba suelta (posiciones libres, sin patrón de casillas)
    for (let i = 0; i < 1500; i++) { const x = X0 + r() * this.W, y = Y0 + r() * this.H; if (Math.abs(x - this.rx(y)) < 2.6) continue; if (!th.hierba) { if (r() > 0.97) A.roca(c, x, y, 0.05 + r() * 0.05, i, false); continue; } A.mataHierba(c, x, y, 0.8 + r() * 0.8, i); if (r() > 0.88) A.flor(c, x + r() * 0.2, y, 1.2, ['#ff6b8b', '#ffffff', '#ffb347', '#b69cff', '#ff5252'][i % 5]); }
  }

  // ----- caminos curvos -----
  dibujarCaminos() {
    const c = this.cc, segs = this.segs; c.clearRect(-PAD, -PAD, this.W, this.H);
    const trazar = (w, col) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; segs.forEach((s) => { c.beginPath(); c.moveTo(s.a[0], s.a[1]); if (s.c) c.quadraticCurveTo(s.c[0], s.c[1], s.b[0], s.b[1]); else c.lineTo(s.b[0], s.b[1]); c.stroke(); }); };
    trazar(1.12, 'rgba(25,40,10,.25)'); trazar(1.0, '#6f5832'); trazar(0.92, '#8f7647'); trazar(0.82, '#b6a27a'); trazar(0.56, 'rgba(210,195,160,.35)');
    const rn = rng(17), pal = ['#d9cba9', '#c4b18b', '#b09d77', '#e5dabb', '#c2b190', '#9e8c68'];
    segs.forEach((s) => {
      const cnt = Math.ceil(s.len * 24);
      for (let i = 0; i < cnt; i++) {
        const t = rn(), p = this.punto(s, t), q = this.punto(s, Math.min(1, t + 0.02)), ang = Math.atan2(q[1] - p[1], q[0] - p[0] || 1e-4), off = (rn() - 0.5) * 0.74;
        const x = p[0] - Math.sin(ang) * off, y = p[1] + Math.cos(ang) * off, sx = 0.07 + rn() * 0.05, sy = sx * (0.65 + rn() * 0.2);
        c.save(); c.translate(x, y); c.rotate(ang + (rn() - 0.5) * 0.6);
        c.beginPath(); c.ellipse(0, 0, sx, sy, 0, 0, 7); c.fillStyle = pal[Math.floor(rn() * pal.length)]; c.fill(); c.strokeStyle = 'rgba(55,38,16,.55)'; c.lineWidth = 0.012; c.stroke();
        c.beginPath(); c.ellipse(-sx * 0.2, -sy * 0.3, sx * 0.55, sy * 0.4, 0, 0, 7); c.fillStyle = 'rgba(255,255,240,.28)'; c.fill(); c.restore();
      }
      const bordes = Math.ceil(s.len * 6);
      for (let i = 0; i < bordes; i++) {
        const t = rn(), p = this.punto(s, t), q = this.punto(s, Math.min(1, t + 0.02)), ang = Math.atan2(q[1] - p[1], q[0] - p[0] || 1e-4), lado = rn() > 0.5 ? 1 : -1, off = lado * (0.43 + rn() * 0.06);
        const x = p[0] - Math.sin(ang) * off, y = p[1] + Math.cos(ang) * off;
        if (rn() > 0.5) A.mataHierba(c, x, y + 0.04, 0.9, i); else { c.beginPath(); c.arc(x, y, 0.04 + rn() * 0.05, 0, 7); c.fillStyle = 'rgba(95,120,50,.7)'; c.fill(); }
      }
    });
  }

  // ----- bosque natural (puntos sueltos, no una rejilla) -----
  dibujarBosque() {
    const c = this.ck, m = this.mapa, r = rng(23), pts = [], items = [], tema = m.def.tema; A.efectos.humos.length = 0; A.efectos.banderas.length = 0; A.efectos.molinos.length = 0;
    const reservados = [...m.pilas, ...m.obstaculos].map((o) => nodo(o.x, o.y)); reservados.push(nodo(...m.inicio));
    const ed = [...m.productores, ...m.decorados, m.castillo];
    const enEdificio = (x, y) => ed.some((e) => x > e.x - 0.25 && x < e.x + e.w + 0.25 && y > e.y - 0.5 && y < e.y + e.h + 0.35);
    for (let n = 0; n < 11000; n++) {
      const x = -PAD + r() * this.W, y = -PAD + r() * this.H;
      if (Math.abs(x - this.rx(y)) < 2.35 || enEdificio(x, y) || ed.some((e) => x > e.x - 1.3 && x < e.x + e.w + 1.3 && y > e.y - 0.3 && y < e.y + e.h + 1.9)) continue;
      if (reservados.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.85)) continue;
      const d = this.distCamino(x, y); if (d < 0.62) continue;
      if (r() > clamp((d - 0.62) / 2.4, 0.04, 1)) continue;
      const sp = 0.5 + r() * 0.14; if (pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < sp)) continue;
      pts.push([x, y, d]);
    }
    this.arboles = [];
    pts.forEach(([x, y, d], i) => { const k = r(), s = Math.round((1.0 + r() * 0.55) * 4) / 4, v = i % 4, rb = r();
      let tipo, pal = null, sz = s;
      if (tema === 'nieve') { if (k < 0.6) tipo = 'pinoNieve'; else { tipo = 'arbol'; pal = 'nieve'; sz = s * 0.95; } }
      else if (tema === 'crepusculo' || tema === 'ceniza') { if (d < 1.4 && k > 0.6) { tipo = 'arbusto'; sz = Math.round((0.8 + rb * 0.5) * 4) / 4; } else if (k < 0.18) tipo = 'pino'; else { tipo = 'arbol'; pal = tema === 'crepusculo' ? (k < 0.45 ? 'magia' : k < 0.75 ? 'azul' : 'oscuro') : (k < 0.5 ? 'brasa' : k < 0.85 ? 'seco' : 'otono'); } }
      else if (d < 1.4 && k > 0.55) { tipo = 'arbusto'; sz = Math.round((0.8 + rb * 0.5) * 4) / 4; }
      else if (k < (tema === 'otono' ? 0.12 : 0.2)) tipo = 'pino';
      else { tipo = 'arbol'; pal = tema === 'otono' ? (k < 0.4 ? 'otono' : k < 0.65 ? 'oro' : k < 0.85 ? 'verde' : 'oscuro') : (k < 0.58 ? 'verde' : k < 0.86 ? 'oscuro' : (k < 0.94 ? 'oro' : 'otono')); }
      this.arboles.push({ x, y, tipo, pal, v, s: sz, ph: r() * 6.28 }); });
    this.arboles.sort((p, q) => p.y - q.y);
    this.arboles.forEach((a) => { const k = a.tipo === 'arbusto' ? 0.55 : 1; A.suave(c, a.x + 0.38 * a.s * k, a.y + 0.03, 0.8 * a.s * k, 0.2 * a.s * k, 0.3); });
    // rocas sueltas, tocones y arbustos a media sombra
    for (let n = 0; n < 160; n++) { const x = -PAD + r() * this.W, y = -PAD + r() * this.H; if (Math.abs(x - this.rx(y)) < 2.2 || enEdificio(x, y) || this.distCamino(x, y) < 0.7) continue; const k = r();
      items.push({ y, f: () => (k < 0.5 ? A.roca(c, x, y + 0.1, 0.1 + r() * 0.14, n) : k < 0.8 ? A.arbusto(c, x, y, 0.6 + r() * 0.4, n) : A.tronco(c, x, y, 0.35, 0.07, r() * 0.4 - 0.2)) }); }
    ed.forEach((e) => items.push({ y: e.y + e.h, f: () => A.dibujarEdificio(c, e.tipo || 'castillo', e) }));
    items.sort((a, b) => a.y - b.y).forEach((it) => it.f());
    this.humos = A.efectos.humos.slice(); this.banderas = A.efectos.banderas.slice(); this.molinos = A.efectos.molinos.slice();
  }

  // ----- árboles animados: sprites en caché, se dibujan cada fotograma con balanceo -----
  spriteArbol(a) {
    const key = `${a.tipo}|${a.pal}|${a.v}|${a.s}`; this.cache = this.cache || new Map(); let sp = this.cache.get(key); if (sp) return sp;
    const s = a.s, hw = 0.8 * s, up = 1.75 * s, dn = 0.3 * s, w = hw * 2, h = up + dn, k = this.T * this.dpr;
    const [cv, g] = crearCanvas(Math.ceil(w * k), Math.ceil(h * k)); g.setTransform(k, 0, 0, k, hw * k, up * k);
    const seed = a.v * 11 + 3;
    if (a.tipo === 'pinoNieve') A.pinoNieve(g, 0, 0, s); else if (a.tipo === 'pino') A.pino(g, 0, 0, s, seed); else if (a.tipo === 'arbusto') A.arbusto(g, 0, 0, s, seed);
    else A.arbol(g, 0, 0, s, a.pal === 'nieve' ? ['#f6fafd', '#c5d8e8', '#8fa9c0'] : A.PALETAS[a.pal], seed);
    sp = { cv, hw, up, w, h }; this.cache.set(key, sp); return sp;
  }
  dibujarArboles(g, t, vis) {
    const amp = { arbusto: 0.012, pino: 0.022, pinoNieve: 0.02, arbol: 0.034 };
    for (const a of this.arboles) {
      if (a.x < vis.x0 - 1.5 || a.x > vis.x1 + 1.5 || a.y < vis.y0 - 0.5 || a.y > vis.y1 + 2.4) continue;
      const sp = this.spriteArbol(a), sk = (Math.sin(t * 1.5 + a.ph + a.x * 0.35) * 0.65 + Math.sin(t * 0.55 - a.x * 0.15 + a.y * 0.1) * 0.9) * amp[a.tipo];
      g.save(); g.translate(a.x, a.y); g.transform(1, 0, sk, 1, 0, 0); g.drawImage(sp.cv, -sp.hw, -sp.up, sp.w, sp.h); g.restore();
    }
  }
}
