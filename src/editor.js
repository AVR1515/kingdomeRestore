// Editor de niveles: pinta caminos, río, obstáculos, recursos y edificios; comprueba que se pueda ganar y juega.
import { resolver, PROD, DEF_OBSTACULOS } from './niveles.js';
import { iconoRecurso } from './arte.js';
const $ = (id) => document.getElementById(id);
const COLS = 30, ROWS = 18, K = 'kingdomrestore.misniveles';
const HERR = [['camino', 'Camino'], ['rio', 'Río'], ['borrar', 'Borrar'], ['arbol', 'Tronco'], ['roca', 'Roca'], ['camino_roto', 'Camino roto'], ['puente_roto', 'Puente roto'], ['maleza', 'Maleza'], ['barricada', 'Barricada'], ['hielo', 'Hielo'],
  ['p:comida', 'Comida'], ['p:madera', 'Madera'], ['p:piedra', 'Piedra'], ['p:oro', 'Oro'], ['e:granja', 'Granja'], ['e:aserradero', 'Aserradero'], ['e:cantera', 'Cantera'], ['e:mina', 'Mina'], ['e:casa', 'Casa']];
const nuevo = () => ({ nombre: 'Mi nivel', tema: 'primavera', rio: Array(ROWS).fill(14), camino: [], obs: [], pilas: [], edif: [] });
const leerTodos = () => { try { return JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { return {}; } };

export function abrirEditor(jugarDef) {
  let E = nuevo(), herr = 'camino', pintando = false; const raiz = $('editor'); raiz.hidden = false;
  raiz.innerHTML = `<div id="ed-barra"><input id="ed-nombre" maxlength="24"><select id="ed-tema"><option value="primavera">Primavera</option><option value="otono">Otoño</option><option value="nieve">Nieve</option><option value="crepusculo">Crepúsculo</option><option value="ceniza">Ceniza</option></select>
    <button class="btn btn-mini-c btn-principal" id="ed-probar">Probar</button><button class="btn btn-mini-c" id="ed-guardar">Guardar</button><select id="ed-cargar"></select><button class="btn btn-mini-c" id="ed-codigo">Código</button><button class="btn btn-mini-c" id="ed-salir">Salir</button></div>
    <div id="ed-herr">${HERR.map(([id, t]) => `<button class="herr" data-h="${id}">${t}</button>`).join('')}</div><canvas id="ed-lienzo"></canvas><div id="ed-msg">Pinta un camino desde la casilla de inicio (abajo a la izquierda) hasta el castillo (arriba a la derecha).</div>`;
  const cv = $('ed-lienzo'), g = cv.getContext('2d'), imgs = {}; ['comida', 'madera', 'piedra', 'oro'].forEach((t) => { const i = new Image(); i.src = iconoRecurso(t); i.onload = dibujar; imgs[t] = i; });
  const msg = (t, ok) => { const m = $('ed-msg'); m.textContent = t; m.className = ok === undefined ? '' : ok ? 'ok' : 'mal'; };
  function medir() { const w = innerWidth, h = innerHeight - 150; const s = Math.floor(Math.min(w / COLS, h / ROWS)); cv.width = s * COLS; cv.height = s * ROWS; cv.style.width = cv.width + 'px'; cv.style.height = cv.height + 'px'; return s; }
  let S = medir(); addEventListener('resize', () => { if (!raiz.hidden) { S = medir(); dibujar(); } });
  const hay = (l, x, y) => l.findIndex((o) => o.x === x && o.y === y);
  function dibujar() {
    g.clearRect(0, 0, cv.width, cv.height); const col = { primavera: '#5aa13a', otono: '#8a9a3a', nieve: '#e4eef6', crepusculo: '#4a8a78', ceniza: '#7a6a58' }[E.tema];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const agua = x === E.rio[y] || x === E.rio[y] + 1; g.fillStyle = agua ? '#3f90d8' : col; g.fillRect(x * S, y * S, S, S); g.strokeStyle = 'rgba(0,0,0,.12)'; g.strokeRect(x * S, y * S, S, S); }
    E.camino.forEach(([x, y]) => { g.fillStyle = '#c9b78c'; g.fillRect(x * S + 2, y * S + 2, S - 4, S - 4); });
    g.fillStyle = '#7a5a34'; g.fillRect(2 * S, 16 * S, S, S); g.fillStyle = '#fff'; g.font = `bold ${S * 0.5}px sans-serif`; g.textAlign = 'center'; g.fillText('▶', 2.5 * S, 16.7 * S);
    g.fillStyle = '#b9a47a'; g.fillRect(26 * S, 1 * S, 3 * S, 3 * S); g.fillStyle = '#c04630'; g.fillText('Castillo', 27.5 * S, 2.7 * S);
    E.edif.forEach((e) => { g.fillStyle = { granja: '#8a6038', aserradero: '#a8743a', cantera: '#8a8a82', mina: '#6a6a72', casa: '#e8d8a8' }[e.tipo]; g.fillRect(e.x * S, e.y * S, 2 * S, 2 * S); g.fillStyle = '#fff'; g.font = `bold ${S * 0.38}px sans-serif`; g.fillText(e.tipo, (e.x + 1) * S, (e.y + 1.1) * S); });
    E.obs.forEach((o) => { g.fillStyle = { arbol: '#6a3a14', roca: '#777', camino_roto: '#3a2410', puente_roto: '#c28a3a', maleza: '#2f6a2a', barricada: '#a06a30', hielo: '#8ad0ff' }[o.tipo]; g.beginPath(); g.arc((o.x + 0.5) * S, (o.y + 0.5) * S, S * 0.36, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.stroke(); });
    E.pilas.forEach((p) => { if (imgs[p.tipo].complete) g.drawImage(imgs[p.tipo], p.x * S + S * 0.1, p.y * S + S * 0.1, S * 0.8, S * 0.8); });
  }
  function celda(e) { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / S), Math.floor((e.clientY - r.top) / S)]; }
  function aplicar(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
    const quitar = () => { E.camino = E.camino.filter(([a, b]) => !(a === x && b === y)); E.obs = E.obs.filter((o) => !(o.x === x && o.y === y)); E.pilas = E.pilas.filter((o) => !(o.x === x && o.y === y)); E.edif = E.edif.filter((e) => !(x >= e.x && x < e.x + 2 && y >= e.y && y < e.y + 2)); };
    if (herr === 'borrar') quitar();
    else if (herr === 'camino') { if (!E.camino.some(([a, b]) => a === x && b === y)) E.camino.push([x, y]); }
    else if (herr === 'rio') E.rio[y] = Math.max(1, Math.min(COLS - 3, x));
    else if (herr.startsWith('p:')) { if (!E.camino.some(([a, b]) => a === x && b === y)) return msg('Las pilas van sobre el camino.', false); E.pilas = E.pilas.filter((o) => !(o.x === x && o.y === y)); E.pilas.push({ tipo: herr.slice(2), x, y, n: herr === 'p:oro' ? 1 : 2 }); }
    else if (herr.startsWith('e:')) { if (x > COLS - 2 || y > ROWS - 2) return; E.edif = E.edif.filter((e) => !(Math.abs(e.x - x) < 2 && Math.abs(e.y - y) < 2)); E.edif.push({ tipo: herr.slice(2), x, y }); }
    else { if (!E.camino.some(([a, b]) => a === x && b === y)) return msg('Los obstáculos van sobre el camino.', false); E.obs = E.obs.filter((o) => !(o.x === x && o.y === y)); E.obs.push({ tipo: herr, x, y }); }
    dibujar();
  }
  cv.onpointerdown = (e) => { pintando = true; cv.setPointerCapture(e.pointerId); aplicar(...celda(e)); }; cv.onpointermove = (e) => { if (pintando && ['camino', 'borrar'].includes(herr)) aplicar(...celda(e)); }; cv.onpointerup = () => { pintando = false; };
  raiz.querySelectorAll('.herr').forEach((b) => { b.onclick = () => { herr = b.dataset.h; raiz.querySelectorAll('.herr').forEach((x) => x.classList.toggle('sel', x === b)); }; }); raiz.querySelector('.herr').classList.add('sel');
  $('ed-nombre').value = E.nombre; $('ed-nombre').oninput = () => { E.nombre = $('ed-nombre').value; }; $('ed-tema').onchange = () => { E.tema = $('ed-tema').value; dibujar(); };

  function construirDef() {
    const hechos = new Set(E.camino.map((p) => p.join(','))); const cam = E.camino.map(([x, y]) => [[x, y], [x, y]]);
    const vecino = (e) => { for (let y = e.y - 1; y <= e.y + 2; y++) for (let x = e.x - 1; x <= e.x + 2; x++) { const dentro = x >= e.x && x < e.x + 2 && y >= e.y && y < e.y + 2; if (!dentro && hechos.has(x + ',' + y) && (x === e.x - 1 || x === e.x + 2 || y === e.y - 1 || y === e.y + 2)) return [x, y]; } return null; };
    const prods = []; const deco = []; for (const e of E.edif) { if (e.tipo === 'casa') { deco.push({ tipo: 'casa', x: e.x, y: e.y, w: 2, h: 2, teja: 'roja' }); continue; } const sale = vecino(e); if (!sale) return { error: `El edificio «${e.tipo}» debe estar junto a un camino.` }; prods.push({ tipo: e.tipo, x: e.x, y: e.y, w: 2, h: 2, sale, ...PROD[e.tipo] }); }
    const nc = E.obs.filter((o) => o.tipo === 'camino_roto').length, np = E.obs.filter((o) => o.tipo === 'puente_roto').length, oroTotal = E.pilas.filter((p) => p.tipo === 'oro').reduce((a, p) => a + p.n, 0) + (prods.some((p) => p.tipo === 'mina') ? 6 : 0);
    const oroMeta = Math.max(1, Math.min(oroTotal, 8)); const obj = []; if (nc) obj.push({ tipo: 'camino', texto: 'Reparar tramos de camino' }); if (np) obj.push({ tipo: 'puente', texto: 'Reparar puentes' }); obj.push({ tipo: 'oro', n: oroMeta, texto: 'Reunir oro' });
    if (!hechos.has('2,16')) return { error: 'El camino debe pasar por la casilla de inicio (2,16).' };
    const def = { id: 'Dmio', nombre: E.nombre || 'Mi nivel', cols: COLS, rows: ROWS, tiempo: 0, trabajadores: 2, inicio: [2, 16], recursos: { comida: 6, madera: 0, piedra: 0, oro: 0 }, rio: E.rio.slice(), caminos: cam, obstaculos: E.obs.map((o) => [o.tipo, o.x, o.y]), pilas: E.pilas.map((p) => [p.tipo, p.x, p.y, p.n]), productores: prods, decorados: deco, castillo: { x: 26, y: 1, w: 3, h: 3 }, objetivos: obj, estrellas: { plata: 0.2, oro: 0.4 }, tema: E.tema };
    def.tiempo = 90 + 8 * def.obstaculos.length + 4 * oroMeta; return { def };
  }
  $('ed-probar').onclick = () => { const r = construirDef(); if (r.error) return msg(r.error, false); const ok = resolver(r.def); if (!ok) return msg('Este nivel no se puede ganar: revisa que haya comida, recursos y oro suficientes y que el camino llegue al castillo.', false); msg('¡Nivel válido! Cargando…', true); raiz.hidden = true; jugarDef(r.def); };
  const refrescar = () => { const t = leerTodos(); $('ed-cargar').innerHTML = '<option value="">Cargar…</option>' + Object.keys(t).map((n) => `<option>${n}</option>`).join(''); }; refrescar();
  $('ed-guardar').onclick = () => { const t = leerTodos(); t[E.nombre || 'Mi nivel'] = E; try { localStorage.setItem(K, JSON.stringify(t)); msg('Nivel guardado.', true); } catch (e) { msg('No se pudo guardar.', false); } refrescar(); };
  $('ed-cargar').onchange = () => { const v = $('ed-cargar').value; if (!v) return; E = { ...nuevo(), ...leerTodos()[v] }; $('ed-nombre').value = E.nombre; $('ed-tema').value = E.tema; dibujar(); msg('Nivel cargado.', true); };
  $('ed-codigo').onclick = () => { const txt = prompt('Copia este código para compartir tu nivel, o pega aquí el de un amigo y pulsa Aceptar:', btoa(unescape(encodeURIComponent(JSON.stringify(E))))); if (!txt) return; try { E = { ...nuevo(), ...JSON.parse(decodeURIComponent(escape(atob(txt)))) }; $('ed-nombre').value = E.nombre; $('ed-tema').value = E.tema; dibujar(); msg('Código importado.', true); } catch (e) { msg('Código no válido.', false); } };
  $('ed-salir').onclick = () => { raiz.hidden = true; raiz.innerHTML = ''; };
  $('ed-tema').value = E.tema; dibujar();
}
export const misNiveles = () => leerTodos();
