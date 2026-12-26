// Motor del juego: estado, trabajadores, tareas, recursos, objetivos y dibujo dinámico.
import { construir, NIVELES, DEF_OBSTACULOS, NOMBRES_REC, nodo } from './niveles.js';
import { Mundo, PAD } from './render.js';
import * as A from './arte.js';
import { crearCanvas, clamp } from './util.js';

const VEL = 2.6;         // casillas por segundo
const BONUS = { vel: { recarga: 30, dura: 12 }, mitad: { recarga: 40, dura: 15 } };
const REC = ['comida', 'madera', 'piedra', 'oro'];

export class Juego {
  constructor(canvas, hud, nivelId, alSalir) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.hud = hud; this.alSalir = alSalir;
    this.def = NIVELES.find((n) => n.id === nivelId) || NIVELES[0];
    this.iconos = {}; REC.forEach((t) => { const i = new Image(); i.src = A.iconoRecurso(t); this.iconos[t] = i; });
    this.reiniciar();
    this._resize = () => this.ajustar(); addEventListener('resize', this._resize);
    this._down = (e) => this.alTocar(e); canvas.addEventListener('pointerdown', this._down);
    this._move = (e) => this.alMover(e); canvas.addEventListener('pointermove', this._move);
    this.ajustar(); this.activo = true; this.ultimo = performance.now();
    this._bucle = (ms) => { if (!this.activo) return; const dt = Math.min(0.05, (ms - this.ultimo) / 1000); this.ultimo = ms; this.tick(dt); this.dibujar(); requestAnimationFrame(this._bucle); };
    requestAnimationFrame(this._bucle);
  }
  destruir() { this.activo = false; removeEventListener('resize', this._resize); this.canvas.removeEventListener('pointerdown', this._down); this.canvas.removeEventListener('pointermove', this._move); }

  reiniciar() {
    this.mapa = construir(this.def); const m = this.mapa;
    this.rec = { ...this.def.recursos }; this.delta = {}; this.puntos = 0; this.oroGanado = 0;
    this.restante = this.def.tiempo; this.estado = 'jugando'; this.t = 0;
    this.tareas = []; this.flotantes = []; this.particulas = []; this.reparados = [];
    this.bonus = { vel: { carga: 0, activo: 0 }, mitad: { carga: 0, activo: 0 } };
    this.trabajadores = Array.from({ length: this.def.trabajadores }, (_, i) => { const [nx, ny] = nodo(m.inicio[0], m.inicio[1] - i); return { id: i, x: nx, y: ny, tx: m.inicio[0], ty: m.inicio[1] - i, camino: [], tarea: null, estado: 'libre', dir: 1, fase: 0, prog: 0, color: ['#3b6fd4', '#c8503a', '#3b9a5a'][i % 3] }; });
    this.indexar(); this.hud.reiniciar(this);
    this.hud.recursos(this.rec); this.hud.objetivos(this.listaObjetivos()); this.hud.puntos(0); this.hud.bonus(this.bonus, BONUS);
  }
  indexar() { this.obsMap = new Map(); this.mapa.obstaculos.forEach((o) => { if (o.estado === 'activo') this.obsMap.set(o.x + ',' + o.y, o); }); }

  // ---------- lógica ----------
  caminable(x, y) { const m = this.mapa; if (x < 0 || y < 0 || x >= m.cols || y >= m.rows) return false; const t = m.terreno[y][x]; return (t === 'c' || t === 'u') && !this.obsMap.has(x + ',' + y); }
  ruta(desde, metas) {
    const key = (x, y) => x + ',' + y, prev = new Map([[key(...desde), null]]), q = [desde];
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i]; if (metas.has(key(x, y))) { const r = []; let k = key(x, y); while (k) { r.unshift(k.split(',').map(Number)); k = prev.get(k); } return r; }
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const nx = x + dx, ny = y + dy, kk = key(nx, ny); if (!prev.has(kk) && this.caminable(nx, ny)) { prev.set(kk, key(x, y)); q.push([nx, ny]); } });
    }
    return null;
  }
  metasDe(tarea) {
    const o = tarea.obj, s = new Set();
    if (tarea.tipo === 'pila') { if (this.caminable(o.x, o.y)) s.add(o.x + ',' + o.y); }
    else [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { if (this.caminable(o.x + dx, o.y + dy)) s.add((o.x + dx) + ',' + (o.y + dy)); });
    return s;
  }
  coste(obs) { const k = this.bonus.mitad.activo > 0 ? 0.5 : 1, r = {}; Object.entries(DEF_OBSTACULOS[obs.tipo].coste).forEach(([a, b]) => { r[a] = Math.max(1, Math.ceil(b * k)); }); return r; }
  asignar(obj, tipo) {
    if (this.estado !== 'jugando') return;
    if (obj.tarea) { this.hud.toast('Ya se está atendiendo'); return; }
    let coste = {};
    if (tipo === 'obstaculo') {
      coste = this.coste(obj);
      const falta = Object.entries(coste).find(([k, v]) => this.rec[k] < v);
      if (falta) { this.hud.toast(`Falta ${NOMBRES_REC[falta[0]].toLowerCase()}`); this.hud.parpadeo(falta[0]); obj.sacudir = 0.4; return; }
    }
    const tarea = { tipo, obj, coste };
    if (this.metasDe(tarea).size === 0 || !this.libreAlguna(tarea)) { this.hud.toast('No hay camino hasta allí'); obj.sacudir = 0.4; return; }
    Object.entries(coste).forEach(([k, v]) => this.cambiar(k, -v));
    obj.tarea = tarea; this.tareas.push(tarea); this.despachar();
  }
  libreAlguna(tarea) { const metas = this.metasDe(tarea); return this.trabajadores.some((w) => this.ruta([w.tx, w.ty], metas)); }
  despachar() {
    for (let i = 0; i < this.tareas.length;) {
      const tarea = this.tareas[i], metas = this.metasDe(tarea); let mejor = null, mr = null;
      this.trabajadores.filter((w) => w.estado === 'libre').forEach((w) => { const r = this.ruta([w.tx, w.ty], metas); if (r && (!mr || r.length < mr.length)) { mejor = w; mr = r; } });
      if (mejor) { mejor.camino = this.trazar(mr); mejor.tarea = tarea; mejor.estado = 'camina'; tarea.w = mejor; this.tareas.splice(i, 1); } else i++;
    }
  }
  trazar(t) { // ruta en casillas -> polilínea suave que sigue las curvas del camino
    const P = t.map(([x, y]) => nodo(x, y)), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], out = [];
    for (let i = 1; i < t.length; i++) {
      const m0 = mid(P[i - 1], P[i]);
      if (i < t.length - 1) { const m1 = mid(P[i], P[i + 1]); for (let k = 0; k <= 6; k++) { const u = k / 6, v = 1 - u; out.push({ x: v * v * m0[0] + 2 * v * u * P[i][0] + u * u * m1[0], y: v * v * m0[1] + 2 * v * u * P[i][1] + u * u * m1[1], tx: t[i][0], ty: t[i][1] }); } }
      else { out.push({ x: m0[0], y: m0[1], tx: t[i][0], ty: t[i][1] }); out.push({ x: P[i][0], y: P[i][1], tx: t[i][0], ty: t[i][1] }); }
    }
    return out;
  }
  cambiar(tipo, n) { this.rec[tipo] += n; this.delta[tipo] = (this.delta[tipo] || 0) + n; this.hud.recursos(this.rec, tipo, n); }
  factor() { return this.bonus.vel.activo > 0 ? 1.8 : 1; }

  tick(dt) {
    if (this.estado === 'pausa') return;
    this.t += dt;
    this.actualizarFx(dt);
    if (this.estado !== 'jugando') return;
    this.restante -= dt; this.hud.tiempo(this.restante, this.def.tiempo);
    Object.entries(BONUS).forEach(([k, b]) => { const s = this.bonus[k]; if (s.activo > 0) s.activo -= dt; else if (s.carga < 1) s.carga = Math.min(1, s.carga + dt / b.recarga); });
    this.hud.bonus(this.bonus, BONUS);
    this.mapa.productores.forEach((p) => { p.reloj -= dt; if (p.reloj > 0) return; p.reloj = p.cada; const [sx, sy] = p.sale;
      let pila = this.mapa.pilas.find((q) => q.x === sx && q.y === sy);
      if (!pila) this.mapa.pilas.push({ id: 'g' + Math.random(), tipo: p.recurso, x: sx, y: sy, n: p.cant, nuevo: 1 });
      else if (pila.tipo === p.recurso && !pila.tarea) pila.n = Math.min(p.max, pila.n + p.cant); });
    const f = this.factor();
    this.trabajadores.forEach((w) => {
      if (w.estado === 'camina') {
        let paso = VEL * f * dt;
        while (paso > 0 && w.camino.length) { const p = w.camino[0], dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy);
          if (d <= paso) { w.x = p.x; w.y = p.y; w.tx = p.tx; w.ty = p.ty; w.camino.shift(); paso -= d; } else { w.x += dx / d * paso; w.y += dy / d * paso; if (Math.abs(dx) > 0.01) w.dir = dx > 0 ? 1 : -1; paso = 0; } }
        w.fase += dt * f;
        if (!w.camino.length) { w.estado = 'trabaja'; w.prog = 0; const o = w.tarea.obj, [ox] = nodo(o.x, o.y); if (Math.abs(ox - w.x) > 0.1) w.dir = ox > w.x ? 1 : -1; }
      } else if (w.estado === 'trabaja') {
        const dur = w.tarea.tipo === 'pila' ? 0.9 : DEF_OBSTACULOS[w.tarea.obj.tipo].tiempo; w.prog += dt * f / dur;
        if (Math.random() < dt * 5) this.particulas.push({ x: nodo(w.tarea.obj.x, w.tarea.obj.y)[0] + (Math.random() - 0.5) * 0.5, y: nodo(w.tarea.obj.x, w.tarea.obj.y)[1] + 0.1, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 0.5, v: 0.6, c: 'rgba(120,95,60,' });
        if (w.prog >= 1) this.completar(w);
      }
    });
    this.despachar(); this.comprobarFin();
  }
  completar(w) {
    const tarea = w.tarea, o = tarea.obj, [nx, ny] = nodo(o.x, o.y); w.tarea = null; w.estado = 'libre'; w.camino = [];
    if (tarea.tipo === 'pila') {
      this.cambiar(o.tipo, o.n); if (o.tipo === 'oro') this.oroGanado += o.n; this.puntos += 10 * o.n;
      this.flotantes.push({ x: nx, y: ny - 0.4, txt: '+' + o.n, ico: o.tipo, v: 1.3 }); this.mapa.pilas = this.mapa.pilas.filter((p) => p !== o);
    } else {
      const d = DEF_OBSTACULOS[o.tipo]; o.estado = 'hecho'; this.indexar(); this.puntos += d.puntos;
      Object.entries(d.da).forEach(([k, v]) => { this.cambiar(k, v); this.flotantes.push({ x: nx, y: ny - 0.6, txt: '+' + v, ico: k, v: 1.4 }); });
      if (o.tipo === 'camino_roto' || o.tipo === 'puente_roto') { this.reparados.push(o); this.flotantes.push({ x: nx, y: ny - 0.9, txt: '¡Reparado!', v: 1.6 }); }
      for (let i = 0; i < 14; i++) this.particulas.push({ x: nx, y: ny + 0.1, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.6, v: 0.8, c: 'rgba(160,135,95,' });
    }
    this.hud.puntos(this.puntos); this.hud.objetivos(this.listaObjetivos());
  }
  listaObjetivos() {
    return this.def.objetivos.map((ob) => {
      let hecho, total, falta;
      if (ob.tipo === 'oro') { total = ob.n; hecho = Math.min(this.oroGanado, total); }
      else { const t = this.mapa.obstaculos.filter((o) => DEF_OBSTACULOS[o.tipo].objetivo === ob.tipo); total = t.length; hecho = t.filter((o) => o.estado === 'hecho').length; }
      falta = total - hecho; return { texto: ob.texto, falta, total, hecho, ok: falta === 0 };
    });
  }
  comprobarFin() {
    if (this.listaObjetivos().every((o) => o.ok)) { this.estado = 'ganado'; const fr = this.restante / this.def.tiempo, e = this.def.estrellas; const est = fr >= e.oro ? 3 : fr >= e.plata ? 2 : 1;
      this.puntos += Math.round(this.restante) * 5; this.guardar(est); this.hud.resultado({ ganado: true, estrellas: est, puntos: this.puntos, tiempo: this.def.tiempo - this.restante });
    } else if (this.restante <= 0) { this.restante = 0; this.estado = 'perdido'; this.hud.resultado({ ganado: false }); }
  }
  guardar(est) { try { const k = 'kingdomrestore.progreso', p = JSON.parse(localStorage.getItem(k) || '{}'), a = p[this.def.id] || {}; p[this.def.id] = { estrellas: Math.max(est, a.estrellas || 0), puntos: Math.max(this.puntos, a.puntos || 0) }; localStorage.setItem(k, JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ } }
  usarBonus(k) { const s = this.bonus[k]; if (this.estado !== 'jugando' || s.carga < 1 || s.activo > 0) return; s.carga = 0; s.activo = BONUS[k].dura; this.hud.toast(k === 'vel' ? '¡Trabajadores veloces!' : '¡Costes a la mitad!'); }
  pausar(p) { if (this.estado === 'jugando' && p) this.estado = 'pausa'; else if (this.estado === 'pausa' && !p) this.estado = 'jugando'; }
  actualizarFx(dt) {
    this.flotantes.forEach((f) => { f.v -= dt; f.y -= dt * 0.6; }); this.flotantes = this.flotantes.filter((f) => f.v > 0);
    this.particulas.forEach((p) => { p.v -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.2 * dt; }); this.particulas = this.particulas.filter((p) => p.v > 0);
    this.mapa.obstaculos.forEach((o) => { if (o.sacudir > 0) o.sacudir -= dt; });
  }

  // ---------- entrada ----------
  aTile(e) { const r = this.canvas.getBoundingClientRect(); return [(e.clientX - r.left - this.ox) / this.T - PAD, (e.clientY - r.top - this.oy) / this.T - PAD]; }
  objetivoEn(tx, ty) {
    let mejor = null, md = 0.85;
    const cand = [...this.mapa.obstaculos.filter((o) => o.estado === 'activo').map((o) => [o, 'obstaculo']), ...this.mapa.pilas.map((p) => [p, 'pila'])];
    cand.forEach(([o, t]) => { const [nx, ny] = nodo(o.x, o.y), d = Math.hypot(nx - tx, ny - ty); if (d < md) { md = d; mejor = [o, t]; } });
    return mejor;
  }
  alTocar(e) { e.preventDefault(); const [tx, ty] = this.aTile(e), o = this.objetivoEn(tx, ty); if (o) this.asignar(o[0], o[1]); }
  alMover(e) { const [tx, ty] = this.aTile(e); this.canvas.style.cursor = this.objetivoEn(tx, ty) ? 'pointer' : 'default'; }

  // ---------- dibujo ----------
  ajustar() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), W = this.canvas.clientWidth, H = this.canvas.clientHeight;
    if (!W || !H) return;
    this.dpr = dpr; this.canvas.width = W * dpr; this.canvas.height = H * dpr;
    const wc = this.mapa.cols + PAD * 2, hc = this.mapa.rows + PAD * 2;
    this.T = Math.min(W / wc, H / hc); this.ox = (W - wc * this.T) / 2; this.oy = (H - hc * this.T) / 2;
    this.mundo = new Mundo(this.mapa, this.T, dpr); this.sprites = new Map();
  }
  spr(key, w, h, ox, oy, fn) {
    let s = this.sprites.get(key);
    if (!s) { const [c, x] = crearCanvas(w * this.T * this.dpr, h * this.T * this.dpr); x.setTransform(this.dpr * this.T, 0, 0, this.dpr * this.T, ox * this.T * this.dpr, oy * this.T * this.dpr); fn(x); s = { c, w, h, ox, oy }; this.sprites.set(key, s); }
    return s;
  }
  poner(key, x, y, w, h, ox, oy, fn) { const s = this.spr(key, w, h, ox, oy, fn); this.ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h); }

  dibujar() {
    const g = this.ctx, m = this.mapa, T = this.T, d = this.dpr; if (!this.mundo) return;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#2b5a2a'; g.fillRect(0, 0, this.canvas.clientWidth, this.canvas.clientHeight);
    const W = this.mundo.W * T, H = this.mundo.H * T;
    g.drawImage(this.mundo.suelo, this.ox, this.oy, W, H); g.drawImage(this.mundo.caminos, this.ox, this.oy, W, H);
    g.setTransform(d * T, 0, 0, d * T, d * this.ox, d * this.oy); g.translate(PAD, PAD);
    // corriente del río
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.03;
    for (let i = 0; i < 70; i++) { const y = ((i * 0.37 + this.t * (0.5 + (i % 3) * 0.15)) % (m.rows + 4)) - 2, x = this.mundo.rx(y) + Math.sin(i * 12.9) * 0.85, a = Math.sin(this.t * 2 + i) * 0.5 + 0.5; g.globalAlpha = 0.25 + a * 0.5; g.beginPath(); g.moveTo(x - 0.1, y - 0.05); g.quadraticCurveTo(x, y - 0.1, x + 0.1, y - 0.04); g.stroke(); } g.globalAlpha = 1;
    // puentes y reparaciones (a nivel del suelo)
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) if (m.terreno[y][x] === 'u' && !this.obsMap.has(x + ',' + y)) { const [nx, ny] = nodo(x, y); this.poner('puente', nx, ny, 1.3, 1.3, 0.65, 0.65, (c) => A.dibujarPuente(c, false)); }
    this.reparados.forEach((o) => { if (o.tipo === 'camino_roto') { const [nx, ny] = nodo(o.x, o.y); this.poner('rep', nx, ny, 1, 1, 0.5, 0.5, A.dibujarCaminoReparado); } });
    g.drawImage(this.mundo.copas, -PAD, -PAD, this.mundo.W, this.mundo.H);
    // entidades ordenadas por profundidad
    const it = [];
    m.obstaculos.filter((o) => o.estado === 'activo').forEach((o) => it.push({ y: nodo(o.x, o.y)[1] + 0.4, f: () => this.dibujarObs(o) }));
    m.pilas.forEach((p) => it.push({ y: nodo(p.x, p.y)[1] + 0.4, f: () => this.dibujarPila(p) }));
    this.trabajadores.forEach((w) => it.push({ y: w.y + 0.25, f: () => this.dibujarObrero(w) }));
    it.sort((a, b) => a.y - b.y).forEach((e) => e.f());
    this.dibujarEtiquetas();
    this.particulas.forEach((p) => { g.beginPath(); g.arc(p.x, p.y, 0.05 + 0.04 * p.v, 0, 7); g.fillStyle = p.c + Math.min(1, p.v * 1.4) + ')'; g.fill(); });
    g.textAlign = 'center'; g.lineJoin = 'round';
    this.flotantes.forEach((f) => { const a = Math.min(1, f.v); g.globalAlpha = a; g.font = 'bold 0.38px "Trebuchet MS", sans-serif'; g.lineWidth = 0.09; g.strokeStyle = '#3a2410'; g.fillStyle = f.ico ? '#fff3b0' : '#b8ff9a';
      const ancho = g.measureText(f.txt).width + (f.ico ? 0.36 : 0), x0 = f.x - ancho / 2;
      g.strokeText(f.txt, x0 + (f.ico ? 0.18 + g.measureText(f.txt).width / 2 : ancho / 2), f.y); g.fillText(f.txt, x0 + (f.ico ? 0.18 + g.measureText(f.txt).width / 2 : ancho / 2), f.y);
      if (f.ico && this.iconos[f.ico].complete) g.drawImage(this.iconos[f.ico], x0 + ancho - 0.34, f.y - 0.32, 0.36, 0.36); g.globalAlpha = 1; });
  }
  dibujarObs(o) {
    const g = this.ctx, k = o.tipo, sac = o.sacudir > 0 ? Math.sin(o.sacudir * 40) * 0.04 : 0, [nx, ny] = nodo(o.x, o.y), x = nx + sac, y = ny + 0.05;
    const fn = { arbol: A.obsArbol, roca: A.obsRoca, camino_roto: A.obsCaminoRoto, puente_roto: (c) => A.dibujarPuente(c, true) }[k];
    this.poner('obs-' + k, x, y, 1.7, 1.7, 0.85, 1.0, fn); void g;
  }
  dibujarPila(p) {
    const [x, y0] = nodo(p.x, p.y), y = y0 + 0.05, fn = { madera: (c) => A.pilaTroncos(c, p.n), piedra: (c) => A.pilaPiedras(c, p.n), comida: (c) => A.pilaComida(c, p.n), oro: (c) => A.pilaOro(c, p.n) }[p.tipo];
    const esc = p.nuevo ? Math.min(1, (p.nuevo -= 0.05) < 0 ? 1 : 1 - p.nuevo) : 1; void esc;
    this.poner(`pila-${p.tipo}-${Math.min(p.n, 6)}`, x, y, 1.3, 1.3, 0.65, 0.8, fn);
    if (p.tipo === 'oro') { const a = (Math.sin(this.t * 4 + p.x) + 1) / 2, g = this.ctx; g.save(); g.translate(x + 0.15, y - 0.3); g.rotate(this.t); g.globalAlpha = a; g.fillStyle = '#fff'; g.fillRect(-0.01, -0.09, 0.02, 0.18); g.fillRect(-0.09, -0.01, 0.18, 0.02); g.restore(); }
    if (p.n > 1) { const g = this.ctx; g.font = 'bold 0.26px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.lineWidth = 0.07; g.strokeStyle = '#3a2410'; g.fillStyle = '#fff'; g.strokeText('x' + p.n, x + 0.34, y + 0.05); g.fillText('x' + p.n, x + 0.34, y + 0.05); }
  }
  dibujarObrero(w) {
    const g = this.ctx; A.obrero(g, w.x, w.y + 0.1, w.dir, w.fase, w.estado === 'trabaja', this.t + w.id, w.color);
    if (w.estado === 'trabaja') { const x = w.x, y = w.y - 0.6; g.beginPath(); g.arc(x, y, 0.16, 0, 7); g.fillStyle = 'rgba(30,20,10,.65)'; g.fill(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, 0.16, -1.57, -1.57 + w.prog * 6.283); g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); }
  }
  dibujarEtiquetas() {
    const g = this.ctx;
    this.mapa.obstaculos.filter((o) => o.estado === 'activo' && !o.tarea).forEach((o) => {
      const c = this.coste(o), ks = Object.keys(c), ancho = ks.length * 0.62 + 0.12, [nx, ny] = nodo(o.x, o.y), x = nx - ancho / 2, y = ny - 0.85;
      g.beginPath(); A.rr(g, x, y, ancho, 0.36, 0.18); g.fillStyle = 'rgba(42,26,10,.82)'; g.fill(); g.strokeStyle = '#d9a83a'; g.lineWidth = 0.025; g.stroke();
      ks.forEach((k, i) => { const ok = this.rec[k] >= c[k], px = x + 0.08 + i * 0.62;
        if (this.iconos[k].complete) g.drawImage(this.iconos[k], px, y + 0.02, 0.32, 0.32);
        g.font = 'bold 0.26px "Trebuchet MS", sans-serif'; g.textAlign = 'left'; g.fillStyle = ok ? '#fff6d0' : '#ff7a6a'; g.fillText(String(c[k]), px + 0.33, y + 0.27); });
    });
  }
}
