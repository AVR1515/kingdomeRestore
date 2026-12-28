// Capas estáticas del mundo, todo con formas orgánicas: río con meandros, caminos curvos, bosque natural.
import { rng, crearCanvas, clamp } from './util.js';
import * as A from './arte.js';
const rr = A.rr; const lgr = (c, x, y) => { const g = c.createRadialGradient(x - 0.04, y - 0.05, 0, x, y, 0.15); g.addColorStop(0, '#f0d878'); g.addColorStop(1, '#c0993a'); return g; };
import { nodo, muestrearRio, radialLago, dentroLago, vecAgua } from './niveles.js';

export const PAD = 2; // casillas de bosque alrededor del mapa
const TEMAS = {
  primavera: { base: '#5f9a3c', grandes: ['#4f8a33', '#7ab84a', '#69a63f', '#437d2c', '#8cc552'], finas: ['#528c34', '#74b045', '#5f9a38', '#88c050', '#437d2c'], arena: ['#e4cd92', '#d3b878', '#b9a474'], hierba: true },
  otono: { base: '#7c8238', grandes: ['#948436', '#b39238', '#718a38', '#826a2a', '#a06c30'], finas: ['#948436', '#b39238', '#718a38', '#b8782c', '#826a2a'], arena: ['#e0c68a', '#cfb070', '#b59c68'], hierba: true },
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
    this.semilla = (m0 => { let h = 0; for (const ch of String(m0.def.id)) h = (h * 31 + ch.charCodeAt(0)) % 997; return h; })(mapa); this.geometria(); this.planificarTerreno(); this.dibujarSuelo(); this.dibujarRelieve(); this.dibujarCaminos(); this.dibujarBosque();
  }
  esCamino(x, y) { const m = this.mapa; if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return false; const t = m.terreno[y][x]; return t === 'c' || t === 'u'; }

  // ----- geometría -----
  geometria() {
    const m = this.mapa; this.prepararAgua();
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
  prepararAgua() {
    const m = this.mapa, S = 4, gx0 = -PAD - 1, gy0 = -PAD - 1, gw = (m.cols + 2 * PAD + 2) * S, gh = (m.rows + 2 * PAD + 2) * S, d = new Float32Array(gw * gh).fill(9);
    const v = this.vec = vecAgua(m.def); v.rios.forEach((rio) => { rio.dense = muestrearRio(rio.pts, 0.1); });
    this.aguaC = m.agua.filter(([x, y]) => x >= -1 && y >= -1 && x <= m.cols && y <= m.rows);
    const discos = []; v.rios.forEach((rio) => rio.dense.forEach((q, i) => { if (i % 2 === 0) discos.push(q); }));
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = gx0 + (i + 0.5) / S, y = gy0 + (j + 0.5) / S; let q = 9;
      for (const o of discos) { const dx = o.x - x, dy = o.y - y; if (Math.abs(dx) > 6 || Math.abs(dy) > 6) continue; const h = Math.hypot(dx, dy) - o.w / 2; if (h < q) q = h; }
      for (const l of v.lagos) { const ca = Math.cos(l.ang), sa = Math.sin(l.ang), dx = x - l.x, dy = y - l.y, u = dx * ca + dy * sa, w = -dx * sa + dy * ca, a = Math.atan2(w / l.ry, u / l.rx), h = (Math.hypot(u / l.rx, w / l.ry) - radialLago(l, a)) * Math.min(l.rx, l.ry); if (h < q) q = h; }
      d[j * gw + i] = Math.max(0, q); }
    this.dg = { S, gx0, gy0, gw, gh, d };
    // orillas para la espuma animada
    this.orillas = []; const inM = (x, y) => x > -PAD && y > -PAD && x < m.cols + PAD && y < m.rows + PAD;
    v.rios.forEach((rio) => { for (let i = 0; i < rio.dense.length; i += 4) { const q = rio.dense[i]; [1, -1].forEach((sg) => { const x = q.x + q.nx * sg * (q.w / 2 + 0.05), y = q.y + q.ny * sg * (q.w / 2 + 0.05); if (inM(x, y)) this.orillas.push({ x, y, tx: q.tx, ty: q.ty, nx: q.nx * sg, ny: q.ny * sg, ph: i * 0.37 + sg }); }); } });
    v.lagos.forEach((l) => { const n = Math.ceil((l.rx + l.ry) * 4); for (let k = 0; k < n; k++) { const a = k / n * 6.2832, f = radialLago(l, a), ex = Math.cos(a) * l.rx * f, ey = Math.sin(a) * l.ry * f, ca = Math.cos(l.ang), sa = Math.sin(l.ang), x = l.x + ex * ca - ey * sa, y = l.y + ex * sa + ey * ca; const nx = Math.cos(a) / l.rx, ny = Math.sin(a) / l.ry, nl = Math.hypot(nx, ny), ux = (nx * ca - ny * sa) / nl, uy = (nx * sa + ny * ca) / nl; if (inM(x, y)) this.orillas.push({ x, y, tx: -uy, ty: ux, nx: ux, ny: uy, ph: k * 0.9 }); } });
  }
  dAgua(x, y) { const g = this.dg, i = clamp(Math.floor((x - g.gx0) * g.S), 0, g.gw - 1), j = clamp(Math.floor((y - g.gy0) * g.S), 0, g.gh - 1); return g.d[j * g.gw + i]; }
  // densidad de bosque: manchas grandes y suaves (arboledas y praderas abiertas)
  arboleda(x, y) { const v = (Math.sin(x * 0.37 + 1.3 + this.semilla) * Math.cos(y * 0.45 + 0.4) + 0.7 * Math.sin(x * 0.83 - y * 0.69 + 2 + this.semilla * 2) + 0.35 * Math.sin(x * 1.7 + y * 1.3)) / 2.05; return clamp((v * 0.5 + 0.5 - 0.3) * 2.6, 0, 1); }
  punto(s, t) { const u = 1 - t; if (s.c) return [u * u * s.a[0] + 2 * u * t * s.c[0] + t * t * s.b[0], u * u * s.a[1] + 2 * u * t * s.c[1] + t * t * s.b[1]]; return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]; }
  // Desplaza visualmente las casas, molinos y pozos que quedarían encima del camino (los caminos van suavizados y pueden rozar el edificio)
  apartar(e) {
    // Aleja visualmente casas, molinos y pozos del camino: busca la posición válida más cercana (la huella incluye tejado y fachada)
    if (!['casa', 'molino', 'pozo'].includes(e.tipo)) return e;
    if (e._ap) return e._ap;
    let MIN = e.tipo === 'pozo' ? 0.8 : 1.05; const otros = (this._ed || []).filter((q) => q !== e && q.tipo !== 'castillo' || (q.tipo === 'castillo' && q !== e));
    const libre = (o) => { for (let x = o.x - 0.35; x <= o.x + o.w + 0.55; x += 0.3) for (let y = o.y + 0.1; y <= o.y + o.h + 0.4; y += 0.3) if (this.distCamino(x, y) < MIN) return false;
      if (this.dAgua(o.x + o.w / 2, o.y + o.h / 2) < 1.2) return false;
      return !otros.some((q) => o.x < q.x + q.w + 0.3 && o.x + o.w > q.x - 0.3 && o.y < q.y + q.h + 0.2 && o.y + o.h > q.y - 0.2); };
    let res = e;
    if (!libre(e)) for (const [radio, minimo] of [[3, MIN], [6, MIN], [6, 0.85]]) { MIN = minimo; let mejor = null, md = 99; for (let dy = -radio; dy <= radio; dy += 0.25) for (let dx = -radio; dx <= radio; dx += 0.25) { const d = Math.hypot(dx, dy * 1.2); if (d >= md) continue; const o = { ...e, x: e.x + dx, y: e.y + dy }; if (o.x < 0.3 || o.y < 0.8 || o.x + o.w > this.mapa.cols - 0.3 || o.y + o.h > this.mapa.rows - 0.3) continue; if (libre(o)) { md = d; mejor = o; } } if (mejor) { res = mejor; break; } }
    e._ap = res; return res;
  }
  distCamino(x, y) { let d = 9; for (const p of this.vial) { const q = Math.hypot(p[0] - x, p[1] - y); if (q < d) d = q; } return d; }

  // ----- suelo, río, arena -----
  dibujarSuelo() {
    const c = this.cs, m = this.mapa, r = rng(5), X0 = -PAD, X1 = m.cols + PAD, Y0 = -PAD, Y1 = m.rows + PAD;
    const th = this.tema; c.fillStyle = th.base; c.fillRect(X0, Y0, this.W, this.H);
    const mancha = (x, y, rad, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); };
    for (let i = 0; i < 160; i++) mancha(X0 + r() * this.W, Y0 + r() * this.H, 1.5 + r() * 3, th.grandes[i % 5], '66');
    if (th.hierba) { const mac = ['#a9a24a', '#c4b95a', '#8a7a42', '#2e6a30', '#9a8a52', '#6fa83e', '#3f7a3a']; for (let i = 0; i < 70; i++) mancha(X0 + r() * this.W, Y0 + r() * this.H, 2.6 + r() * 4.6, mac[i % mac.length], i % 7 === 3 ? '70' : '4a'); }
    for (let i = 0; i < 2600; i++) mancha(X0 + r() * this.W, Y0 + r() * this.H, 0.25 + r() * 0.5, th.finas[i % 5], '88');
    // agua: ríos de ancho variable (círculos a lo largo de una curva) y lagos orgánicos, con orillas distintas en cada capa
    const ruidoR = (q, ph, amp) => Math.sin(q.s * 1.9 + ph) * amp + Math.sin(q.s * 4.3 + ph * 2) * amp * 0.55 + Math.sin(q.s * 8.7 + ph * 3) * amp * 0.25;
    const capaRio = (extra, esc, col, ph, amp) => { c.beginPath(); this.vec.rios.forEach((rio) => rio.dense.forEach((q) => { const rad = Math.max(0.05, q.w / 2 * esc + extra + ruidoR(q, ph, amp)); c.moveTo(q.x + rad, q.y); c.arc(q.x, q.y, rad, 0, 6.2832); })); c.fillStyle = col; c.fill(); };
    const capaLago = (extra, esc, col, ph, amp) => { this.vec.lagos.forEach((l) => { const ca = Math.cos(l.ang), sa = Math.sin(l.ang); c.beginPath(); for (let k = 0; k <= 72; k++) { const a = k / 72 * 6.2832, f = radialLago(l, a) * esc, nn = Math.sin(a * 6 + ph) * amp + Math.sin(a * 11 + ph * 2) * amp * 0.5, ex = Math.cos(a) * (l.rx * f + extra + nn), ey = Math.sin(a) * (l.ry * f + extra + nn); const x = l.x + ex * ca - ey * sa, y = l.y + ex * sa + ey * ca; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); c.fillStyle = col; c.fill(); }); };
    [[1.1, 1, th.arena[0], 0.3, 0.2], [0.76, 1, th.arena[1], 1.1, 0.16], [0.44, 1, th.arena[2], 2.0, 0.13], [0.1, 1, 'rgba(235,248,250,.85)', 3.0, 0.1], [0, 1, '#58b4c8', 4.0, 0.09], [0, 0.84, '#2f86b4', 5.0, 0.11], [0, 0.62, '#1f5f9c', 6.0, 0.14], [0, 0.4, '#16477f', 7.0, 0.14], [0, 0.2, '#0f3366', 8.0, 0.12]].forEach((L) => { capaRio(...L); capaLago(...L); });
    // pasarelas de madera decorativas sobre los tramos estrechos de arroyo (lejos de caminos y edificios)
    { const cand = []; this.vec.rios.forEach((rio, ri) => { for (let i = 20; i < rio.dense.length - 20; i += 6) { const q = rio.dense[i]; if (q.w < 0.7 || q.w > 2.0 || q.x < 1 || q.y < 1 || q.x > m.cols - 1 || q.y > m.rows - 1) continue; if (this.distCamino(q.x, q.y) < 1.6) continue; if ([...m.productores, ...m.decorados, m.castillo, ...(m.cabana ? [m.cabana] : [])].some((e) => q.x > e.x - 1.2 && q.x < e.x + e.w + 1.2 && q.y > e.y - 1.2 && q.y < e.y + e.h + 1.2)) continue; cand.push(q); } });
      const rp = rng(4242), esc = []; for (let n = 0; n < 2 && cand.length; n++) { const q = cand.splice(Math.floor(rp() * cand.length), 1)[0]; if (esc.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 5)) continue; esc.push(q); }
      esc.forEach((q) => { const L = q.w + 0.9, Wd = 0.5, ang = Math.atan2(q.ny, q.nx); c.save(); c.translate(q.x, q.y); c.rotate(ang);
        c.fillStyle = 'rgba(0,25,50,.35)'; c.fillRect(-L / 2 + 0.04, -Wd / 2 + 0.1, L, Wd); // sombra sobre el agua
        [-1, 1].forEach((sg) => { c.fillStyle = '#4a2f16'; c.fillRect(-L / 2, sg * Wd / 2 - 0.04, L, 0.08); });
        const np = Math.round(L / 0.1); for (let i = 0; i < np; i++) { const x0 = -L / 2 + i * L / np; c.fillStyle = i % 2 ? '#b98a52' : '#a97b46'; c.fillRect(x0, -Wd / 2, L / np - 0.012, Wd); c.fillStyle = 'rgba(255,230,170,.25)'; c.fillRect(x0, -Wd / 2, L / np - 0.012, 0.03); }
        c.strokeStyle = 'rgba(30,16,6,.85)'; c.lineWidth = 0.022; c.strokeRect(-L / 2, -Wd / 2, L, Wd);
        [-1, 1].forEach((sg) => { c.strokeStyle = '#6e4a24'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-L / 2, sg * Wd / 2); c.lineTo(L / 2, sg * Wd / 2); c.stroke(); [-L / 2 + 0.04, 0, L / 2 - 0.04].forEach((px) => { c.fillStyle = '#4a2f16'; c.fillRect(px - 0.03, sg * Wd / 2 - 0.035, 0.06, 0.07); }); });
        c.restore(); }); }
    // rocas con espuma en el río y nenúfares en los lagos
    { const rw = rng(77); this.vec.rios.forEach((rio) => { for (let i = 25; i < rio.dense.length; i += 30 + Math.floor(rw() * 40)) { const q = rio.dense[i]; if (q.w < 1.6) continue; const off = (rw() - 0.5) * q.w * 0.7, x = q.x + q.nx * off, y = q.y + q.ny * off; if (x < -1 || y < -1 || x > m.cols + 1 || y > m.rows + 1) continue; c.beginPath(); c.ellipse(x, y + 0.05, 0.34, 0.2, 0, 0, 7); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.04; c.stroke(); c.beginPath(); c.ellipse(x, y + 0.05, 0.25, 0.14, 0, 0, 7); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(); A.roca(c, x, y, 0.14 + rw() * 0.1, i, false); if (rw() < 0.5) A.roca(c, x + 0.17, y + 0.05, 0.08, i + 1, false); } });
      this.vec.lagos.forEach((l) => { for (let k = 0; k < Math.floor(l.rx * l.ry * 1.4); k++) { const a = rw() * 6.28, d = Math.sqrt(rw()) * 0.62, ca = Math.cos(l.ang), sa = Math.sin(l.ang), ex = Math.cos(a) * l.rx * d, ey = Math.sin(a) * l.ry * d, x = l.x + ex * ca - ey * sa, y = l.y + ex * sa + ey * ca, sz = 0.1 + rw() * 0.08; c.beginPath(); c.ellipse(x, y, sz * 1.4, sz, 0, 0.35, 6.0); c.lineTo(x, y); c.fillStyle = '#3f9a3a'; c.fill(); c.strokeStyle = 'rgba(15,60,20,.6)'; c.lineWidth = 0.01; c.stroke(); if (rw() < 0.4) { c.beginPath(); c.arc(x - 0.02, y - 0.02, 0.03, 0, 7); c.fillStyle = rw() < 0.5 ? '#ff9ec0' : '#ffffff'; c.fill(); } } }); }
    // arena: pintitas, guijarros y juncos
    for (let i = 0; i < 1400; i++) { const x = X0 + r() * this.W, y = Y0 + r() * this.H, dd = this.dAgua(x, y); if (dd < 0.5 || dd > 1.45) { r(); continue; } mancha(x, y, 0.1 + r() * 0.2, ['#c9ac68', '#f1dfaa', '#b99a58'][i % 3], '88'); }
    for (let i = 0; i < 280; i++) { const x = X0 + r() * this.W, y = Y0 + r() * this.H, dd = this.dAgua(x, y); if (dd < 0.55 || dd > 1.4) continue; A.roca(c, x, y, 0.03 + r() * 0.05, i, false); }
    for (let i = 0; i < 150; i++) { const x = X0 + r() * this.W, y = Y0 + r() * this.H, dd = this.dAgua(x, y), s = r() > 0.5 ? 1 : -1; if (dd < 0.5 || dd > 0.68) continue;
      for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x + k * 0.03, y); c.quadraticCurveTo(x + k * 0.03 + s * 0.04, y - 0.15, x + k * 0.03 + s * 0.08, y - 0.3 - r() * 0.15); c.strokeStyle = '#4d9a3a'; c.lineWidth = 0.02; c.stroke(); c.beginPath(); c.ellipse(x + k * 0.03 + s * 0.08, y - 0.33, 0.015, 0.05, 0, 0, 7); c.fillStyle = '#6b4220'; c.fill(); } }
    // manchas de flores en las praderas
    { const cols = ['#ff6b8b', '#ffffff', '#ffb347', '#b69cff', '#ff5252', '#ffe066']; for (let n = 0; n < 420 && th.hierba; n++) { const x = X0 + r() * this.W, y = Y0 + r() * this.H; if (this.arboleda(x, y) > 0.3 || this.dAgua(x, y) < 1.7) continue; const col = cols[Math.floor(r() * cols.length)], k = 5 + Math.floor(r() * 8); for (let q = 0; q < k; q++) A.flor(c, x + (r() - 0.5) * 0.8, y + (r() - 0.5) * 0.5, 1.1 + r() * 0.5, col); } }
    // patios de tierra bajo los edificios
    [...m.productores, ...m.decorados].forEach((e) => { for (let i = 0; i < 14; i++) mancha(e.x + e.w / 2 + (r() - 0.5) * e.w * 1.2, e.y + e.h * 0.8 + (r() - 0.5) * 0.7, 0.45 + r() * 0.4, ['#8a6c3e', '#a38552', '#7a5c32'][i % 3], '77'); });
    // matas, flores y hierba suelta (posiciones libres, sin patrón de casillas)
    for (let i = 0; i < 1500; i++) { const x = X0 + r() * this.W, y = Y0 + r() * this.H; if (this.dAgua(x, y) < 1.6) continue; if (!th.hierba) { if (r() > 0.97) A.roca(c, x, y, 0.05 + r() * 0.05, i, false); continue; } A.mataHierba(c, x, y, 0.8 + r() * 0.8, i); if (r() > 0.88) A.flor(c, x + r() * 0.2, y, 1.2, ['#ff6b8b', '#ffffff', '#ffb347', '#b69cff', '#ff5252'][i % 5]); }
  }

  // ----- caminos curvos -----
  // cadenas de camino: recorre las casillas de camino y suaviza cada tramo con curvas (corte de esquinas) para quitar el aspecto de rejilla
  cadenas() {
    const m = this.mapa, key = (x, y) => x + ',' + y, nb = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => this.esCamino(a, b));
    const vis = new Set(), out = [];
    const chaikin = (P, it) => { for (let k = 0; k < it; k++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; } return P; };
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) { if (!this.esCamino(x, y)) continue; const n0 = nb(x, y); if (n0.length === 2) continue;
      if (!n0.length) { const P = nodo(x, y); out.push([[P[0] - 0.1, P[1]], [P[0] + 0.1, P[1]]]); continue; }
      n0.forEach(([nx, ny]) => { if (vis.has(key(x, y) + '>' + key(nx, ny))) return; const cel = [[x, y]]; let px = x, py = y, cx = nx, cy = ny;
        for (;;) { vis.add(key(px, py) + '>' + key(cx, cy)); vis.add(key(cx, cy) + '>' + key(px, py)); cel.push([cx, cy]); const nn = nb(cx, cy).filter(([a, b]) => !(a === px && b === py)); if (nn.length !== 1) break; px = cx; py = cy; [cx, cy] = nn[0]; }
        out.push(chaikin(cel.map(([a, b]) => nodo(a, b)), 4)); }); }
    return out;
  }
  dibujarCaminos() {
    const c = this.cc, segs = this.segs; c.clearRect(-PAD, -PAD, this.W, this.H);
    // línea central densa con ondulación suave (sin tramos rectos perfectos) y ancho irregular
    const F = (x, y) => [Math.sin(x * 2.1 + y * 1.3) * 0.09 + Math.sin(y * 3.3 - x * 1.1 + 1) * 0.06, Math.cos(x * 1.4 - y * 2.2) * 0.09 + Math.sin(x * 3.1 + y * 1.7) * 0.06];
    const cadenas = this.cadenas(), pts = []; cadenas.forEach((ch) => ch.forEach((q) => { const f = F(q[0], q[1]); pts.push([q[0] + f[0] * 0.6, q[1] + f[1] * 0.6]); }));
    const m0 = this.mapa, rad = (x, y) => 0.42 + Math.sin(x * 2.3 + y * 1.7) * 0.022 + Math.sin(x * 5.1 - y * 3.9) * 0.012;
    const capa = (extra, col, sc = 1) => { c.beginPath(); pts.forEach((p) => { const r = Math.max(0.03, rad(p[0], p[1]) * sc + extra); c.moveTo(p[0] + r, p[1]); c.arc(p[0], p[1], r, 0, 6.2832); }); c.fillStyle = col; c.fill(); };
    capa(0.42, 'rgba(120,96,56,.07)'); capa(0.3, 'rgba(120,96,56,.10)'); capa(0.2, 'rgba(130,104,62,.16)'); capa(0.1, 'rgba(150,122,76,.34)'); capa(0.0, '#bf9f66'); capa(-0.06, '#cdb27a'); capa(-0.2, '#d9c08c', 0.9); capa(-0.34, 'rgba(232,214,170,.5)', 0.8);
    // plazas de tierra pisada en las bifurcaciones y explanada empedrada ante el castillo
    { const cr = rng(31), plaza = (x, y, R, emp) => { const g = (rr2, col) => { c.beginPath(); for (let k = 0; k <= 40; k++) { const an = k / 40 * 6.2832, q = rr2 * (1 + Math.sin(an * 3 + x) * 0.07 + Math.sin(an * 5 + y) * 0.05); k ? c.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q * 0.9) : c.moveTo(x + q, y); } c.closePath(); c.fillStyle = col; c.fill(); };
        g(R + 0.22, emp ? 'rgba(90,70,40,.2)' : 'rgba(130,104,62,.14)'); g(R + 0.1, emp ? 'rgba(90,70,40,.3)' : 'rgba(140,112,68,.3)'); g(R, emp ? '#a8a091' : '#b99a62'); g(R * 0.9, emp ? '#bcb4a2' : '#c8ab72');
        if (emp) { for (let i = 0; i < 70; i++) { const an = cr() * 6.28, d = Math.sqrt(cr()) * R * 0.88, sx = 0.1 + cr() * 0.07; c.save(); c.translate(x + Math.cos(an) * d, y + Math.sin(an) * d * 0.9); c.rotate(cr() * 0.4); rr(c, -sx, -sx * 0.6, sx * 2, sx * 1.2, 0.03); c.fillStyle = ['#cdc8bb', '#a9a396', '#bfb9ab', '#d8d3c6'][Math.floor(cr() * 4)]; c.fill(); c.strokeStyle = 'rgba(50,45,38,.55)'; c.lineWidth = 0.012; c.stroke(); c.restore(); } } };
      for (let y = 0; y < m0.rows; y++) for (let x = 0; x < m0.cols; x++) { if (!this.esCamino(x, y)) continue; let n = 0; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (this.esCamino(x + dx, y + dy)) n++; });  }
      if (m0.castillo) { const P = nodo(m0.castillo.x + 1, m0.castillo.y + 3); plaza(P[0], P[1] + 0.1, 0.95, true); } }
    // rodadas de carreta y hierba en el centro
    cadenas.forEach((ch) => { if (ch.length < 4) return; for (const off of [-0.13, 0.13]) { c.beginPath(); for (let i = 0; i < ch.length; i++) { const p1 = ch[Math.min(ch.length - 1, i + 1)], q0 = ch[Math.max(0, i - 1)], dx = p1[0] - q0[0], dy = p1[1] - q0[1], l = Math.hypot(dx, dy) || 1, f = F(ch[i][0], ch[i][1]), x = ch[i][0] + f[0] * 0.6 - dy / l * off, y = ch[i][1] + f[1] * 0.6 + dx / l * off; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = 'rgba(105,78,40,.26)'; c.lineWidth = 0.045; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); } });
    const rn = rng(17), pal = ['#d9cba9', '#c4b18b', '#b09d77', '#e5dabb', '#a8946c'];
    // tierra moteada, guijarros sueltos y piedras planas
    for (let i = 0; i < pts.length * 1.6; i++) { const p = pts[Math.floor(rn() * pts.length)], a = rn() * 6.28, d = Math.sqrt(rn()) * 0.4, x = p[0] + Math.cos(a) * d, y = p[1] + Math.sin(a) * d; c.beginPath(); c.arc(x, y, 0.012 + rn() * 0.02, 0, 7); c.fillStyle = rn() < 0.5 ? 'rgba(110,82,44,.45)' : 'rgba(240,225,185,.5)'; c.fill(); }
    for (let i = 0; i < pts.length * 0.22; i++) { const p = pts[Math.floor(rn() * pts.length)], a = rn() * 6.28, d = Math.sqrt(rn()) * 0.38, sx = 0.05 + rn() * 0.06; c.save(); c.translate(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d); c.rotate(rn() * 3); c.beginPath(); c.ellipse(0, 0, sx, sx * (0.6 + rn() * 0.2), 0, 0, 7); c.fillStyle = pal[Math.floor(rn() * pal.length)]; c.fill(); c.strokeStyle = 'rgba(55,38,16,.5)'; c.lineWidth = 0.011; c.stroke(); c.beginPath(); c.ellipse(-sx * 0.2, -sx * 0.2, sx * 0.5, sx * 0.3, 0, 0, 7); c.fillStyle = 'rgba(255,255,240,.3)'; c.fill(); c.restore(); }
    // hierba y matas que invaden los bordes
    for (let i = 0; i < pts.length; i += 5) { const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], ang = Math.atan2(q[1] - p[1], q[0] - p[0] || 1e-4), lado = rn() > 0.5 ? 1 : -1, r0 = rad(p[0], p[1]) + 0.02 + rn() * 0.08, x = p[0] - Math.sin(ang) * lado * r0, y = p[1] + Math.cos(ang) * lado * r0; if (rn() > 0.55) A.mataHierba(c, x, y + 0.04, 1 + rn() * 0.6, i); else { c.beginPath(); c.arc(x, y, 0.03 + rn() * 0.05, 0, 7); c.fillStyle = 'rgba(105,150,55,.75)'; c.fill(); } }
  }

  // ----- bosque natural (puntos sueltos, no una rejilla) -----
  dibujarBosque() {
    const c = this.ck, m = this.mapa, r = rng(23), pts = [], items = [], tema = m.def.tema; A.efectos.humos.length = 0; A.efectos.banderas.length = 0; A.efectos.molinos.length = 0;
    const reservados = [...m.pilas, ...m.obstaculos].map((o) => nodo(o.x, o.y)); reservados.push(nodo(...m.inicio));
    const ed = [...m.productores, ...m.decorados, m.castillo, ...(m.cabana ? [m.cabana] : []), ...(this.aldea || [])]; this._ed = ed;
    const enEdificio = (x, y) => ed.some((e) => x > e.x - 0.25 && x < e.x + e.w + 0.25 && y > e.y - 0.5 && y < e.y + e.h + 0.35);
    for (let n = 0; n < 11000; n++) {
      const x = -PAD + r() * this.W, y = -PAD + r() * this.H;
      if (this.dAgua(x, y) < 1.35 || enEdificio(x, y) || ed.some((e) => x > e.x - 1.3 && x < e.x + e.w + 1.3 && y > e.y - 0.3 && y < e.y + e.h + 1.9)) continue;
      if (reservados.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.85)) continue;
      if (this.enMeseta(x, y, 1.18) || this.enCampo(x, y)) continue;
      const d = this.distCamino(x, y); if (d < 0.78) continue;
      const fuera = x < -0.2 || y < -0.2 || x > m.cols + 0.2 || y > m.rows + 0.2, gr = this.arboleda(x, y); let prob = (d < 1.7 ? 0.1 : d < 3.2 ? 0.3 : 0.7) * (fuera ? 0.32 + gr * 0.45 : 0.08 + gr * 0.85); if (this.claros.some((o) => Math.hypot(x - o.x, (y - o.y) * 1.2) < o.rad)) prob *= 0.05;
      if (r() > prob) continue;
      const sp = 0.85 + r() * 0.35 - gr * 0.12; if (pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < sp)) continue;
      pts.push([x, y, d]);
    }
    this.arboles = [];
    pts.forEach(([x, y, d], i) => { const k = r(), s = Math.round((0.8 + r() * 0.5) * 4) / 4, v = i % 4, rb = r();
      let tipo, pal = null, sz = s;
      if (tema === 'nieve') { if (k < 0.6) tipo = 'pinoNieve'; else { tipo = 'arbol'; pal = 'nieve'; sz = s * 0.95; } }
      else if (tema === 'crepusculo' || tema === 'ceniza') { if (d < 1.4 && k > 0.6) { tipo = 'arbusto'; sz = Math.round((0.8 + rb * 0.5) * 4) / 4; } else if (k < 0.18) tipo = 'pino'; else { tipo = 'arbol'; pal = tema === 'crepusculo' ? (k < 0.45 ? 'magia' : k < 0.75 ? 'azul' : 'oscuro') : (k < 0.5 ? 'brasa' : k < 0.85 ? 'seco' : 'otono'); } }
      else if (d < 1.4 && k > 0.55) { tipo = 'arbusto'; sz = Math.round((0.8 + rb * 0.5) * 4) / 4; }
      else if (k < (tema === 'otono' ? 0.12 : 0.2)) tipo = 'pino';
      else { tipo = 'arbol'; pal = tema === 'otono' ? (k < 0.4 ? 'otono' : k < 0.65 ? 'oro' : k < 0.85 ? 'verde' : 'oscuro') : (k < 0.58 ? 'verde' : k < 0.86 ? 'oscuro' : (k < 0.94 ? 'oro' : 'otono')); }
      this.arboles.push({ x, y, tipo, pal, v, s: sz, ph: r() * 6.28 }); });
    this.mesetas.forEach((o, i) => { if (o.castillo) return; const rm = rng(300 + i); for (let k = 0; k < 2 + Math.floor(o.rx * 1.6); k++) { const a = rm() * 6.28, d = rm() * 0.62; const px = o.x + Math.cos(a) * o.rx * d, py = o.y + Math.sin(a) * o.ry * d + 0.05; const sc = rm(); this.arboles.push({ x: px, y: py, tipo: sc < 0.25 ? 'pino' : sc < 0.45 ? 'arbusto' : 'arbol', pal: tema === 'nieve' ? 'nieve' : tema === 'otono' ? 'otono' : tema === 'crepusculo' ? 'azul' : tema === 'ceniza' ? 'seco' : 'oscuro', v: k % 4, s: sc < 0.45 && sc >= 0.25 ? 0.75 : 0.9, ph: rm() * 6.28 }); } });
    this.arboles.sort((p, q) => p.y - q.y);
    this.arboles.forEach((a) => { const k = a.tipo === 'arbusto' ? 0.55 : 1; A.suave(c, a.x + 0.38 * a.s * k, a.y + 0.03, 0.8 * a.s * k, 0.2 * a.s * k, 0.3); });
    // rocas sueltas, tocones y arbustos a media sombra
    for (let n = 0; n < 160; n++) { const x = -PAD + r() * this.W, y = -PAD + r() * this.H; if (this.dAgua(x, y) < 1.2 || enEdificio(x, y) || this.enMeseta(x, y, 1.1) || this.enCampo(x, y) || this.distCamino(x, y) < 0.7) continue; const k = r();
      items.push({ y, f: () => (k < 0.5 ? A.roca(c, x, y + 0.1, 0.1 + r() * 0.14, n) : k < 0.8 ? A.arbusto(c, x, y, 0.6 + r() * 0.4, n) : A.tronco(c, x, y, 0.35, 0.07, r() * 0.4 - 0.2)) }); }
    // praderas abiertas: matorrales y rocas agrupadas
    for (let n = 0; n < 90; n++) { const x = -PAD + r() * this.W, y = -PAD + r() * this.H; if (this.arboleda(x, y) > 0.25 || this.dAgua(x, y) < 1.3 || enEdificio(x, y) || this.enMeseta(x, y, 1.1) || this.enCampo(x, y) || this.distCamino(x, y) < 0.8) continue;
      const g = 1 + Math.floor(r() * 3); for (let q = 0; q < g; q++) { const bx = x + (r() - 0.5) * 0.9, by = y + (r() - 0.5) * 0.6, kk = r(), sz = 0.5 + r() * 0.5; items.push({ y: by, f: () => (kk < 0.6 ? A.arbusto(c, bx, by, sz, n * 7 + q) : A.roca(c, bx, by + 0.1, 0.08 + r() * 0.12, n + q))}); } }
    ed.forEach((e0) => { const e = this.apartar(e0); items.push({ y: e.y + e.h, f: () => A.dibujarEdificio(c, e.tipo || 'castillo', e) }); });
    this.apoyarCastillo(items, c);
    // detalles de aldea: vallas, huertos, fardos y barriles
    [...m.decorados.filter((d) => d.tipo === 'casa'), ...(this.aldea || [])].map((e0) => this.apartar(e0)).forEach((e, i) => { const rv = rng(900 + i * 7);
      const vx0 = e.x - 0.25, vx1 = e.x + e.w + 0.25, vy = e.y + e.h + 0.3, hueco = e.x + e.w / 2;
      items.push({ y: vy, f: () => { c.save(); [[vx0, hueco - 0.45], [hueco + 0.45, vx1]].forEach(([a0, a1]) => { if (this.distCamino((a0 + a1) / 2, vy) < 0.85 || this.distCamino(a0, vy) < 0.6 || this.distCamino(a1, vy) < 0.6) return; c.strokeStyle = '#8a5a2b'; c.lineWidth = 0.03; c.lineCap = 'round'; c.beginPath(); c.moveTo(a0, vy - 0.12); c.lineTo(a1, vy - 0.12); c.moveTo(a0, vy - 0.24); c.lineTo(a1, vy - 0.24); c.stroke(); for (let x = a0; x <= a1 + 0.01; x += 0.24) { c.fillStyle = '#6a4220'; c.fillRect(x - 0.025, vy - 0.32, 0.05, 0.34); c.fillStyle = '#a0733b'; c.fillRect(x - 0.025, vy - 0.32, 0.02, 0.34); } }); c.restore(); } });
      const lado = rv() < 0.5 ? -1 : 1, gx = e.x + (lado < 0 ? -1.1 : e.w + 0.2), gy = e.y + e.h * 0.35;
      if (this.distCamino(gx + 0.45, gy + 0.4) > 0.9 && this.dAgua(gx, gy) > 1.6) items.push({ y: gy + 1, f: () => { c.save(); c.translate(gx, gy); rr(c, 0, 0, 0.9, 0.8, 0.06); c.fillStyle = '#6a4a28'; c.fill(); c.strokeStyle = 'rgba(30,18,6,.6)'; c.lineWidth = 0.02; c.stroke(); for (let k = 0; k < 4; k++) for (let q = 0; q < 3; q++) { c.beginPath(); c.arc(0.14 + k * 0.2, 0.16 + q * 0.24, 0.07, 0, 7); c.fillStyle = (k + q) % 3 === 0 ? '#e0572f' : '#5fae3c'; c.fill(); c.strokeStyle = 'rgba(20,50,10,.6)'; c.lineWidth = 0.01; c.stroke(); } c.restore(); } });
      else items.push({ y: gy + 0.6, f: () => { A.arbusto(c, gx + 0.4, gy + 0.7, 1.1, 5 + i * 10); } });
    });
    // detalles propios de cada región, para que los mapas no se parezcan tanto entre sí
    { const rp = rng(7771), PROPS = { primavera: [['flor', 40], ['seta', 8]], otono: [['calabaza', 14], ['hojas', 26], ['seta', 8]], nieve: [['muneco', 5], ['cristal', 16], ['hojas', 0]], crepusculo: [['setaL', 30], ['cristalV', 14]], ceniza: [['lava', 7], ['quemado', 18], ['cristalR', 6]] }[tema] || [];
      PROPS.forEach(([tipo, n]) => { for (let q = 0, ok = 0; q < n * 14 && ok < n; q++) { const x = -0.5 + rp() * (m.cols + 1), y = -0.5 + rp() * (m.rows + 1);
        if (this.dAgua(x, y) < 1.4 || enEdificio(x, y) || this.enMeseta(x, y, 1.1) || this.enCampo(x, y) || this.distCamino(x, y) < 0.8 || reservados.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.9)) continue; if (tipo !== 'flor' && this.arboleda(x, y) > 0.7 && rp() < 0.7) continue; ok++;
        const sz = 1.2 + rp() * 0.6, col = ['#ff6b8b', '#ffffff', '#b69cff', '#ffb347'][Math.floor(rp() * 4)];
        items.push({ y, f: () => { ({ flor: () => A.florGrande(c, x, y, sz, col), seta: () => A.seta(c, x, y, sz, false), setaL: () => A.seta(c, x, y, sz * 1.1, true), calabaza: () => A.calabaza(c, x, y, sz), hojas: () => A.hojas(c, x, y, sz), muneco: () => A.muneco(c, x, y, sz * 1.2), cristal: () => A.cristal(c, x, y, sz), cristalV: () => A.cristal(c, x, y, sz, '#c89aff'), cristalR: () => A.cristal(c, x, y, sz, '#ff9a6a'), lava: () => A.lava(c, x, y, sz), quemado: () => A.troncoQuemado(c, x, y, sz) })[tipo](); } }); } }); }
    items.sort((a, b) => a.y - b.y).forEach((it) => it.f());
    this.humos = A.efectos.humos.slice(); this.banderas = A.efectos.banderas.slice(); this.molinos = A.efectos.molinos.slice();
  }

  // Asienta el castillo en el terreno: tierra pisada, escalones en la puerta, arbustos y matas en la base para ocultar el borde recto
  apoyarCastillo(items, c) {
    const k = this.mapa.castillo, by = k.y + k.h + 0.02, r = rng(8123);
    items.push({ y: by - 0.5, f: () => { const g = c.createRadialGradient(k.x + k.w / 2, by, 0.2, k.x + k.w / 2, by, k.w * 0.95); g.addColorStop(0, 'rgba(70,52,30,.55)'); g.addColorStop(1, 'rgba(70,52,30,0)'); c.save(); c.translate(k.x + k.w / 2, by); c.scale(1, 0.28); c.translate(-(k.x + k.w / 2), -by); c.fillStyle = g; c.beginPath(); c.arc(k.x + k.w / 2, by, k.w * 0.95, 0, 7); c.fill(); c.restore(); } });
    items.push({ y: by + 0.4, f: () => {
      const gx = k.x + k.w / 2; for (let i = 0; i < 3; i++) { const wd = 0.9 - i * 0.12; A.rr(c, gx - wd / 2, by - 0.02 + i * 0.07, wd, 0.075, 0.015); c.fillStyle = ['#e0d4b4', '#cbbf9c', '#b3a684'][i]; c.fill(); c.strokeStyle = 'rgba(40,28,14,.7)'; c.lineWidth = 0.014; c.stroke(); }
      for (let i = 0; i < 46; i++) { const x = k.x - 0.35 + r() * (k.w + 0.7); if (Math.abs(x - gx) < 0.5) continue; A.mataHierba(c, x, by + 0.02 + r() * 0.18, 0.9 + r() * 0.8, i + 5); }
      [[k.x - 0.1, 0.9], [k.x + k.w + 0.1, 1.0], [k.x + 0.55, 0.65], [k.x + k.w - 0.55, 0.7]].forEach(([x, sz], i) => A.arbusto(c, x, by + 0.12, sz, 30 + i));
      for (let i = 0; i < 4; i++) A.roca(c, k.x + 0.1 + r() * (k.w - 0.2), by + 0.12 + r() * 0.1, 0.05 + r() * 0.05, 60 + i, false); } });
  }

  // ----- árboles animados: sprites en caché, se dibujan cada fotograma con balanceo -----
  spriteArbol(a) {
    const key = `${a.tipo}|${a.pal}|${a.v}|${a.s}`; this.cache = this.cache || new Map(); let sp = this.cache.get(key); if (sp) return sp;
    const s = a.s, hw = 0.8 * s, up = 1.75 * s, dn = 0.3 * s, w = hw * 2, h = up + dn, k = this.T * this.dpr;
    const pad = 0.045, [cv, g] = crearCanvas(Math.ceil((w + 2 * pad) * k), Math.ceil((h + 2 * pad) * k)); g.setTransform(k, 0, 0, k, (hw + pad) * k, (up + pad) * k);
    const seed = a.v * 11 + 3;
    if (a.tipo === 'pinoNieve') A.pinoNieve(g, 0, 0, s); else if (a.tipo === 'pino') A.pino(g, 0, 0, s, seed); else if (a.tipo === 'arbusto') A.arbusto(g, 0, 0, s, seed);
    else A.arbol(g, 0, 0, s, a.pal === 'nieve' ? ['#f6fafd', '#c5d8e8', '#8fa9c0'] : A.PALETAS[a.pal], seed);
    // contorno oscuro alrededor de la silueta (estilo ilustrado): la silueta se desplaza en 8 direcciones bajo el sprite
    const [cv2, g2] = crearCanvas(cv.width, cv.height), [sil, gs] = crearCanvas(cv.width, cv.height); gs.drawImage(cv, 0, 0); gs.globalCompositeOperation = 'source-in'; gs.fillStyle = a.tipo === 'pinoNieve' || a.pal === 'nieve' ? '#2a3a4c' : '#16210f'; gs.fillRect(0, 0, cv.width, cv.height);
    const o = Math.max(1.4, 0.03 * k); g2.globalAlpha = 0.78; for (let i = 0; i < 8; i++) { const an = i / 8 * 6.2832; g2.drawImage(sil, Math.cos(an) * o, Math.sin(an) * o); } g2.globalAlpha = 1; g2.drawImage(cv, 0, 0);
    sp = { cv: cv2, hw: hw + pad, up: up + pad, w: w + 2 * pad, h: h + 2 * pad }; this.cache.set(key, sp); return sp;
  }
  dibujarArboles(g, t, vis) {
    const amp = { arbusto: 0.012, pino: 0.022, pinoNieve: 0.02, arbol: 0.034 };
    for (const a of this.arboles) {
      if (a.x < vis.x0 - 1.5 || a.x > vis.x1 + 1.5 || a.y < vis.y0 - 0.5 || a.y > vis.y1 + 2.4) continue;
      const sp = this.spriteArbol(a), sk = (Math.sin(t * 1.5 + a.ph + a.x * 0.35) * 0.65 + Math.sin(t * 0.55 - a.x * 0.15 + a.y * 0.1) * 0.9) * amp[a.tipo];
      g.save(); g.translate(a.x, a.y); g.transform(1, 0, sk, 1, 0, 0); g.drawImage(sp.cv, -sp.hw, -sp.up, sp.w, sp.h); g.restore();
    }
  }

  // ----- relieve y cultivos -----
  planificarTerreno() {
    const m = this.mapa, r = rng(91), ed = [...m.productores, ...m.decorados, m.castillo, ...(m.cabana ? [m.cabana] : [])]; this.mesetas = []; this.campos = []; this.claros = [];
    const cerca = (x, y, mx) => ed.some((e) => x > e.x - mx && x < e.x + e.w + mx && y > e.y - mx && y < e.y + e.h + mx);
    // colina del castillo
    for (let n = 0; n < 900 && this.mesetas.length < 5 && n < 900; n++) {
      const rx = 1.3 + r() * 1.2, ry = rx * 0.72, x = 3 + r() * (m.cols - 6), y = 2.5 + r() * (m.rows - 5);
      if (this.dAgua(x, y) < rx + 2.4 || Math.hypot(x - m.inicio[0], y - m.inicio[1]) < rx + 3.5 || cerca(x, y, rx + 1.4) || this.mesetas.some((o) => Math.hypot(o.x - x, (o.y - y) * 1.4) < o.rx + rx + 1.6) || this.distCamino(x, y) < rx + 1.5) continue;
      this.mesetas.push({ x, y, rx, ry, ph: r() * 6, ph2: r() * 6 });
    }
    for (let n = 0; n < 600 && this.campos.length < 3; n++) {
      const w = 2.4 + r() * 0.8, h = 1.5 + r() * 0.5, x = r() * m.cols, y = 2 + r() * (m.rows - 3), d = this.distCamino(x, y);
      if (this.dAgua(x, y) < w / 2 + 1.8 || d < 1.7 || d > 3.6 || cerca(x, y, w / 2 + 1) || this.enMeseta(x, y, 1.6) || this.campos.some((o) => Math.hypot(o.x - x, o.y - y) < 3.5)) continue;
      this.campos.push({ x, y, w, h, ang: (r() - 0.5) * 0.3, tipo: r() < 0.55 ? 'trigo' : 'huerto' });
    }
    // aldeas: casas extra agrupadas alrededor de las casas del camino, con huertos y vallas
    this.aldea = []; { const ra = rng(555), ocup = (x, y, w, h) => [...ed, ...this.aldea].some((e) => x < e.x + e.w + 0.9 && x + w > e.x - 0.9 && y < e.y + e.h + 0.9 && y + h > e.y - 0.6);
      m.decorados.filter((d) => d.tipo === 'casa').forEach((d, di) => { const n = 1 + Math.floor(ra() * 2); let hechas = 0;
        for (let t = 0; t < 40 && hechas < n; t++) { const w = 2, h = 2, x = Math.round(d.x + (ra() - 0.5) * 7), y = Math.round(d.y + (ra() - 0.5) * 5), cx = x + 1, cy = y + 1.3;
          if (x < 1 || y < 1.5 || x > m.cols - 3 || y > m.rows - 3 || ocup(x, y, w, h) || this.distCamino(cx, cy) < 1.55 || this.dAgua(cx, cy) < 2.2 || Math.hypot(cx - m.inicio[0], cy - m.inicio[1]) < 3 || this.enMeseta(cx, cy, 1.2) || this.enCampo(cx, cy) || Math.hypot(x - d.x, y - d.y) < 2.6) continue;
          this.aldea.push({ tipo: 'casa', x, y, w, h, extra: true, grupo: di }); hechas++; } }); }
    for (let i = 0; i < 9; i++) this.claros.push({ x: -PAD + r() * this.W, y: -PAD + r() * this.H, rad: 2 + r() * 2.2 });
  }
  enMeseta(x, y, k = 1) { return this.mesetas.some((o) => ((x - o.x) / (o.rx * k)) ** 2 + ((y - o.y - 0.3) / (o.ry * k + 0.55)) ** 2 < 1); }
  enCampo(x, y) { return this.campos.some((o) => Math.abs(x - o.x) < o.w / 2 + 0.5 && Math.abs(y - o.y) < o.h / 2 + 0.5); }
  dibujarRelieve() {
    const c = this.cs, nieve = this.mapa.def.tema === 'nieve', rr2 = rng(55);
    const forma = (o, dy, k = 1) => { c.beginPath(); for (let i = 0; i <= 56; i++) { const a = i / 56 * 6.2832, rad = (1 + 0.1 * Math.sin(3 * a + o.ph) + 0.07 * Math.sin(5 * a + o.ph2)) * k, x = o.x + Math.cos(a) * o.rx * rad, y = o.y + dy + Math.sin(a) * o.ry * rad; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
    // cultivos: bancales elevados con volumen (pared frontal de tablones, marco, caballones con sombra y plantas de pie)
    this.campos.forEach((o) => { c.save(); c.translate(o.x, o.y); c.rotate(o.ang); const w = o.w, h = o.h, H = 0.36, rimW = 0.1, trigo = o.tipo === 'trigo';
      const top = (dx = 0, dy = 0) => { c.beginPath(); c.moveTo(-w / 2 * 0.95 - dx, -h / 2 - H + dy); c.lineTo(w / 2 * 0.95 + dx, -h / 2 - H + dy); c.lineTo(w / 2 + dx, h / 2 - H - dy); c.lineTo(-w / 2 - dx, h / 2 - H - dy); c.closePath(); };
      // sombra proyectada en el suelo (hacia abajo y a la derecha)
      c.beginPath(); c.moveTo(-w / 2 - 0.05, h / 2 + 0.05); c.lineTo(w / 2 + 0.05, h / 2 + 0.05); c.lineTo(w / 2 + 0.35, h / 2 + 0.34); c.lineTo(-w / 2 + 0.25, h / 2 + 0.34); c.closePath(); c.fillStyle = 'rgba(10,20,8,.38)'; c.fill();
      rr(c, w / 2 - 0.02, -h / 2 - H + 0.2, 0.34, h + 0.02, 0.05); c.fillStyle = 'rgba(10,20,8,.22)'; c.fill();
      // pared frontal (tablones verticales con degradado) y pared lateral derecha en sombra
      { const y0 = h / 2 - H, y1 = h / 2 + 0.02, g = c.createLinearGradient(0, y0, 0, y1); if (nieve) { g.addColorStop(0, '#e9eef2'); g.addColorStop(1, '#9aa3ad'); } else { g.addColorStop(0, '#a87a42'); g.addColorStop(0.55, '#7a5226'); g.addColorStop(1, '#3f2a12'); }
        c.beginPath(); c.moveTo(-w / 2 - rimW, y0); c.lineTo(w / 2 + rimW, y0); c.lineTo(w / 2 + rimW, y1); c.lineTo(-w / 2 - rimW, y1); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(25,14,5,.85)'; c.lineWidth = 0.03; c.stroke();
        const n = Math.round(w / 0.26); for (let i = 1; i < n; i++) { const x = -w / 2 - rimW + i * (w + 2 * rimW) / n; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.strokeStyle = 'rgba(25,14,5,.45)'; c.lineWidth = 0.014; c.stroke(); c.fillStyle = 'rgba(255,230,170,.35)'; c.fillRect(x + 0.012, y0 + 0.02, 0.012, y1 - y0 - 0.04); c.beginPath(); c.arc(x - 0.07, (y0 + y1) / 2 - 0.04, 0.012, 0, 7); c.arc(x - 0.07, (y0 + y1) / 2 + 0.07, 0.012, 0, 7); c.fillStyle = 'rgba(20,10,0,.6)'; c.fill(); }
        c.beginPath(); c.moveTo(w / 2 + rimW, y0); c.lineTo(w / 2 + rimW + 0.2, y0 - 0.1); c.lineTo(w / 2 + rimW + 0.2, y1 - 0.1); c.lineTo(w / 2 + rimW, y1); c.closePath(); c.fillStyle = nieve ? '#7a828c' : '#3a2610'; c.fill(); c.stroke(); }
      // marco superior de madera
      top(rimW, -rimW); c.fillStyle = nieve ? '#f4f7fa' : '#b88a50'; c.fill(); c.strokeStyle = 'rgba(25,14,5,.85)'; c.lineWidth = 0.03; c.stroke();
      // tierra del bancal
      top(0, 0); { const g = c.createLinearGradient(0, -h / 2 - H, 0, h / 2 - H); if (nieve) { g.addColorStop(0, '#f6f9fc'); g.addColorStop(1, '#d4e0ea'); } else if (trigo) { g.addColorStop(0, '#6b5028'); g.addColorStop(1, '#4a361a'); } else { g.addColorStop(0, '#5c4026'); g.addColorStop(1, '#3a2814'); } c.fillStyle = g; c.fill(); }
      c.save(); top(0, 0); c.clip();
      const filas = Math.max(3, Math.floor(h / 0.3)), cols = Math.floor(w / 0.2);
      for (let k = 0; k < filas; k++) { const t = (k + 0.5) / filas, y = -h / 2 - H + 0.08 + t * (h - 0.1), esc = 0.82 + 0.18 * t, ax = (w / 2) * (0.95 + 0.05 * t);
        // caballón: franja clara con sombra debajo
        c.fillStyle = nieve ? 'rgba(190,205,220,.65)' : 'rgba(20,10,0,.4)'; c.fillRect(-ax, y + 0.075 * esc, 2 * ax, 0.05 * esc);
        const gr = c.createLinearGradient(0, y - 0.06 * esc, 0, y + 0.08 * esc); gr.addColorStop(0, nieve ? '#ffffff' : (trigo ? '#a07a40' : '#8a6a42')); gr.addColorStop(1, nieve ? '#dbe6ef' : (trigo ? '#6a4c24' : '#563a1e')); c.fillStyle = gr; c.fillRect(-ax, y - 0.06 * esc, 2 * ax, 0.13 * esc);
        for (let i = 0; i < cols; i++) { const x = -ax + (i + 0.5) * (2 * ax / cols) + (rr2() - 0.5) * 0.02; if (nieve) continue;
          c.beginPath(); c.ellipse(x + 0.05 * esc, y + 0.05 * esc, 0.07 * esc, 0.025 * esc, 0, 0, 7); c.fillStyle = 'rgba(8,4,0,.4)'; c.fill();
          if (trigo) { const alt = (0.2 + rr2() * 0.07) * esc; for (let q = -1; q <= 1; q++) { const tx = x + q * 0.03 * esc, ty = y + 0.02 - alt; const g2 = c.createLinearGradient(0, y, 0, ty); g2.addColorStop(0, '#9a8a3a'); g2.addColorStop(1, '#d8c260'); c.beginPath(); c.moveTo(x + q * 0.01, y + 0.03 * esc); c.quadraticCurveTo(x + q * 0.025 * esc, y - alt * 0.5, tx, ty); c.strokeStyle = g2; c.lineWidth = 0.016 * esc; c.stroke(); c.beginPath(); c.ellipse(tx, ty - 0.03 * esc, 0.02 * esc, 0.05 * esc, q * 0.15, 0, 7); c.fillStyle = q ? '#e8cf74' : '#f8e48e'; c.fill(); c.strokeStyle = 'rgba(110,75,10,.8)'; c.lineWidth = 0.01; c.stroke(); } }
          else { const rad = (0.065 + rr2() * 0.02) * esc; A.esfera(c, x, y - rad * 0.55, rad, k % 2 ? '#a6d765' : '#c4ec80', k % 2 ? '#4f9a30' : '#62ac38', '#1f4e18'); c.beginPath(); c.arc(x - rad * 0.3, y - rad * 0.95, rad * 0.45, Math.PI, 5.7); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 0.014; c.stroke(); c.beginPath(); c.moveTo(x - rad * 0.2, y - rad * 0.55); c.quadraticCurveTo(x, y - rad * 1.2, x + rad * 0.3, y - rad * 0.55); c.strokeStyle = 'rgba(30,80,20,.5)'; c.lineWidth = 0.012; c.stroke(); } }
      }
      // luz: degradado suave de sol (arriba-izquierda) y sombra del marco sobre la tierra
      top(0, 0); const lg = c.createLinearGradient(-w / 2, -h / 2 - H, w / 2, h / 2 - H); lg.addColorStop(0, 'rgba(255,240,190,.16)'); lg.addColorStop(1, 'rgba(0,0,0,.18)'); c.fillStyle = lg; c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-w / 2, -h / 2 - H, w, 0.05);
      c.restore();
      // postes de esquina y valla delantera
      const post = (x, y, alto) => { c.fillStyle = '#4a2e14'; c.fillRect(x - 0.035, y - alto, 0.07, alto + 0.04); c.fillStyle = '#9a6a34'; c.fillRect(x - 0.035, y - alto, 0.025, alto + 0.04); c.beginPath(); c.arc(x, y - alto, 0.04, Math.PI, 0); c.fillStyle = '#c28a48'; c.fill(); };
      post(-w / 2 - rimW, h / 2 + 0.02, H + 0.2); post(w / 2 + rimW, h / 2 + 0.02, H + 0.2); post(-w / 2 - rimW, -h / 2 - H, 0.2);
      if (trigo && !nieve) for (let i = 0; i < 2; i++) { const hx = w / 2 + 0.55 + i * 0.3, hy = h / 2 + 0.05 - i * 0.12; c.beginPath(); c.ellipse(hx + 0.03, hy + 0.1, 0.16, 0.06, 0, 0, 7); c.fillStyle = 'rgba(0,0,0,.28)'; c.fill(); c.beginPath(); c.ellipse(hx, hy, 0.15, 0.13, 0, 0, 7); const gh = c.createLinearGradient(0, hy - 0.13, 0, hy + 0.13); gh.addColorStop(0, '#f2d27a'); gh.addColorStop(1, '#b8892a'); c.fillStyle = gh; c.fill(); c.strokeStyle = '#6a4a10'; c.lineWidth = 0.02; c.stroke(); for (let q = -1; q <= 1; q++) { c.beginPath(); c.moveTo(hx - 0.14, hy + q * 0.05); c.lineTo(hx + 0.14, hy + q * 0.05); c.strokeStyle = 'rgba(106,74,16,.55)'; c.lineWidth = 0.012; c.stroke(); } }
      c.restore(); });
    // mesetas con acantilado
    this.mesetas.forEach((o) => {
      const gs = c.createRadialGradient(o.x + 0.3, o.y + 0.9, 0, o.x + 0.3, o.y + 0.9, o.rx * 1.5); gs.addColorStop(0, 'rgba(10,20,8,.45)'); gs.addColorStop(1, 'rgba(10,20,8,0)'); c.save(); c.translate(0, 0); c.fillStyle = gs; c.beginPath(); c.ellipse(o.x + 0.3, o.y + 0.9, o.rx * 1.5, o.ry * 1.3, 0, 0, 7); c.fill(); c.restore();
      const H = 0.8, N = 18, claro = [166, 154, 128], oscuro = [78, 68, 54];
      for (let k = N; k >= 0; k--) { const t = k / N, col = claro.map((v, i) => Math.round(v + (oscuro[i] - v) * Math.min(1, t * 1.1))); forma(o, H * t); c.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; c.fill(); }
      for (let i = 1; i < 5; i++) { forma(o, H * i / 5); c.strokeStyle = 'rgba(40,30,20,.28)'; c.lineWidth = 0.018; c.stroke(); }
      for (let i = 0; i < 16; i++) { const a = 0.15 + rr2() * 2.85, px = o.x + Math.cos(a) * o.rx * 0.98, py = o.y + Math.sin(a) * o.ry * 0.98; c.beginPath(); c.moveTo(px, py); c.lineTo(px + (rr2() - 0.5) * 0.06, py + H * (0.5 + rr2() * 0.5)); c.strokeStyle = 'rgba(30,22,14,.38)'; c.lineWidth = 0.016; c.stroke(); }
      forma(o, H); c.strokeStyle = 'rgba(25,18,10,.5)'; c.lineWidth = 0.03; c.stroke();
      forma(o, 0); const gt = c.createRadialGradient(o.x - o.rx * 0.3, o.y - o.ry * 0.3, 0, o.x, o.y, o.rx * 1.1); gt.addColorStop(0, nieve ? '#f8fbfd' : '#86a05a'); gt.addColorStop(1, nieve ? '#dfe9f1' : '#5f7d3f'); c.fillStyle = gt; c.fill();
      forma(o, 0); c.strokeStyle = 'rgba(214,204,170,.75)'; c.lineWidth = 0.05; c.stroke();
      if (!o.castillo) for (let i = 0; i < 30; i++) { const a = rr2() * 6.28, d = Math.sqrt(rr2()) * 0.88; const x = o.x + Math.cos(a) * o.rx * d, y = o.y + Math.sin(a) * o.ry * d; c.beginPath(); c.arc(x, y, 0.05 + rr2() * 0.1, 0, 7); c.fillStyle = rr2() < 0.5 ? 'rgba(50,80,30,.35)' : 'rgba(160,190,100,.3)'; c.fill(); }
      if (!o.castillo) for (let i = 0; i < 4; i++) { const a = rr2() * 6.28, d = 0.4 + rr2() * 0.5; A.roca(c, o.x + Math.cos(a) * o.rx * d, o.y + Math.sin(a) * o.ry * d, 0.09 + rr2() * 0.1, i + 120, false); }
      for (let i = 0; i < 6; i++) { const a = 0.2 + rr2() * 2.7, px = o.x + Math.cos(a) * o.rx * 1.0, py = o.y + H + Math.sin(a) * o.ry * 1.0 + 0.04; A.roca(c, px, py, 0.07 + rr2() * 0.1, i + 140, false); }
    });
  }
}
