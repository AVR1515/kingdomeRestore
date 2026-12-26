// Construcción de las capas estáticas del mundo (suelo, caminos, bosque y edificios).
import { rng, crearCanvas } from './util.js';
import * as A from './arte.js';

export const PAD = 2; // casillas de bosque alrededor del mapa

export class Mundo {
  constructor(mapa, T, dpr) {
    this.mapa = mapa; this.T = T; this.dpr = dpr;
    this.W = (mapa.cols + PAD * 2); this.H = (mapa.rows + PAD * 2);
    const tx = (c) => { c.setTransform(dpr * T, 0, 0, dpr * T, 0, 0); };
    [this.suelo, this.cs] = crearCanvas(this.W * T * dpr, this.H * T * dpr);
    [this.caminos, this.cc] = crearCanvas(this.W * T * dpr, this.H * T * dpr);
    [this.copas, this.ck] = crearCanvas(this.W * T * dpr, this.H * T * dpr);
    [this.cs, this.cc, this.ck].forEach(tx);
    this.agua = [];
    this.dibujarSuelo(); this.dibujarCaminos(); this.dibujarBosque();
  }
  tipo(x, y) { const m = this.mapa; if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return 'p'; return m.terreno[y][x]; }
  esCamino(x, y) { const t = this.tipo(x, y); return t === 'c' || t === 'u'; }

