// Motor del juego: estado, trabajadores, tareas, recursos, objetivos, cámara y dibujo dinámico.
import { construir, NIVELES, DEF_OBSTACULOS, NOMBRES_REC, nodo } from './niveles.js';
import { Mundo, PAD } from './render.js';
import * as A from './arte.js';
import { crearCanvas, clamp, esFlojo } from './util.js';
import { Sonido } from './audio.js';
import { Perfil } from './perfil.js';
import { epilogoDeRegion } from './final.js';
import { Ajustes } from './ajustes.js';
// Los trabajadores regresan a casa tras cada tarea (mecánica original): el tiempo de cada nivel se amplía para compensar los trayectos de vuelta.
const TIEMPO_VUELTA = +(globalThis.__TV || 3);

const VEL = 2.6;         // casillas por segundo
// Bonus del género: botas (andar más rápido), pico (trabajar más rápido), renovar (los edificios producen ya) y trabajador extra (ayuda un rato)
const BONUS = { vel: { recarga: 35, dura: 12 }, pico: { recarga: 35, dura: 12 }, renovar: { recarga: 45, dura: 0 }, extra: { recarga: 50, dura: 25 } };
const REC = ['comida', 'madera', 'piedra', 'oro'];

export class Juego {
  constructor(canvas, hud, nivelId, alSalir, opts = {}) {
    this.modo = opts.modo || 'normal';
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.hud = hud; this.alSalir = alSalir;
    this.def = opts.def || NIVELES.find((n) => n.id === nivelId) || NIVELES[0];
    this.iconos = {}; REC.forEach((t) => { const i = new Image(); i.src = A.iconoRecurso(t); this.iconos[t] = i; });
    this.cam = { z: 1, x: 0, y: 0 }; this.punt = new Map(); this.gesto = null;
    this.reiniciar();
    this._resize = () => this.ajustar(); addEventListener('resize', this._resize);
    this._pantalla = async () => { try { if (this.activo !== false && !document.hidden && navigator.wakeLock && !this._wl) { this._wl = await navigator.wakeLock.request('screen'); this._wl.addEventListener('release', () => { this._wl = null; }); } } catch (e) { /* no disponible */ } }; // la pantalla no se apaga mientras se juega
    document.addEventListener('visibilitychange', this._pantalla); this._pantalla();
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, (this['_' + n] = (e) => this[n](e))));
    this._rueda = (e) => { e.preventDefault(); this.zoomEn(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015)); }; canvas.addEventListener('wheel', this._rueda, { passive: false });
    document.documentElement.style.background = document.body.style.background = '#2b5a2a'; this.ajustar(); this.activo = true; this.ultimo = performance.now();
    this.ema = 0.016; this.lentos = 0; this.bajaAuto = esFlojo(); this._bucle = (ms) => { if (!this.activo) return; const dt = Math.min(0.05, (ms - this.ultimo) / 1000); this.ultimo = ms; this.ema += (dt - this.ema) * 0.05; if (Ajustes.datos.calidad === 'auto' && !this.bajaAuto) { this.lentos = this.ema > 0.031 ? this.lentos + 1 : 0; if (this.lentos > 150) this.bajaAuto = true; } try { this.tick(dt); if (!this.baja || this.ema > 0.025 || ((this._nf = (this._nf || 0) + 1) & 1)) this.dibujar(); } catch (e) { this.errores = (this.errores || 0) + 1; if (this.errores <= 3) console.error('Error en el bucle', e); } requestAnimationFrame(this._bucle); };
    requestAnimationFrame(this._bucle);
  }
  destruir() {
    document.documentElement.style.background = document.body.style.background = ''; this.activo = false; removeEventListener('resize', this._resize); document.removeEventListener('visibilitychange', this._pantalla); if (this._wl) { this._wl.release().catch(() => {}); this._wl = null; } Sonido.musica(false);
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach((n) => this.canvas.removeEventListener(n, this['_' + n])); this.canvas.removeEventListener('wheel', this._rueda);
  }

  reiniciar() {
    this.mapa = construir(this.def); const m = this.mapa;
    const P = Perfil.mejoras(); this.vel = VEL * (1 + 0.08 * P.botas); this.recMul = 1 - 0.1 * P.recarga; this.mult = this.modo === 'contrarreloj' ? 1.5 : 1;
    this.rec = { ...this.def.recursos }; this.rec.comida += P.mochila + 3; this.puntos = 0; this.oroGanado = 0; this.usado = 0;
    this.total = this.def.tiempo * TIEMPO_VUELTA * (1 + 0.08 * P.reloj) * (this.modo === 'contrarreloj' ? 0.75 : 1);
    this.restante = this.total; this.estado = 'intro'; this.t = 0;
    this.iniciado = false; this.aros = []; this.plagas = []; { const [rg, nv] = String(this.def.id).split('.').map(Number), cuando = rg >= 2 ? (nv % 2 === 0 ? [0.28, 0.6] : [0.42]) : []; this.olas = cuando.map((f) => ({ t: f * this.total * 0.5, n: 2 + rg - 2 + (nv > 6 ? 1 : 0), hecha: false })); }
    this.tareas = []; this.flotantes = []; this.particulas = []; this.reparados = [];
    this.bonus = { vel: { carga: 0, activo: 0 }, pico: { carga: 0, activo: 0 }, renovar: { carga: 0, activo: 0 }, extra: { carga: 0, activo: 0 } };
    this.trabajadores = []; for (let i = 0; i < this.def.trabajadores - m.mejorasCasa + P.equipo; i++) this.nuevoTrabajador();
    this.guia = Perfil.datos.stats.partidas === 0 && this.def.id === '1.1' && this.modo === 'normal'; this.asignaciones = 0;
    this.indexar();
    { // los edificios a los que ya se puede llegar al empezar empiezan en ruinas (hay que repararlos); los que quedan tras obstáculos funcionan y se alcanzan al despejar el camino
      const ps = m.productores, ini = new Set([m.inicio.join(',')]);
      ps.forEach((p, i) => { const llega = !!this.ruta(p.sale, ini); p.reparado = !llega; m.obstaculos.forEach((o) => { if (o.tipo === 'edificio_roto' && o.prod === i && !llega) o.estado = 'hecho'; }); });
      this.indexar(); }
    this.puentes = this.calcPuentes(); this.hud.reiniciar(this); this.initAmbiente();
    this.hud.recursos(this.rec); this.hud.objetivos(this.listaObjetivos()); this.hud.puntos(0); this.hud.bonus(this.bonus, BONUS); this.hud.nivel(this.def);
    { // consejos que se muestran una sola vez, la primera vez que aparece cada mecánica
      const H = Perfil.datos.historia, m2 = this.mapa, T = [];
      if (m2.obstaculos.some((o) => o.tipo === 'edificio_roto' && o.estado === 'activo') && !H.tip_ruina) T.push(['tip_ruina', '<b>Edificios en ruinas:</b> repáralos (tócalos) para que vuelvan a producir recursos.']);
      if (m2.mejorasCasa && !H.tip_cabana) T.push(['tip_cabana', '<b>La cabaña:</b> tócala para mejorarla y conseguir un trabajador más. Tras cada tarea, los trabajadores vuelven a ella.']);
      if (this.olas.length && !H.tip_plaga) T.push(['tip_plaga', '<b>Plagas:</b> si aparecen bichos, tócalos para eliminarlos; mientras tanto nadie sale de casa.']);
      if (m2.pilas.some((q) => q.tipo === 'flor') && !H.tip_flor) T.push(['tip_flor', '<b>Flores:</b> recoge las flores silvestres del camino para cumplir el objetivo.']);
      T.forEach(([k]) => Perfil.marcarVisto(k)); this.consejosNuevos = T.map((q) => q[1]).join('<br>');
    }
    this.hud.intro(this.def, this.listaObjetivos(), () => this.empezar(), this.modo, this.consejosNuevos);
  }
  empezar() { if (this.estado !== 'intro') return; this.estado = 'jugando'; if (this.guia) this.hud.toast('Toca el aro brillante para enviar a un trabajador'); Sonido.iniciar(); Sonido.empezar(); Sonido.musica(true, 'r' + Math.min(5, Math.max(1, +String(this.def.id).split('.')[0] || 1))); }
  calcPuentes() {
    const m = this.mapa, vis = new Set(), out = [], es = (x, y) => x >= 0 && y >= 0 && x < m.cols && y < m.rows && m.terreno[y][x] === 'u';
    for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) { if (!es(x, y) || vis.has(x + ',' + y)) continue; const tiles = [], q = [[x, y]]; vis.add(x + ',' + y);
      for (let i = 0; i < q.length; i++) { tiles.push(q[i]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const a = q[i][0] + dx, b = q[i][1] + dy, k = a + ',' + b; if (es(a, b) && !vis.has(k)) { vis.add(k); q.push([a, b]); } }); }
      const xs = tiles.map((t) => t[0]), ys = tiles.map((t) => t[1]), vert = Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs);
      tiles.sort((p, q2) => (vert ? p[1] - q2[1] : p[0] - q2[0])); out.push({ tiles, vert }); }
    return out;
  }
  ranura(i) { return [((i % 3) - 1) * 0.3, Math.floor(i / 3) * 0.2]; } // sitio de cada trabajador junto a la cabaña
  nuevoTrabajador() { const m = this.mapa, i = this.trabajadores.length, [nx, ny] = nodo(m.inicio[0], m.inicio[1]), [ox, oy] = this.ranura(i); const w = { id: i, x: nx + ox, y: ny + oy, tx: m.inicio[0], ty: m.inicio[1], camino: [], tarea: null, estado: 'libre', dir: 1, fase: 0, prog: 0, color: ['#3b6fd4', '#c8503a', '#3b9a5a'][i % 3] }; this.trabajadores.push(w); return w; }
  indexar() { this.obsMap = new Map(); this.mapa.obstaculos.forEach((o) => { if (o.estado === 'activo' && o.tipo !== 'edificio_roto' && o.tipo !== 'mejora_casa') this.obsMap.set(o.x + ',' + o.y, o); }); }
  initAmbiente() {
    const tema = this.def.tema; this.amb = Array.from({ length: tema === 'nieve' ? 90 : 36 }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.04, ph: Math.random() * 6.28, s: 0.5 + Math.random() }));
    this.aves = Array.from({ length: 3 }, (_, i) => ({ x: -0.2 - i * 0.5, y: 0.12 + i * 0.1, v: 0.018 + i * 0.004, fase: i }));
  }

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
  coste(obs) { const k = 1, r = {}; Object.entries(obs.costeBase || DEF_OBSTACULOS[obs.tipo].coste).forEach(([a, b]) => { r[a] = Math.max(1, Math.ceil(b * k)); }); return r; }
  aro(obj, col, tipo) { const [x, y] = tipo === 'pila' ? nodo(obj.x, obj.y) : nodo(obj.x, obj.y); this.aros.push({ x, y, col, v: 1, r: tipo === 'pila' ? 0.45 : 0.62 }); }
  asignar(obj, tipo) {
    if (this.estado !== 'jugando') return;
    if (obj.tarea) { this.hud.toast('Ya se está atendiendo'); return; }
    const tarea = { tipo, obj, coste: {} }, rojo = (txt) => { this.aro(obj, '#e53935', tipo); this.hud.toast(txt); obj.sacudir = 0.4; Sonido.error(); };
    // aro rojo: bloqueado o inalcanzable
    if (this.metasDe(tarea).size === 0 || !this.libreAlguna(tarea)) { rojo('No hay camino hasta allí'); return; }
    if (this.plagas.length) { rojo('¡Hay plaga! Los trabajadores no salen de casa hasta que la elimines'); return; }
    // aro naranja: faltan recursos
    let coste = {};
    if (tipo === 'obstaculo') { coste = this.coste(obj); const falta = Object.entries(coste).find(([k, v]) => this.rec[k] < v); if (falta) { this.aro(obj, '#fb8c00', tipo); this.hud.toast(`Falta ${NOMBRES_REC[falta[0]].toLowerCase()}`); this.hud.parpadeo(falta[0]); obj.sacudir = 0.4; Sonido.error(); return; } }
    tarea.coste = coste;
    // aro azul: se puede hacer, pero no hay trabajador libre (no se pueden encolar órdenes: cada trabajador debe volver a casa)
    if (!this.trabajadores.some((w) => w.estado === 'libre' && this.ruta([w.tx, w.ty], this.metasDe(tarea)))) { this.aro(obj, '#1e88e5', tipo); this.hud.toast('No hay ningún trabajador libre: espera a que vuelva a casa'); Sonido.error(); return; }
    // aro verde: adelante
    this.aro(obj, '#43a047', tipo); this.iniciado = true;
    Object.entries(coste).forEach(([k, v]) => this.cambiar(k, -v));
    obj.tarea = tarea; this.tareas.push(tarea); this.asignaciones++; if (this.asignaciones >= 7) this.guia = false; Sonido.toque(); this.despachar();
  }
  // ----- plagas (murciélagos): mientras haya alguna, los trabajadores no salen de casa; se eliminan tocándolas -----
  actualizarPlagas(dt) {
    this.olas.forEach((o) => { if (!o.hecha && this.usado >= o.t) { o.hecha = true; const h = nodo(...this.mapa.inicio), W = this.mapa.cols, H = this.mapa.rows;
      for (let i = 0; i < o.n; i++) { const lado = Math.floor(Math.random() * 4), x = lado === 0 ? -1 : lado === 1 ? W + 1 : Math.random() * W, y = lado === 2 ? -1 : lado === 3 ? H + 1 : Math.random() * H;
        this.plagas.push({ vidas: 1, k: ((rg) => (rg === 3 ? 'avispon' : rg === 4 ? 'polvo' : rg === 5 ? (i === 0 ? 'leon' : i % 2 ? 'avispon' : 'murcielago') : 'murcielago'))(+String(this.def.id).split('.')[0]), x, y, hx: h[0] + (Math.random() - 0.5) * 6, hy: h[1] + (Math.random() - 0.5) * 4, ph: Math.random() * 6, rt: 0, v: 1 }); }
      { const l = this.plagas[this.plagas.length - 1]; if (l.k === 'leon') l.vidas = 3; const k = this.plagas.some((q) => q.k === 'leon') ? 'leon' : l.k; this.hud.toast(k === 'leon' ? '¡Un león! Tócalo tres veces para espantarlo' : k === 'avispon' ? '¡Avispones! Tócalos para espantarlos' : k === 'polvo' ? '¡Torbellinos de polvo! Tócalos para disiparlos' : '¡Murciélagos! Tócalos para ahuyentarlos'); } Sonido.error(); } });
    this.plagas.forEach((b) => { b.rt -= dt; if (b.rt <= 0) { const h = nodo(...this.mapa.inicio); b.rt = 1 + Math.random() * 1.5; b.hx = h[0] + (Math.random() - 0.5) * 7; b.hy = h[1] + (Math.random() - 0.5) * 5; }
      if (b.golpe > 0) b.golpe -= dt; const dx = b.hx - b.x, dy = b.hy - b.y, d = Math.hypot(dx, dy) || 1, vel = b.k === 'leon' ? 1.3 : 2.6; b.x += dx / d * Math.min(d, vel * dt) + Math.sin(this.t * 7 + b.ph) * dt * 1.2; b.y += dy / d * Math.min(d, vel * dt) + Math.cos(this.t * 6 + b.ph) * dt * 1.2; });
  }
  vibrar(ms) { try { if (Ajustes.datos.vibracion && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* nada */ } }
  matarPlaga(b) { this.vibrar(30); this.plagas = this.plagas.filter((q) => q !== b); this.puntos += 25; Sonido.golpe(); for (let i = 0; i < 8; i++) this.particulas.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.4, v: 0.7, c: 'rgba(60,40,80,' }); this.flotantes.push({ x: b.x, y: b.y - 0.4, txt: '+25', v: 1.1 }); if (!this.plagas.length) this.hud.toast('¡Plaga eliminada!'); }
  dibujarPlagas(g) {
    this.plagas.forEach((b) => { if (b.k === 'leon') return this.dibujarLeon(g, b); if (b.k === 'avispon') return this.dibujarAvispon(g, b); if (b.k === 'polvo') return this.dibujarPolvo(g, b); const al = Math.sin(this.t * 22 + b.ph) * 0.5 + 0.5; g.save(); g.translate(b.x, b.y - 0.9 + Math.sin(this.t * 5 + b.ph) * 0.08); g.scale(1.8, 1.8);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 0.95, 0.16, 0.05, 0, 0, 7); g.fill();
      [-1, 1].forEach((sg) => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(sg * 0.22, -0.2 - al * 0.14, sg * 0.4, -0.04 - al * 0.1); g.quadraticCurveTo(sg * 0.32, 0.02, sg * 0.26, 0.04); g.quadraticCurveTo(sg * 0.18, 0.1, sg * 0.1, 0.06); g.quadraticCurveTo(sg * 0.05, 0.12, 0, 0.08); g.closePath(); g.fillStyle = '#4a3a66'; g.fill(); g.strokeStyle = '#1c1430'; g.lineWidth = 0.025; g.stroke(); });
      g.beginPath(); g.ellipse(0, 0.04, 0.1, 0.13, 0, 0, 7); g.fillStyle = '#2c2244'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.07, -0.08); g.lineTo(-0.05, -0.17); g.lineTo(-0.01, -0.1); g.moveTo(0.07, -0.08); g.lineTo(0.05, -0.17); g.lineTo(0.01, -0.1); g.fillStyle = '#2c2244'; g.fill();
      g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(-0.035, -0.02, 0.02, 0, 7); g.arc(0.035, -0.02, 0.02, 0, 7); g.fill(); g.restore(); });
  }
  dibujarLeon(g, b) {
    const sac = b.golpe > 0 ? Math.sin(b.golpe * 60) * 0.05 : 0, dir = b.hx >= b.x ? 1 : -1, an = Math.sin(this.t * 6 + b.ph) * 0.05; g.save(); g.translate(b.x + sac, b.y - 0.35); g.scale(dir * 1.6, 1.6); g.lineJoin = 'round'; g.lineWidth = 0.03; g.strokeStyle = '#4a2a08';
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 0.3, 0.38, 0.08, 0, 0, 7); g.fill();
    g.fillStyle = '#d9a040'; [[-0.2, an], [0.18, -an]].forEach(([x, o]) => { g.fillRect(x - 0.04, 0.05, 0.08, 0.25 + o); g.strokeRect(x - 0.04, 0.05, 0.08, 0.25 + o); });
    g.beginPath(); g.ellipse(0, 0, 0.34, 0.2, 0, 0, 7); g.fillStyle = '#e5ad4a'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.32, -0.02); g.quadraticCurveTo(-0.5, -0.05, -0.46, 0.18); g.strokeStyle = '#4a2a08'; g.stroke(); g.beginPath(); g.arc(-0.46, 0.2, 0.04, 0, 7); g.fillStyle = '#8a4a10'; g.fill();
    g.beginPath(); g.arc(0.33, -0.1, 0.22, 0, 7); g.fillStyle = '#9a5a18'; g.fill(); g.stroke(); g.beginPath(); g.arc(0.36, -0.08, 0.14, 0, 7); g.fillStyle = '#f0c060'; g.fill(); g.stroke();
    g.fillStyle = '#2a1a05'; g.beginPath(); g.arc(0.4, -0.12, 0.025, 0, 7); g.arc(0.31, -0.12, 0.025, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.4, -0.03, 0.04, 0.03, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 0.12px sans-serif'; g.textAlign = 'center'; g.fillText('♥'.repeat(Math.max(0, b.vidas)), 0.1, -0.42); g.restore();
  }
  dibujarAvispon(g, b) {
    const al = Math.sin(this.t * 45 + b.ph) * 0.4; g.save(); g.translate(b.x, b.y - 0.9 + Math.sin(this.t * 6 + b.ph) * 0.07); g.scale(1.8, 1.8); g.lineJoin = 'round';
    g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 0.95, 0.15, 0.045, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(225,242,255,.8)'; g.strokeStyle = '#5a7a90'; g.lineWidth = 0.02; [[-0.08, -0.16 + al * 0.1], [0.08, -0.17 - al * 0.1]].forEach(([dx, dy]) => { g.beginPath(); g.ellipse(dx, dy, 0.14, 0.07, -0.6, 0, 7); g.fill(); g.stroke(); });
    g.beginPath(); g.ellipse(0, 0, 0.2, 0.12, 0, 0, 7); g.fillStyle = '#f2c230'; g.fill(); g.strokeStyle = '#2a1a05'; g.lineWidth = 0.03; g.stroke(); g.fillStyle = '#2a1a05'; [-0.07, 0.02, 0.1].forEach((x) => g.fillRect(x - 0.015, -0.1, 0.03, 0.2)); g.beginPath(); g.arc(0.2, -0.02, 0.07, 0, 7); g.fill(); g.beginPath(); g.moveTo(-0.2, 0); g.lineTo(-0.3, 0.03); g.lineTo(-0.2, 0.05); g.fill(); g.restore();
  }
  dibujarPolvo(g, b) {
    g.save(); g.translate(b.x, b.y - 0.5); for (let i = 0; i < 6; i++) { const a = this.t * 5 + i * 1.1 + b.ph, y = -0.35 + i * 0.16, r = 0.1 + i * 0.045; g.beginPath(); g.ellipse(Math.sin(a) * 0.08, y, r + 0.06, r * 0.45, 0, 0, 7); g.fillStyle = `rgba(${196 - i * 6},${166 - i * 6},${118 - i * 6},${0.78})`; g.fill(); g.strokeStyle = 'rgba(80,56,30,.5)'; g.lineWidth = 0.02; g.stroke(); }
    g.fillStyle = 'rgba(230,205,150,.7)'; for (let i = 0; i < 5; i++) { const a = this.t * 7 + i * 1.3 + b.ph; g.beginPath(); g.arc(Math.cos(a) * 0.38, -0.2 + Math.sin(a * 1.3) * 0.3, 0.03, 0, 7); g.fill(); } g.restore();
  }
  dibujarAros(g) {
    // anillos de estado de una orden: rojo (bloqueada), naranja (faltan recursos), azul (sin trabajador libre), verde (en marcha)
    this.aros = this.aros.filter((a) => (a.v -= 0.018) > 0); this.aros.forEach((a) => { g.save(); g.globalAlpha = Math.min(1, a.v * 1.6); g.beginPath(); g.ellipse(a.x, a.y + 0.1, a.r + (1 - a.v) * 0.15, (a.r + (1 - a.v) * 0.15) * 0.55, 0, 0, 7); g.strokeStyle = a.col; g.lineWidth = document.body.classList.contains('alto-contraste') ? 0.16 : 0.09; g.stroke(); g.fillStyle = a.col + '33'; g.fill();
      // símbolo dentro del aro (no depende solo del color): ✓ en marcha, ✕ bloqueado, ! faltan recursos, ⏳ sin trabajador libre
      const ico = { '#43a047': '✓', '#e53935': '✕', '#fb8c00': '!', '#1e88e5': '…' }[a.col]; if (ico) { g.globalAlpha = Math.min(1, a.v * 2); g.font = 'bold 0.5px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.lineWidth = 0.1; g.strokeStyle = '#2a1808'; g.fillStyle = '#fff'; g.strokeText(ico, a.x, a.y - 0.45 - (1 - a.v) * 0.3); g.fillText(ico, a.x, a.y - 0.45 - (1 - a.v) * 0.3); }
      g.restore(); });
    // relojes de reposición: las pilas que se regeneran muestran el tiempo que falta (en las pilas ya recogidas)
    this.mapa.productores.forEach((p) => { const [sx, sy] = p.sale; if (!p.reparado || this.mapa.pilas.some((q) => q.x === sx && q.y === sy)) return; const [nx, ny] = nodo(sx, sy), f = 1 - Math.max(0, p.reloj) / p.cada;
      g.save(); g.beginPath(); g.arc(nx, ny, 0.22, 0, 7); g.fillStyle = 'rgba(30,20,10,.55)'; g.fill(); g.beginPath(); g.moveTo(nx, ny); g.arc(nx, ny, 0.19, -1.5708, -1.5708 + f * 6.2832); g.closePath(); g.fillStyle = '#ffe27a'; g.fill(); g.beginPath(); g.arc(nx, ny, 0.22, 0, 7); g.strokeStyle = '#3a2410'; g.lineWidth = 0.035; g.stroke(); g.restore(); });
  }
  libreAlguna(tarea) { const metas = this.metasDe(tarea); return this.trabajadores.some((w) => this.ruta([w.tx, w.ty], metas)); }
  despachar() {
    for (let i = 0; i < this.tareas.length;) {
      const tarea = this.tareas[i], metas = this.metasDe(tarea); let mejor = null, mr = null;
      this.trabajadores.filter((w) => w.estado === 'libre').forEach((w) => { const r = this.ruta([w.tx, w.ty], metas); if (r && (!mr || r.length < mr.length)) { mejor = w; mr = r; } });
      if (mejor) { mejor.camino = this.trazar(mr); mejor.tarea = tarea; mejor.estado = mejor.camino.length ? 'camina' : 'trabaja'; mejor.prog = 0; tarea.w = mejor; this.tareas.splice(i, 1); } else i++;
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
  cambiar(tipo, n) { this.rec[tipo] += n; this.hud.recursos(this.rec, tipo, n); }
  factor() { return this.bonus.vel.activo > 0 ? 1.8 : 1; }

  tick(dt) {
    this.t += dt; this.actualizarAmbiente(dt);
    if (this.estado === 'pausa' || this.estado === 'intro') return;
    this.actualizarFx(dt);
    if (this.estado !== 'jugando') return;
    if (!this.iniciado) return; // como en el original: el reloj no corre hasta dar la primera orden
    this.actualizarPlagas(dt);
    this.usado += dt; if (this.modo !== 'relajado') this.restante -= dt; this.hud.tiempo(this.restante, this.total, this.modo === 'relajado', this.usado);
    Object.entries(BONUS).forEach(([k, b]) => { const s = this.bonus[k]; if (s.activo > 0) s.activo -= dt; else if (s.carga < 1) { s.carga = Math.min(1, s.carga + dt / (b.recarga * this.recMul)); } });
    if (this.extra && this.bonus.extra.activo <= 0 && this.extra.estado === 'libre') { this.trabajadores = this.trabajadores.filter((w) => w !== this.extra); this.extra = null; }
    this.hud.bonus(this.bonus, BONUS);
    this.mapa.productores.forEach((p) => { if (!p.reparado) return; p.reloj -= dt; if (p.reloj > 0) return; p.reloj = p.cada; const [sx, sy] = p.sale;
      const pila = this.mapa.pilas.find((q) => q.x === sx && q.y === sy);
      if (!pila) this.mapa.pilas.push({ id: 'g' + Math.random(), tipo: p.recurso, x: sx, y: sy, n: p.cant, nuevo: 1 });
      else if (pila.tipo === p.recurso && !pila.tarea) pila.n = Math.min(p.max, pila.n + p.cant); });
    const f = this.factor();
    this.trabajadores.forEach((w) => {
      if (w.estado === 'camina' || w.estado === 'regresa') {
        let paso = this.vel * f * dt;
        while (paso > 0 && w.camino.length) { const p = w.camino[0], dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy);
          if (d <= paso) { w.x = p.x; w.y = p.y; w.tx = p.tx; w.ty = p.ty; w.camino.shift(); paso -= d; } else { w.x += dx / d * paso; w.y += dy / d * paso; if (Math.abs(dx) > 0.01) w.dir = dx > 0 ? 1 : -1; paso = 0; } }
        w.fase += dt * f;
        if (!w.camino.length && w.estado === 'regresa') { w.estado = 'libre'; w.tx = this.mapa.inicio[0]; w.ty = this.mapa.inicio[1]; }
        else if (!w.camino.length) { w.estado = 'trabaja'; w.prog = 0; const o = w.tarea.obj, [ox] = nodo(o.x, o.y); if (Math.abs(ox - w.x) > 0.1) w.dir = ox > w.x ? 1 : -1; }
      } else if (w.estado === 'trabaja') {
        const dur = w.tarea.tipo === 'pila' ? 0.9 : DEF_OBSTACULOS[w.tarea.obj.tipo].tiempo, antes = w.prog; w.prog += dt * (this.bonus.pico.activo > 0 ? 2 : 1) / dur;
        if (w.tarea.tipo !== 'pila' && Math.floor(antes * dur * 3) !== Math.floor(w.prog * dur * 3)) Sonido.golpe();
        if (Math.random() < dt * 5) { const [nx, ny] = nodo(w.tarea.obj.x, w.tarea.obj.y); this.particulas.push({ x: nx + (Math.random() - 0.5) * 0.5, y: ny + 0.1, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random() * 0.5, v: 0.6, c: 'rgba(120,95,60,' }); }
        if (w.prog >= 1) this.completar(w);
      }
    });
    this.despachar(); this.comprobarFin();
  }
  completar(w) {
    const tarea = w.tarea, o = tarea.obj, [nx, ny] = nodo(o.x, o.y); w.tarea = null; w.estado = 'libre'; w.camino = [];
    { const h = this.mapa.inicio, r = (w.tx !== h[0] || w.ty !== h[1]) ? this.ruta([w.tx, w.ty], new Set([h[0] + ',' + h[1]])) : null; if (r && r.length > 1) { w.camino = this.trazar(r); const [ox, oy] = this.ranura(w.id), u = w.camino.length - 1; w.camino[u].x += ox; w.camino[u].y += oy; if (u > 0) { w.camino[u - 1].x += ox * 0.5; w.camino[u - 1].y += oy * 0.5; } w.estado = 'regresa'; } } // mecánica original: cada trabajador vuelve a la casa antes de aceptar otra tarea
    if (tarea.tipo === 'pila') {
      if (o.tipo === 'flor') { this.flores = (this.flores || 0) + 1; this.puntos += 30; Sonido.recoger(); } else this.cambiar(o.tipo, o.n); if (o.tipo === 'oro') { this.oroGanado += o.n; Perfil.registrar('oro', o.n); Sonido.moneda(); } else Sonido.recoger(); this.puntos += 10 * o.n;
      this.flotantes.push({ x: nx, y: ny - 0.6, txt: '+' + o.n, ico: o.tipo === 'flor' ? null : o.tipo, v: 1.3 }); this.mapa.pilas = this.mapa.pilas.filter((p) => p !== o);
    } else {
      const d = DEF_OBSTACULOS[o.tipo]; o.estado = 'hecho'; this.indexar(); this.puntos += d.puntos; Perfil.registrar('obstaculos'); if (o.tipo === 'camino_roto') Perfil.registrar('caminos'); if (o.tipo === 'puente_roto') Perfil.registrar('puentes');
      this.vibrar(15);
      if (o.tipo === 'edificio_roto') { const p = this.mapa.productores[o.prod]; p.reparado = true; p.reloj = 0; this.flotantes.push({ x: nx, y: ny - 1.1, txt: '¡Reparado!', v: 1.6 }); Sonido.reparar(); }
      if (o.tipo === 'mejora_casa') { this.nuevoTrabajador(); this.flotantes.push({ x: nx, y: ny - 1.1, txt: '¡Nuevo trabajador!', v: 1.8 }); Sonido.reparar(); if (o.nivel + 1 < this.mapa.mejorasCasa) { o.nivel++; o.estado = 'activo'; o.tarea = null; o.costeBase = { madera: 4, piedra: 2 }; this.indexar(); } }
      Object.entries(d.da).forEach(([k, v]) => { this.cambiar(k, v); this.flotantes.push({ x: nx, y: ny - 0.8, txt: '+' + v, ico: k, v: 1.4 }); });
      if (o.tipo === 'camino_roto' || o.tipo === 'puente_roto') { this.reparados.push(o); this.flotantes.push({ x: nx, y: ny - 1.1, txt: '¡Reparado!', v: 1.6 }); Sonido.reparar(); } else Sonido.recoger();
      for (let i = 0; i < 16; i++) this.particulas.push({ x: nx, y: ny + 0.1, vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.6, v: 0.8, c: 'rgba(160,135,95,' });
    }
    this.hud.puntos(this.puntos); this.hud.objetivos(this.listaObjetivos());
  }
  listaObjetivos() {
    return this.mapa.def.objetivos.map((ob) => {
      let hecho, total;
      if (ob.tipo === 'oro') { total = ob.n; hecho = Math.min(this.oroGanado, total); }
      else if (ob.tipo === 'flor') { total = ob.n; hecho = Math.min(this.flores || 0, total); }
      else { const t = this.mapa.obstaculos.filter((o) => DEF_OBSTACULOS[o.tipo].objetivo === ob.tipo); total = t.length; hecho = t.filter((o) => o.estado === 'hecho').length; }
      const falta = total - hecho; return { texto: ob.texto, falta, total, hecho, ok: falta === 0 };
    });
  }
  comprobarFin() {
    if (this.listaObjetivos().every((o) => o.ok)) {
      this.estado = 'ganado'; const fr = this.modo === 'relajado' ? 1 - this.usado / (this.def.tiempo * TIEMPO_VUELTA * 1.2) : this.restante / this.total, e = this.def.estrellas;
      let est = fr >= e.oro ? 3 : fr >= e.plata ? 2 : 1; if (this.modo === 'relajado') est = Math.min(2, est);
      this.puntos = Math.round((this.puntos + Math.max(0, Math.round(this.restante)) * 5) * this.mult); const diario = String(this.def.id).startsWith('D');
      if (!diario) this.guardar(est); Sonido.musica(false); Sonido.victoria();
      const fin = Perfil.fin(this.def, { ganado: true, estrellas: est, puntos: this.puntos, fr, modo: this.modo }), i = NIVELES.indexOf(this.def);
      this.hud.resultado({ ganado: true, estrellas: est, puntos: this.puntos, tiempo: this.usado, siguiente: !diario && NIVELES[i + 1] ? NIVELES[i + 1].id : null, monedas: fin.monedas, logros: fin.nuevos, final: this.def.id === '5.10', epilogo: ((id) => (/^[1-4]\.10$/.test(id) ? epilogoDeRegion(+id[0]) : ''))(String(this.def.id)) });
    } else if (this.modo !== 'relajado' && this.restante <= 0) { this.restante = 0; this.estado = 'perdido'; Sonido.musica(false); Sonido.derrota(); const fin = Perfil.fin(this.def, { ganado: false }); this.hud.resultado({ ganado: false, logros: fin.nuevos }); }
  }
  guardar(est) { try { const k = 'kingdomrestore.progreso', p = JSON.parse(localStorage.getItem(k) || '{}'), a = p[this.def.id] || {}; p[this.def.id] = { estrellas: Math.max(est, a.estrellas || 0), puntos: Math.max(this.puntos, a.puntos || 0), mejorTiempo: Math.min(Math.round(this.usado), a.mejorTiempo || 9999) }; localStorage.setItem(k, JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ } }
  usarBonus(k) {
    const s = this.bonus[k]; if (this.estado !== 'jugando' || s.carga < 1 || s.activo > 0) return; s.carga = 0; s.activo = BONUS[k].dura; this.iniciado = true; Perfil.registrar('bonus'); Sonido.bonus();
    if (k === 'renovar') { this.mapa.productores.forEach((p) => { if (p.reparado) p.reloj = 0; }); this.hud.toast('¡Recursos renovados!'); }
    else if (k === 'extra') { this.extra = this.nuevoTrabajador(); this.extra.temporal = true; this.hud.toast('¡Un ayudante se une al equipo!'); }
    else this.hud.toast(k === 'vel' ? '¡Botas veloces!' : '¡Pico rápido!');
  }
  pausar(p) { if (this.estado === 'jugando' && p) this.estado = 'pausa'; else if (this.estado === 'pausa' && !p) this.estado = 'jugando'; }
  actualizarFx(dt) {
    this.flotantes.forEach((f) => { f.v -= dt; f.y -= dt * 0.6; }); this.flotantes = this.flotantes.filter((f) => f.v > 0);
    this.particulas.forEach((p) => { p.v -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 2.2 * dt; }); this.particulas = this.particulas.filter((p) => p.v > 0);
    this.mapa.obstaculos.forEach((o) => { if (o.sacudir > 0) o.sacudir -= dt; });
  }
  actualizarAmbiente(dt) {
    const nieve = this.def.tema === 'nieve', asc = this.def.tema === 'ceniza';
    this.amb.forEach((a) => { a.y += a.v * dt * (nieve ? 2.5 : asc ? -2 : 1); if (a.y < -0.05) a.y = 1.05; a.x += Math.sin(this.t * 0.7 + a.ph) * dt * 0.02 + (nieve ? 0.004 : 0.012) * dt; if (a.y > 1.05) { a.y = -0.05; a.x = Math.random(); } if (a.x > 1.05) a.x = -0.05; });
    this.aves.forEach((a) => { a.x += a.v * dt; if (a.x > 1.2) { a.x = -0.2; a.y = 0.1 + Math.random() * 0.5; } });
  }

  // ---------- entrada (toque, arrastre, pellizco, rueda) ----------
  aTile(cx, cy) { const r = this.canvas.getBoundingClientRect(), k = this.T * this.cam.z; return [(cx - r.left - this.cam.x) / k - PAD, (cy - r.top - this.cam.y) / k - PAD]; }
  objetivoEn(tx, ty) {
    let mejor = null, md = 0.95;
    const cand = [...this.mapa.obstaculos.filter((o) => o.estado === 'activo').map((o) => [o, 'obstaculo']), ...this.mapa.pilas.map((p) => [p, 'pila'])];
    cand.forEach(([o, t]) => { const [nx, ny] = nodo(o.x, o.y), d = Math.hypot(nx - tx, ny - ty + 0.25); if (d < md) { md = d; mejor = [o, t]; } });
    return mejor;
  }
  objetivoGuia() {
    const libres = this.mapa.obstaculos.filter((o) => o.estado === 'activo' && !o.tarea && Object.entries(this.coste(o)).every(([k, v]) => this.rec[k] >= v) && this.libreAlguna({ tipo: 'obstaculo', obj: o }));
    const pri = (o) => (['arbol', 'roca'].includes(o.tipo) ? 0 : 1); libres.sort((a, b) => pri(a) - pri(b));
    if (libres.length && (this.rec.comida > 1 || !this.mapa.pilas.some((p) => p.tipo === 'comida' && !p.tarea))) return libres[0];
    return this.mapa.pilas.find((p) => !p.tarea && this.libreAlguna({ tipo: 'pila', obj: p })) || libres[0] || null;
  }
  alTocar(cx, cy) { Sonido.iniciar(); const [tx, ty] = this.aTile(cx, cy), b = this.plagas.find((q) => Math.hypot(q.x - tx, q.y - 0.9 - ty) < 1.2 || Math.hypot(q.x - tx, q.y - ty) < 1.2); if (b) { if (--b.vidas > 0) { b.golpe = 0.25; Sonido.golpe(); this.flotantes.push({ x: b.x, y: b.y - 0.8, txt: '¡Grr!', v: 0.7 }); } else this.matarPlaga(b); return; } const o = this.objetivoEn(tx, ty); if (o) this.asignar(o[0], o[1]); }
  pointerdown(e) { e.preventDefault(); this.canvas.setPointerCapture?.(e.pointerId); this.punt.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, mov: false }); this.gesto = { multi: this.punt.size > 1, d0: null, z0: this.cam.z, mueve: false }; }
  pointermove(e) {
    const p = this.punt.get(e.pointerId);
    if (!p) { this.canvas.style.cursor = this.objetivoEn(...this.aTile(e.clientX, e.clientY)) ? 'pointer' : 'grab'; return; }
    const px = p.x, py = p.y; p.x = e.clientX; p.y = e.clientY;
    if (this.punt.size >= 2) { const [a, b] = [...this.punt.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (this.gesto.d0 === null) this.gesto.d0 = d; else { this.zoomEn(cx, cy, d / this.gesto.d0 * this.gesto.z0 / this.cam.z); } this.gesto.multi = true; p.mov = true; return; }
    if (!p.mov && Math.hypot(p.x - p.x0, p.y - p.y0) > 9) p.mov = true;
    if (p.mov && !this.gesto.multi) { this.cam.x += p.x - px; this.cam.y += p.y - py; this.limitar(); }
  }
  pointerup(e) { const p = this.punt.get(e.pointerId); this.punt.delete(e.pointerId); if (p && !p.mov && !this.gesto?.multi) this.alTocar(e.clientX, e.clientY); if (!this.punt.size) this.gesto = null; }
  pointercancel(e) { this.punt.delete(e.pointerId); if (!this.punt.size) this.gesto = null; }
  zoomEn(cx, cy, f) {
    const r = this.canvas.getBoundingClientRect(), z0 = this.cam.z, z1 = clamp(z0 * f, 1, 2.6); if (z1 === z0) return;
    const wx = (cx - r.left - this.cam.x) / (this.T * z0), wy = (cy - r.top - this.cam.y) / (this.T * z0);
    this.cam.z = z1; this.cam.x = cx - r.left - wx * this.T * z1; this.cam.y = cy - r.top - wy * this.T * z1; this.limitar();
  }
  limitar() {
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight, k = this.T * this.cam.z, mw = this.mundo.W * k, mh = this.mundo.H * k;
    this.cam.x = mw <= W ? (W - mw) / 2 : clamp(this.cam.x, W - mw, 0); this.cam.y = mh <= H ? (H - mh) / 2 : clamp(this.cam.y, H - mh, 0);
  }

  // ---------- dibujo ----------
  ajustar() {
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, Math.min(W, H) < 600 ? 1.5 : 2);
    if (!W || !H) return;
    this.dpr = dpr; this.canvas.width = W * dpr; this.canvas.height = H * dpr;
    const wc = this.mapa.cols + PAD * 2, hc = this.mapa.rows + PAD * 2;
    this.T = Math.min(W / wc, H / hc);
    // Presupuesto de memoria: en teléfonos (pantalla pequeña) las capas del mundo son más pequeñas, porque Chrome en Android gama media/baja no llega a reservar tantos lienzos
    const tope = Math.min(W, H) < 600 ? 1600 : 3600, esc = clamp(tope / (wc * this.T * dpr), 1, 2); this.dprR = dpr * esc;
    const primera = !this.mundo; this.mundo = null; this.sprites = new Map();
    for (let intento = 0; !this.mundo; intento++) { // si aun así no hay memoria, se reintenta con menos resolución
      try { this.mundo = new Mundo(this.mapa, this.T, this.dprR); this.mundo.ligero = this.bajaAuto; } catch (e) { if (intento >= 4 || this.dprR <= 1) throw e; this.dprR = Math.max(1, this.dprR * 0.7); this.sprites = new Map(); } }
    if (primera || !this.cam.listo) { this.cam.z = clamp(30 / this.T, 1, 2.2); const [ix, iy] = nodo(...this.mapa.inicio), k = this.T * this.cam.z; this.cam.x = W / 2 - (ix + PAD + 3) * k; this.cam.y = H / 2 - (iy + PAD - 2) * k; this.cam.listo = true; }
    this.limitar();
  }
  spr(key, w, h, ox, oy, fn) {
    let s = this.sprites.get(key);
    if (!s) {
      try { const [c, x] = crearCanvas(w * this.T * this.dprR, h * this.T * this.dprR); x.setTransform(this.dprR * this.T, 0, 0, this.dprR * this.T, ox * this.T * this.dprR, oy * this.T * this.dprR); fn(x); s = { c, w, h, ox, oy }; this.sprites.set(key, s); }
      catch (e) { if (!this._sprVacio) { this._sprVacio = document.createElement('canvas'); this._sprVacio.width = this._sprVacio.height = 1; } return { c: this._sprVacio, w, h, ox, oy }; } // sin memoria: no se dibuja ese sprite, pero el juego sigue
    }
    return s;
  }
  poner(key, x, y, w, h, ox, oy, fn) { const s = this.spr(key, w, h, ox, oy, fn); this.ctx.drawImage(s.c, x - s.ox, y - s.oy, s.w, s.h); }

  get baja() { const c = Ajustes.datos.calidad; return c === 'baja' || (c === 'auto' && this.bajaAuto) || Ajustes.datos.sinMovimiento; }
  dibujar() {
    const g = this.ctx, m = this.mapa, T = this.T, d = this.dpr, z = this.cam.z, k = T * z, M = this.mundo; if (!M) return;
    const W = this.canvas.clientWidth, H = this.canvas.clientHeight;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = M.tema.base; g.fillRect(0, 0, W, H);
    g.drawImage(M.suelo, this.cam.x, this.cam.y, M.W * k, M.H * k);
    g.setTransform(d * k, 0, 0, d * k, d * this.cam.x, d * this.cam.y); g.translate(PAD, PAD);
    // corriente y espuma del agua
    { const cel = M.aguaC, n = cel.length; g.lineCap = 'round'; g.strokeStyle = 'rgba(235,248,255,.5)'; g.lineWidth = 0.02;
      const nr = Math.min(this.baja ? 30 : 120, Math.floor(n * 0.5)); for (let i = 0; i < nr; i++) { const [cx, cy] = cel[(i * 37) % n], ph = this.t * (0.35 + (i % 3) * 0.1) + i * 1.7, x = cx + 0.5 + Math.sin(i * 12.9) * 0.45 + Math.sin(ph) * 0.22, y = cy + 0.5 + Math.cos(i * 7.1) * 0.4 + Math.cos(ph * 0.8) * 0.22, a = Math.sin(this.t * 2 + i) * 0.5 + 0.5; g.globalAlpha = 0.03 + a * 0.13; g.beginPath(); g.moveTo(x - 0.1, y - 0.05); g.quadraticCurveTo(x, y - 0.1, x + 0.1, y - 0.04); g.stroke(); } g.globalAlpha = 1;
      g.strokeStyle = 'rgba(240,250,255,.6)'; g.lineWidth = 0.022;
      M.orillas.forEach((o) => { const q = 0.07 + 0.05 * Math.sin(this.t * 1.6 + o.ph); g.globalAlpha = 0.07 + 0.06 * Math.sin(this.t * 2 + o.ph * 1.7); g.beginPath(); g.moveTo(o.x - o.tx * 0.2, o.y - o.ty * 0.2); g.quadraticCurveTo(o.x + o.nx * q, o.y + o.ny * q, o.x + o.tx * 0.2, o.y + o.ty * 0.2); g.stroke(); });
      g.globalAlpha = 1; }
    // patos en los lagos y peces que saltan en el río
    if (!this.baja) { M.vec.lagos.forEach((l, li) => { for (let k = 0; k < Math.min(3, 1 + Math.floor(l.rx * l.ry / 4)); k++) { const a = this.t * (0.08 + k * 0.03) * (k % 2 ? -1 : 1) + li * 2 + k * 2.1, d = 0.45 + 0.1 * Math.sin(this.t * 0.3 + k), ca = Math.cos(l.ang), sa = Math.sin(l.ang), ex = Math.cos(a) * l.rx * d, ey = Math.sin(a) * l.ry * d, x = l.x + ex * ca - ey * sa, y = l.y + ex * sa + ey * ca, dir = Math.cos(a + (k % 2 ? -1.57 : 1.57)) >= 0 ? 1 : -1;
        g.save(); g.translate(x, y); g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 0.02; g.beginPath(); g.ellipse(0, 0.05, 0.2 + 0.03 * Math.sin(this.t * 2 + k), 0.09, 0, 0, 7); g.stroke(); g.scale(dir, 1);
        g.beginPath(); g.ellipse(0, 0, 0.13, 0.08, 0, 0, 7); g.fillStyle = '#f4f1e6'; g.fill(); g.strokeStyle = 'rgba(60,50,30,.5)'; g.lineWidth = 0.01; g.stroke(); g.beginPath(); g.ellipse(-0.02, 0, 0.07, 0.04, -0.2, 0, 7); g.fillStyle = '#d8d2bf'; g.fill();
        g.beginPath(); g.arc(0.11, -0.07, 0.05, 0, 7); g.fillStyle = '#2f7a4a'; g.fill(); g.beginPath(); g.moveTo(0.15, -0.075); g.lineTo(0.21, -0.055); g.lineTo(0.15, -0.045); g.closePath(); g.fillStyle = '#f0a030'; g.fill(); g.restore(); } });
      M.vec.rios.forEach((rio, ri) => { for (let k = 0; k < 3; k++) { const per = 5 + k * 1.7, ph = ((this.t + ri * 3 + k * 1.9) % per) / per; if (ph > 0.18) continue; const q = rio.dense[Math.floor(((Math.sin(Math.floor((this.t + ri * 3 + k * 1.9) / per) * 12.9898 + k) * 43758.5453) % 1 + 1) % 1 * (rio.dense.length - 1))]; if (!q || q.w < 1.5 || q.x < 0 || q.y < 0 || q.x > m.cols || q.y > m.rows) continue; const u = ph / 0.18, x = q.x + q.nx * 0.2, y = q.y + q.ny * 0.2 - Math.sin(u * Math.PI) * 0.3;
        g.save(); g.globalAlpha = Math.sin(u * Math.PI); g.translate(x + q.tx * u * 0.4, y); g.rotate(Math.atan2(-Math.cos(u * Math.PI) * 0.3, 0.4)); g.beginPath(); g.ellipse(0, 0, 0.09, 0.035, 0, 0, 7); g.fillStyle = '#c9d6df'; g.fill(); g.beginPath(); g.moveTo(-0.08, 0); g.lineTo(-0.14, -0.04); g.lineTo(-0.14, 0.04); g.closePath(); g.fill(); g.restore();
        g.save(); g.globalAlpha = 0.6 * (1 - u); g.strokeStyle = '#ffffff'; g.lineWidth = 0.02; g.beginPath(); g.ellipse(q.x + q.nx * 0.2, q.y + q.ny * 0.2, 0.08 + u * 0.3, 0.04 + u * 0.14, 0, 0, 7); g.stroke(); g.restore(); } }); }
    this.puentes.forEach((pt) => { const a = nodo(...pt.tiles[0]), b = nodo(...pt.tiles[pt.tiles.length - 1]), n = pt.tiles.length, mask = pt.tiles.map(([x, y]) => this.obsMap.has(x + ',' + y)), ang = pt.vert ? Math.PI / 2 + Math.max(-0.25, Math.min(0.25, Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2)) : Math.max(-0.25, Math.min(0.25, Math.atan2(b[1] - a[1], b[0] - a[0] || 1))), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, Ln = n + 0.5;
      const s = this.spr('pte' + n + mask.map(Number).join(''), Ln + 0.6, 2.4, (Ln + 0.6) / 2, 1.2, (c) => A.puenteLargo(c, n, mask)); g.save(); g.translate(mx, my); g.rotate(ang); g.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); g.restore(); });
    this.reparados.forEach((o) => { if (o.tipo === 'camino_roto') { const [nx, ny] = nodo(o.x, o.y); this.poner('rep', nx, ny, 1, 1, 0.5, 0.5, A.dibujarCaminoReparado); } });
    g.drawImage(M.copas, -PAD, -PAD, M.W, M.H);
    M.dibujarArboles(g, this.baja ? 0 : this.t, { x0: -this.cam.x / k - PAD, x1: (W - this.cam.x) / k - PAD, y0: -this.cam.y / k - PAD, y1: (H - this.cam.y) / k - PAD });
    // aspas de los molinos
    M.molinos.forEach((mo, k) => { g.save(); g.translate(mo.x, mo.y); g.rotate(this.baja ? 0.4 : this.t * 0.55 + k);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.fillStyle = '#6a4120'; g.fillRect(-0.02, 0, 0.04, mo.r); g.fillStyle = 'rgba(250,244,224,.95)'; g.fillRect(0.02, mo.r * 0.28, mo.r * 0.2, mo.r * 0.68); g.strokeStyle = '#6a4120'; g.lineWidth = 0.014; g.strokeRect(0.02, mo.r * 0.28, mo.r * 0.2, mo.r * 0.68); g.restore(); }
      g.beginPath(); g.arc(0, 0, 0.06, 0, 7); g.fillStyle = '#3a2410'; g.fill(); g.restore(); });
    // humo y banderas
    M.humos.forEach(([hx, hy], j) => { for (let i = 0; i < (this.baja ? 2 : 5); i++) { const p = (this.t * 0.2 + i / 5 + j * 0.13) % 1, x = hx + Math.sin(p * 6 + i + j) * 0.08 + p * 0.25, y = hy - p * 0.9; g.beginPath(); g.arc(x, y, Math.max(0.01, 0.05 + p * 0.14), 0, 7); g.fillStyle = `rgba(245,245,245,${(1 - p) * 0.5})`; g.fill(); } });
    M.banderas.forEach((b) => { g.beginPath(); const top = [], bot = []; for (let q = 0; q <= 8; q++) { const f = q / 8, px = b.x + b.len * f, py = b.y + Math.sin(this.t * 5 - f * 4) * b.len * 0.09 * f; top.push([px, py]); bot.push([px, py + b.len * 0.34 * (1 - f * 0.8)]); }
      top.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); for (let i = bot.length - 1; i >= 0; i--) g.lineTo(bot[i][0], bot[i][1]); g.closePath(); g.fillStyle = b.col; g.fill(); g.strokeStyle = 'rgba(40,20,5,.7)'; g.lineWidth = 0.014; g.stroke(); });
    // entidades por profundidad
    const it = [];
    m.obstaculos.filter((o) => o.estado === 'activo').forEach((o) => it.push({ y: nodo(o.x, o.y)[1] + 0.4, f: () => this.dibujarObs(o) }));
    m.pilas.forEach((p) => it.push({ y: nodo(p.x, p.y)[1] + 0.4, f: () => this.dibujarPila(p) }));
    this.trabajadores.forEach((w) => it.push({ y: w.y + 0.25, f: () => this.dibujarObrero(w) }));
    it.sort((a, b) => a.y - b.y).forEach((e) => e.f());
    this.dibujarEtiquetas();
    if (this.guia && this.estado === 'jugando') { const o = this.objetivoGuia(); if (o) { const [nx, ny] = nodo(o.x, o.y), pu = 0.5 + 0.5 * Math.sin(this.t * 4);
      g.beginPath(); g.arc(nx, ny, 0.6 + 0.1 * pu, 0, 7); g.strokeStyle = `rgba(255,235,120,${0.55 + 0.45 * pu})`; g.lineWidth = 0.08; g.stroke(); g.fillStyle = `rgba(255,235,120,${0.12 + 0.12 * pu})`; g.fill();
      const ay = ny - 1.25 - 0.12 * pu; g.beginPath(); g.moveTo(nx, ay + 0.35); g.lineTo(nx - 0.22, ay); g.lineTo(nx + 0.22, ay); g.closePath(); g.fillStyle = '#ffe27a'; g.fill(); g.strokeStyle = '#3a2410'; g.lineWidth = 0.04; g.stroke(); } }
    this.dibujarAros(g);
    this.particulas.forEach((p) => { g.beginPath(); g.arc(p.x, p.y, 0.05 + 0.04 * p.v, 0, 7); g.fillStyle = p.c + Math.min(1, p.v * 1.4) + ')'; g.fill(); });
    this.dibujarPlagas(g);
    g.textAlign = 'center'; g.lineJoin = 'round';
    this.flotantes.forEach((f) => { const a = Math.min(1, f.v); g.globalAlpha = a; g.font = 'bold 0.4px "Trebuchet MS", sans-serif'; g.lineWidth = 0.1; g.strokeStyle = '#3a2410'; g.fillStyle = f.ico ? '#fff3b0' : '#b8ff9a';
      const tw = g.measureText(f.txt).width, ancho = tw + (f.ico ? 0.4 : 0), x0 = f.x - ancho / 2, cx = x0 + (f.ico ? 0.2 + tw / 2 : ancho / 2);
      g.strokeText(f.txt, cx, f.y); g.fillText(f.txt, cx, f.y); if (f.ico && this.iconos[f.ico].complete) g.drawImage(this.iconos[f.ico], x0 + ancho - 0.38, f.y - 0.34, 0.4, 0.4); g.globalAlpha = 1; });
    // ambiente, luz y viñeta (espacio de pantalla)
    g.setTransform(d, 0, 0, d, 0, 0);
    const nieve = this.def.tema === 'nieve', otono = this.def.tema === 'otono', cre = this.def.tema === 'crepusculo', cen = this.def.tema === 'ceniza';
    if (!this.baja) this.amb.forEach((a) => { const x = a.x * W, y = a.y * H, r = (nieve ? 1.6 : 2.2) * a.s; g.globalAlpha = nieve ? 0.85 : 0.55 + Math.sin(this.t * 2 + a.ph) * 0.25;
      if (nieve) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } else if (otono) { g.save(); g.translate(x, y); g.rotate(this.t + a.ph); g.fillStyle = ['#e0912a', '#c8531f', '#d8b432'][Math.floor(a.s * 3) % 3]; g.beginPath(); g.ellipse(0, 0, r * 1.7, r, 0, 0, 7); g.fill(); g.restore(); }
      else if (cen) { g.fillStyle = a.s > 1 ? '#ffb347' : '#ff7a2a'; g.beginPath(); g.arc(x, y, r * 0.55, 0, 7); g.fill(); }
      else if (cre) { const rg = g.createRadialGradient(x, y, 0, x, y, r * 4); rg.addColorStop(0, 'rgba(220,255,140,.95)'); rg.addColorStop(1, 'rgba(220,255,140,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r * 4, 0, 7); g.fill(); }
      else if (a.s > 1.05) { const al = Math.abs(Math.sin(this.t * 14 + a.ph)), cl = ['#ffb347', '#ff8fb8', '#8ad0ff', '#fff27a'][Math.floor(a.ph) % 4], by = y + Math.sin(this.t * 3 + a.ph) * 7; g.globalAlpha = 0.95; g.fillStyle = cl; g.strokeStyle = 'rgba(40,20,10,.6)'; g.lineWidth = 0.8;
        [-1, 1].forEach((sd) => { g.beginPath(); g.ellipse(x + sd * 3.2 * al, by - 2, 3.4 * al + 0.4, 3.6, sd * 0.5, 0, 7); g.fill(); g.stroke(); }); g.fillStyle = '#3a2410'; g.fillRect(x - 0.6, by - 3, 1.2, 6); }
      else { g.fillStyle = '#fff6b0'; g.beginPath(); g.arc(x, y, r * 0.7, 0, 7); g.fill(); } g.globalAlpha = 1; });
    if (!this.baja) this.aves.forEach((a) => { const x = a.x * W, y = a.y * H + Math.sin(this.t * 2 + a.fase) * 6, s = Math.max(8, H * 0.012), fl = Math.sin(this.t * 9 + a.fase * 2) * s * 0.7; g.strokeStyle = 'rgba(30,25,45,.8)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - s, y - fl); g.quadraticCurveTo(x - s * 0.4, y - s * 0.5, x, y); g.quadraticCurveTo(x + s * 0.4, y - s * 0.5, x + s, y - fl); g.stroke(); });
    // sombras de nubes que cruzan el mapa y rayos de luz
    if (!this.baja) for (let i = 0; i < 4; i++) { const cx = ((this.t * (9 + i * 3) + i * W * 0.41) % (W * 1.7)) - W * 0.35, cy = H * (0.18 + 0.23 * i) + Math.sin(this.t * 0.1 + i) * 18, rad = Math.max(W, H) * (0.16 + i * 0.03);
      g.save(); g.translate(cx, cy); g.scale(1.6, 0.8); const cg = g.createRadialGradient(0, 0, 0, 0, 0, rad); cg.addColorStop(0, 'rgba(8,24,48,.2)'); cg.addColorStop(1, 'rgba(8,24,48,0)'); g.fillStyle = cg; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill(); g.restore(); }
    g.globalCompositeOperation = 'source-over';
    if (this.baja) { // calidad baja: sin modos de mezcla a pantalla completa; un velo (tono cálido + viñeta) dibujado una sola vez
      const kv = W + 'x' + H + d + this.def.tema;
      if (this._veloK !== kv) { this._veloK = kv; const [cv, x] = crearCanvas(W * d * 0.5, H * d * 0.5); x.scale(d * 0.5, d * 0.5); x.fillStyle = 'rgba(255,238,200,.07)'; x.fillRect(0, 0, W, H);
        const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78); vg.addColorStop(0, 'rgba(10,15,20,0)'); vg.addColorStop(1, 'rgba(10,15,25,.5)'); x.fillStyle = vg; x.fillRect(0, 0, W, H); this._velo = cv; }
      g.drawImage(this._velo, 0, 0, W, H); return;
    }
    // gradación de color: menos saturación y un tono cálido, como una pintura envejecida
    g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsla(0,0%,50%,.03)'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,246,230,.1)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    { const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(10,20,10,0)'); vg.addColorStop(1, 'rgba(10,20,10,.32)'); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
    g.globalCompositeOperation = 'soft-light'; const lz = g.createLinearGradient(0, 0, W, H); lz.addColorStop(0, nieve ? 'rgba(200,225,255,.45)' : cre ? 'rgba(190,140,255,.5)' : cen ? 'rgba(255,150,80,.5)' : 'rgba(255,225,150,.5)'); lz.addColorStop(1, cre ? 'rgba(30,20,110,.55)' : cen ? 'rgba(90,30,20,.5)' : 'rgba(60,70,130,.4)'); g.fillStyle = lz; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,15,30,.42)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  }
  dibujarObs(o) {
    const k = o.tipo, sac = o.sacudir > 0 ? Math.sin(o.sacudir * 40) * 0.04 : 0, [nx, ny] = nodo(o.x, o.y), x = nx + sac, y = ny + 0.05;
    const fn = { arbol: A.obsArbol, roca: A.obsRoca, camino_roto: A.obsCaminoRoto, puente_roto: () => {}, edificio_roto: A.obsRuina, mejora_casa: A.obsMejora, maleza: A.obsMaleza, barricada: A.obsBarricada, hielo: A.obsHielo }[k];
    this.poner('obs-' + k, x, y, 1.9, 1.9, 0.95, 1.1, fn);
  }
  dibujarPila(p) {
    const [x, y0] = nodo(p.x, p.y), y = y0 + 0.05, fn = { madera: (c) => A.pilaTroncos(c, p.n), piedra: (c) => A.pilaPiedras(c, p.n), comida: (c) => A.pilaComida(c, p.n), flor: (c) => A.pilaFlor(c, p.n), oro: (c) => A.pilaOro(c, p.n) }[p.tipo];
    this.poner(`pila-${p.tipo}-${Math.min(p.n, 6)}`, x, y, 1.4, 1.4, 0.7, 0.85, fn);
    const g = this.ctx;
    if (p.tipo === 'oro') { const a = (Math.sin(this.t * 4 + p.x) + 1) / 2; g.save(); g.translate(x + 0.15, y - 0.3); g.rotate(this.t); g.globalAlpha = a; g.fillStyle = '#fff'; g.fillRect(-0.012, -0.11, 0.024, 0.22); g.fillRect(-0.11, -0.012, 0.22, 0.024); g.restore(); }
    if (p.n > 1) { g.font = 'bold 0.28px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.lineWidth = 0.08; g.strokeStyle = '#3a2410'; g.fillStyle = '#fff'; g.strokeText('x' + p.n, x + 0.36, y + 0.05); g.fillText('x' + p.n, x + 0.36, y + 0.05); }
  }
  dibujarObrero(w) {
    const g = this.ctx; A.obrero(g, w.x, w.y + 0.12, w.dir, w.fase, w.estado === 'trabaja', this.t + w.id, w.color);
    if (w.estado === 'trabaja') { const x = w.x, y = w.y - 0.95; g.beginPath(); g.arc(x, y, 0.17, 0, 7); g.fillStyle = 'rgba(30,20,10,.7)'; g.fill(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, 0.17, -1.57, -1.57 + w.prog * 6.283); g.closePath(); g.fillStyle = '#ffd23f'; g.fill(); g.strokeStyle = '#fff3b0'; g.lineWidth = 0.025; g.beginPath(); g.arc(x, y, 0.17, 0, 7); g.stroke(); }
  }
  dibujarEtiquetas() {
    const g = this.ctx;
    this.mapa.obstaculos.filter((o) => o.estado === 'activo' && !o.tarea).forEach((o) => {
      const c = this.coste(o), ks = Object.keys(c), ancho = ks.length * 0.64 + 0.14, [nx, ny] = nodo(o.x, o.y), x = nx - ancho / 2, y = ny - 0.95, bob = Math.sin(this.t * 3 + o.x) * 0.02;
      g.beginPath(); A.rr(g, x, y + bob, ancho, 0.4, 0.2); g.fillStyle = 'rgba(42,26,10,.88)'; g.fill(); g.strokeStyle = '#e0b040'; g.lineWidth = 0.028; g.stroke();
      ks.forEach((kk, i) => { const ok = this.rec[kk] >= c[kk], px = x + 0.09 + i * 0.64;
        if (this.iconos[kk].complete) g.drawImage(this.iconos[kk], px, y + 0.03 + bob, 0.34, 0.34);
        g.font = 'bold 0.28px "Trebuchet MS", sans-serif'; g.textAlign = 'left'; g.fillStyle = ok ? '#fff6d0' : '#ff7a6a'; g.fillText(String(c[kk]), px + 0.36, y + 0.29 + bob); });
    });
  }
}
