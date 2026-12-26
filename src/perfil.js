// Perfil del jugador: monedas, mejoras, estadísticas, logros, récords y respaldo (todo local).
const K = 'kingdomrestore.perfil', KP = 'kingdomrestore.progreso';
const base = () => ({ monedas: 0, mejoras: { botas: 0, mochila: 0, reloj: 0, recarga: 0, equipo: 0 }, stats: { caminos: 0, puentes: 0, oro: 0, niveles: 0, bonus: 0, obstaculos: 0, partidas: 0, perdidas: 0, diarios: 0, velocista: 0 }, logros: {}, diario: {}, historia: {} });
let datos = null;
const leer = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
function cargar() { if (!datos) { const b = base(), g = leer(K) || {}; datos = { ...b, ...g, mejoras: { ...b.mejoras, ...(g.mejoras || {}) }, stats: { ...b.stats, ...(g.stats || {}) }, logros: g.logros || {}, diario: g.diario || {}, historia: g.historia || {} }; } return datos; }
const guardar = () => escribir(K, datos);

export const MEJORAS = [
  { id: 'botas', nombre: 'Botas veloces', desc: 'Los trabajadores caminan y trabajan un 8% más rápido.', max: 5, coste: (n) => 60 * (n + 1) },
  { id: 'reloj', nombre: 'Reloj de arena', desc: 'Cada nivel dura un 8% más de tiempo.', max: 5, coste: (n) => 70 * (n + 1) },
  { id: 'mochila', nombre: 'Mochila de provisiones', desc: 'Empiezas cada nivel con 1 comida extra.', max: 3, coste: (n) => 80 * (n + 1) },
  { id: 'recarga', nombre: 'Poción de energía', desc: 'Los bonus se recargan un 10% más rápido.', max: 4, coste: (n) => 90 * (n + 1) },
  { id: 'equipo', nombre: 'Obrero extra', desc: 'Un trabajador más en todos los niveles.', max: 1, coste: () => 400 },
];
const estrellasTotal = () => Object.values(leer(KP) || {}).reduce((a, p) => a + (p.estrellas || 0), 0);
const regionHecha = (pref) => { const p = leer(KP) || {}; for (let i = 1; i <= 10; i++) if (!(p[pref + '.' + i] && p[pref + '.' + i].estrellas)) return false; return true; };
export const LOGROS = [
  { id: 'primer', nombre: 'Primer paso', desc: 'Completa tu primer nivel.', ok: (d) => d.stats.niveles >= 1 },
  { id: 'caminos', nombre: 'Constructor de caminos', desc: 'Repara 25 tramos de camino.', ok: (d) => d.stats.caminos >= 25 },
  { id: 'puentes', nombre: 'Ingeniero de puentes', desc: 'Repara 12 puentes.', ok: (d) => d.stats.puentes >= 12 },
  { id: 'oro', nombre: 'Cofre rebosante', desc: 'Reúne 100 monedas de oro.', ok: (d) => d.stats.oro >= 100 },
  { id: 'lenador', nombre: 'Despejador', desc: 'Retira 100 obstáculos.', ok: (d) => d.stats.obstaculos >= 100 },
  { id: 'tres', nombre: 'Perfeccionista', desc: 'Consigue 3 estrellas en un nivel.', ok: () => Object.values(leer(KP) || {}).some((p) => p.estrellas === 3) },
  { id: 'estrellas', nombre: 'Cielo estrellado', desc: 'Reúne 30 estrellas.', ok: () => estrellasTotal() >= 30 },
  { id: 'velocista', nombre: 'Velocista', desc: 'Gana un nivel con más del 60% del tiempo.', ok: (d) => d.stats.velocista >= 1 },
  { id: 'bonus', nombre: 'Ritmo de campeón', desc: 'Usa 15 bonus.', ok: (d) => d.stats.bonus >= 15 },
  { id: 'mercader', nombre: 'Buen cliente', desc: 'Compra 3 mejoras.', ok: (d) => Object.values(d.mejoras).reduce((a, b) => a + b, 0) >= 3 },
  { id: 'diario', nombre: 'Constante', desc: 'Completa un desafío diario.', ok: (d) => d.stats.diarios >= 1 },
  { id: 'r1', nombre: 'Praderas restauradas', desc: 'Completa los 10 niveles de la Región 1.', ok: () => regionHecha(1) },
  { id: 'r2', nombre: 'Bosque restaurado', desc: 'Completa los 10 niveles de la Región 2.', ok: () => regionHecha(2) },
  { id: 'r4', nombre: 'Guardián del valle', desc: 'Completa los 10 niveles de la Región 4.', ok: () => regionHecha(4) },
  { id: 'r5', nombre: 'Salvador del reino', desc: 'Completa los 10 niveles de la Región 5.', ok: () => regionHecha(5) },
  { id: 'r3', nombre: 'Rey de las cumbres', desc: 'Completa los 10 niveles de la Región 3.', ok: () => regionHecha(3) },
];
function evaluar() { const d = cargar(), nuevos = []; LOGROS.forEach((l) => { if (!d.logros[l.id] && l.ok(d)) { d.logros[l.id] = Date.now(); nuevos.push(l); d.monedas += 25; } }); return nuevos; }

export const Perfil = {
  get datos() { return cargar(); },
  mejoras() { return { ...cargar().mejoras }; },
  registrar(tipo, n = 1) { const d = cargar(); if (tipo in d.stats) { d.stats[tipo] += n; } },
  fin(def, { ganado, estrellas = 0, puntos = 0, fr = 0, modo = 'normal' }) {
    const d = cargar(); d.stats.partidas++; let monedas = 0;
    if (ganado) {
      d.stats.niveles++; if (fr > 0.6) d.stats.velocista++; if (String(def.id).startsWith('D')) { d.stats.diarios++; d.diario[def.id] = Math.max(d.diario[def.id] || 0, puntos); }
      monedas = Math.round((puntos / 12 + estrellas * 10) * (modo === 'relajado' ? 0.5 : modo === 'contrarreloj' ? 1.5 : 1)); d.monedas += monedas;
    } else d.stats.perdidas++;
    const nuevos = evaluar(); guardar(); return { monedas, nuevos };
  },
  comprar(id) { const d = cargar(), m = MEJORAS.find((x) => x.id === id), n = d.mejoras[id]; if (!m || n >= m.max) return false; const c = m.coste(n); if (d.monedas < c) return false; d.monedas -= c; d.mejoras[id]++; const nuevos = evaluar(); guardar(); return nuevos; },
  visto(k) { return !!cargar().historia[k]; },
  marcarVisto(k) { cargar().historia[k] = 1; guardar(); },
  evaluar() { const n = evaluar(); guardar(); return n; },
  exportar() { return JSON.stringify({ juego: 'kingdomrestore', version: 1, perfil: cargar(), progreso: leer(KP) || {} }); },
  importar(txt) { try { const o = JSON.parse(txt); if (o.juego !== 'kingdomrestore') return false; datos = null; escribir(K, o.perfil || {}); escribir(KP, o.progreso || {}); cargar(); return true; } catch (e) { return false; } },
  borrar() { try { localStorage.removeItem(K); localStorage.removeItem(KP); } catch (e) { /* nada */ } datos = null; },
  progreso() { return leer(KP) || {}; },
};