  dibujarSuelo() {
    const c = this.cs, m = this.mapa, r = rng(5);
    c.fillStyle = '#4b8a33'; c.fillRect(0, 0, this.W, this.H);
    const manchas = (x, y, cols, n, rad, a) => { for (let i = 0; i < n; i++) { const px = x + r(), py = y + r(), rr2 = rad * (0.6 + r() * 0.8), k = cols[Math.floor(r() * cols.length)];
      const g = c.createRadialGradient(px, py, 0, px, py, rr2); g.addColorStop(0, k + a); g.addColorStop(1, k + '00'); c.fillStyle = g; c.beginPath(); c.arc(px, py, rr2, 0, 7); c.fill(); } };
    const hex = (s) => s;
    for (let y = -PAD; y < m.rows + PAD; y++) for (let x = -PAD; x < m.cols + PAD; x++) {
      const t = this.tipo(x, y), X = x + PAD, Y = y + PAD;
      if (t === 'p' || t === 'c') manchas(X, Y, ['#3f7a2c', '#5fa23d', '#4e9334', '#6bb147', '#2f6a27'], 7, 0.55, '88');
    }
    // arena (rect + extensión orgánica)
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      const t = this.tipo(x, y); if (t !== 'r' && t !== 'c' && t !== 'u') continue;
      let cerca = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (this.tipo(x + dx, y + dy) === 'a') cerca = true;
      if (t === 'r' || cerca) { manchas(x + PAD, y + PAD, ['#e6cf92', '#d9bd7c', '#efdca8'], 9, 0.62, 'ee'); }
    }
    // agua
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
      const t = this.tipo(x, y); if (t !== 'a' && t !== 'u') continue;
      const X = x + PAD, Y = y + PAD;
      c.fillStyle = '#2f86cf'; c.fillRect(X - 0.02, Y - 0.02, 1.04, 1.04);
      const orilla = [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => this.tipo(x + dx, y + dy) !== 'a' && this.tipo(x + dx, y + dy) !== 'u');
      manchas(X, Y, ['#1f66ad', '#3d9be0', '#2a78c2', '#1a5a9a'], 6, 0.5, 'aa');
      if (orilla) manchas(X, Y, ['#8fd8f5', '#b9ecfa'], 5, 0.38, '77');
      if (r() > 0.55) this.agua.push([X + r(), Y + r()]);
    }
    // espuma del borde
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.03;
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) if (this.tipo(x, y) === 'a') {
      [[-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]].forEach(([dx, , x0, y0, x1, y1]) => { const t = this.tipo(x + dx, y); if (t === 'r' || t === 'c') { c.beginPath(); c.moveTo(x + PAD + x0 + (dx > 0 ? 0.04 : -0.04) * 0, y + PAD + y0); for (let k = 1; k <= 4; k++) c.lineTo(x + PAD + x0 + Math.sin(k * 2 + y) * 0.04, y + PAD + k / 4); c.stroke(); } });
    }
    // detalles: guijarros en arena, matas y flores en pasto
    for (let y = -PAD; y < m.rows + PAD; y++) for (let x = -PAD; x < m.cols + PAD; x++) {
      const t = this.tipo(x, y), X = x + PAD, Y = y + PAD;
      if (t === 'r') for (let i = 0; i < 3; i++) A.roca(c, X + r(), Y + 0.1 + r() * 0.8, 0.03 + r() * 0.03, x + y + i, false);
      if (t === 'p') { for (let i = 0; i < 3; i++) A.mataHierba(c, X + r(), Y + 0.2 + r() * 0.8, 1, x * 7 + y * 3 + i); if (r() > 0.6) A.flor(c, X + r(), Y + r(), 1.2, ['#ff6b8b', '#ffffff', '#ffb347', '#b69cff'][Math.floor(r() * 4)]); }
    }
  }

  dibujarCaminos() {
    const c = this.cc, m = this.mapa, P = PAD;
    c.clearRect(0, 0, this.W, this.H);
    const lista = []; for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) if (this.esCamino(x, y)) lista.push([x, y]);
    const forma = (ancho, extra = 0) => {
      lista.forEach(([x, y]) => {
        const cx = x + P + 0.5, cy = y + P + 0.5, h = ancho / 2;
        c.beginPath(); A.rr(c, cx - h, cy - h, ancho, ancho, 0.2); c.fill();
        if (this.esCamino(x + 1, y)) c.fillRect(cx, cy - h, 0.5 + 0.01, ancho);
        if (this.esCamino(x - 1, y)) c.fillRect(cx - 0.5 - 0.01, cy - h, 0.5, ancho);
        if (this.esCamino(x, y + 1)) c.fillRect(cx - h, cy, ancho, 0.5 + 0.01);
        if (this.esCamino(x, y - 1)) c.fillRect(cx - h, cy - 0.5 - 0.01, ancho, 0.5);
      });
    };
    c.fillStyle = 'rgba(40,28,10,.35)'; forma(1.0);
    c.fillStyle = '#7d6640'; forma(0.94);
    c.fillStyle = '#b9a47c'; forma(0.84);
    const rn = rng(17), pal = ['#d6c7a6', '#c1ae88', '#ad9a74', '#e2d6b8', '#bfae8e'];
    lista.forEach(([x, y]) => {
      const cx = x + P + 0.5, cy = y + P + 0.5, ar = { e: this.esCamino(x + 1, y), o: this.esCamino(x - 1, y), s: this.esCamino(x, y + 1), n: this.esCamino(x, y - 1) };
      for (let i = 0; i < 22; i++) {
        const u = (rn() - 0.5) * 1.0, v = (rn() - 0.5) * 1.0; let ok = Math.hypot(u, v) < 0.4;
        if (ar.e && u > 0 && Math.abs(v) < 0.4) ok = true; if (ar.o && u < 0 && Math.abs(v) < 0.4) ok = true;
        if (ar.s && v > 0 && Math.abs(u) < 0.4) ok = true; if (ar.n && v < 0 && Math.abs(u) < 0.4) ok = true;
        if (!ok) continue; const sx = 0.075 + rn() * 0.05, sy = sx * 0.72;
        c.beginPath(); c.ellipse(cx + u, cy + v, sx, sy, rn() * 0.6 - 0.3, 0, 7); c.fillStyle = pal[Math.floor(rn() * pal.length)]; c.fill();
        c.strokeStyle = 'rgba(60,40,18,.5)'; c.lineWidth = 0.012; c.stroke();
        c.beginPath(); c.ellipse(cx + u - sx * 0.2, cy + v - sy * 0.3, sx * 0.55, sy * 0.4, 0, 0, 7); c.fillStyle = 'rgba(255,255,240,.25)'; c.fill();
      }
    });
  }

  dibujarBosque() {
    const c = this.ck, m = this.mapa, r = rng(23), P = PAD;
    const items = [];
    const cerca = (x, y, d) => { for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const X = x + dx, Y = y + dy; if (this.esCamino(X, Y)) return true; if (m.pilas.some((p) => p.x === X && p.y === Y)) return true; if (m.obstaculos.some((o) => o.x === X && o.y === Y)) return true; } return false; };
    const ocupado = (x, y) => x >= 0 && y >= 0 && x < m.cols && y < m.rows && m.ocupado[y][x];
    for (let y = -P; y < m.rows + P; y++) for (let x = -P; x < m.cols + P; x++) {
      if (this.tipo(x, y) !== 'p' || ocupado(x, y)) continue;
      const adj = cerca(x, y, 1), n = adj ? (r() > 0.78 ? 1 : 0) : (r() > 0.25 ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const px = x + P + 0.15 + r() * 0.7, py = y + P + 0.35 + r() * 0.65, k = r();
        items.push({ y: py, f: () => {
          if (adj && r() > 0.5) return A.arbusto(c, px, py, 0.9 + r() * 0.4, x * 13 + y);
          if (k < 0.2) A.pino(c, px, py, 1.1 + r() * 0.5, x + y); else A.arbol(c, px, py, 1.05 + r() * 0.5, A.PALETAS[k < 0.55 ? 'verde' : k < 0.85 ? 'oscuro' : (k < 0.93 ? 'oro' : 'otono')], x * 31 + y * 7 + i);
        } });
      }
    }
    const ed = [...m.productores, ...m.decorados, m.castillo];
    ed.forEach((e) => items.push({ y: e.y + e.h + PAD, f: () => A.dibujarEdificio(c, e.tipo || 'castillo', { ...e, x: e.x + P, y: e.y + P }) }));
    items.sort((a, b) => a.y - b.y).forEach((it) => it.f());
  }
}
