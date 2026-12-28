// Menús: modos, tienda, logros, ajustes, ayuda y minijuego "Lluvia de oro".
import { Perfil, MEJORAS, LOGROS } from './perfil.js';
import { Sonido } from './audio.js';
import { Ajustes } from './ajustes.js';
const $ = (id) => document.getElementById(id);

export function modal(titulo, html, botones = [['m-cerrar', 'Cerrar', '']]) {
  const m = $('modal'); m.hidden = false; $('m-titulo').textContent = titulo; $('m-cuerpo').innerHTML = html;
  $('m-botones').innerHTML = botones.map(([id, t, c]) => `<button class="btn ${c || ''}" id="${id}">${t}</button>`).join('');
  const cerrar = $('m-cerrar'); if (cerrar) cerrar.onclick = () => { m.hidden = true; };
  return m;
}
export const cerrar = () => { $('modal').hidden = true; };
const mon = () => `<span class="monedero">${Perfil.datos.monedas} monedas</span>`;

export function tienda() {
  const d = Perfil.datos;
  const filas = MEJORAS.map((m) => { const n = d.mejoras[m.id], lleno = n >= m.max, c = lleno ? 0 : m.coste(n);
    return `<div class="fila"><div class="info"><b>${m.nombre}</b><small>${m.desc}</small><div class="niv">${Array.from({ length: m.max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div><button class="btn btn-mini-c ${lleno ? '' : d.monedas >= c ? 'btn-principal' : 'inactivo'}" data-m="${m.id}" ${lleno ? 'disabled' : ''}>${lleno ? 'Máximo' : c + ' ◉'}</button></div>`; }).join('');
  modal('Taller del reino', `<p class="sub">Tienes ${mon()}. Gánalas completando niveles.</p><div class="lista-m">${filas}</div>`);
  $('m-cuerpo').querySelectorAll('button[data-m]').forEach((b) => { b.onclick = () => { const r = Perfil.comprar(b.dataset.m); if (r) { Sonido.reparar(); tienda(); } else Sonido.error(); }; });
}
export function logros() {
  const d = Perfil.datos, n = Object.keys(d.logros).length;
  modal('Logros', `<p class="sub">${n} de ${LOGROS.length} conseguidos</p><div class="lista-m">${LOGROS.map((l) => `<div class="fila ${d.logros[l.id] ? 'hecho' : ''}"><div class="info"><b>${d.logros[l.id] ? '★ ' : ''}${l.nombre}</b><small>${l.desc}</small></div></div>`).join('')}</div>`);
}
export function estadisticas() {
  const s = Perfil.datos.stats, p = Perfil.progreso(), est = Object.values(p).reduce((a, x) => a + (x.estrellas || 0), 0);
  const f = (k, v) => `<div class="fila"><div class="info"><b>${k}</b></div><span class="monedero">${v}</span></div>`;
  return f('Estrellas', est + ' / 150') + f('Niveles completados', s.niveles) + f('Caminos reparados', s.caminos) + f('Puentes reparados', s.puentes) + f('Oro reunido', s.oro) + f('Partidas', s.partidas);
}
export function ajustes(alCambiar) {
  const sonido = !Sonido.mudo;
  modal('Ajustes', `<div class="lista-m"><div class="fila"><div class="info"><b>Sonido y música</b></div><button class="btn btn-mini-c" id="a-sonido">${sonido ? 'Activado' : 'Silenciado'}</button></div>
    <div class="fila"><div class="info"><b>Texto grande</b><small>Aumenta el tamaño de la interfaz del juego.</small></div><button class="btn btn-mini-c" id="a-texto">${Ajustes.datos.textoGrande ? 'Activado' : 'Desactivado'}</button></div>
    <div class="fila"><div class="info"><b>Alto contraste</b><small>Paneles más oscuros, bordes claros y marcadores más gruesos para ver mejor.</small></div><button class="btn btn-mini-c" id="a-con">${Ajustes.datos.altoContraste ? 'Activado' : 'Desactivado'}</button></div>
    <div class="fila"><div class="info"><b>Vibración</b><small>Vibra suavemente al completar tareas y al eliminar plagas (si tu dispositivo lo permite).</small></div><button class="btn btn-mini-c" id="a-vib">${Ajustes.datos.vibracion ? 'Activada' : 'Desactivada'}</button></div>
    <div class="fila"><div class="info"><b>Reducir movimiento</b><small>Menos animaciones y efectos ambientales (mejor rendimiento).</small></div><button class="btn btn-mini-c" id="a-mov">${Ajustes.datos.sinMovimiento ? 'Activado' : 'Desactivado'}</button></div>
    <div class="fila"><div class="info"><b>Calidad gráfica</b><small>Automática ajusta según el rendimiento de tu dispositivo.</small></div><button class="btn btn-mini-c" id="a-cal">${{ auto: 'Automática', alta: 'Alta', baja: 'Baja' }[Ajustes.datos.calidad]}</button></div>
    <div class="fila"><div class="info"><b>Respaldo de partida</b><small>Guarda tu progreso en un archivo o cárgalo en otro dispositivo.</small></div><div class="dos"><button class="btn btn-mini-c" id="a-exp">Exportar</button><button class="btn btn-mini-c" id="a-imp">Importar</button></div></div>
    <div class="fila"><div class="info"><b>Borrar progreso</b><small>Elimina estrellas, monedas y logros.</small></div><button class="btn btn-mini-c" id="a-bor">Borrar</button></div>${estadisticas()}</div><input type="file" id="a-file" accept=".json,application/json" hidden>`);
  $('a-sonido').onclick = () => { Sonido.iniciar(); Sonido.alternar(); ajustes(alCambiar); };
  $('a-texto').onclick = () => { Ajustes.poner('textoGrande', !Ajustes.datos.textoGrande); ajustes(alCambiar); };
  $('a-con').onclick = () => { Ajustes.poner('altoContraste', !Ajustes.datos.altoContraste); ajustes(alCambiar); };
  $('a-vib').onclick = () => { Ajustes.poner('vibracion', !Ajustes.datos.vibracion); ajustes(alCambiar); };
  $('a-mov').onclick = () => { Ajustes.poner('sinMovimiento', !Ajustes.datos.sinMovimiento); ajustes(alCambiar); };
  $('a-cal').onclick = () => { const o = ['auto', 'alta', 'baja']; Ajustes.poner('calidad', o[(o.indexOf(Ajustes.datos.calidad) + 1) % 3]); ajustes(alCambiar); };
  $('a-exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Perfil.exportar()], { type: 'application/json' })); a.download = 'kingdom-restore-partida.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  $('a-imp').onclick = () => $('a-file').click();
  $('a-file').onchange = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { modal('Importar', Perfil.importar(t) ? '<p>¡Partida cargada correctamente!</p>' : '<p>El archivo no es válido.</p>'); alCambiar && alCambiar(); }); };
  let confirmar = false; $('a-bor').onclick = () => { if (!confirmar) { confirmar = true; $('a-bor').textContent = '¿Seguro?'; return; } Perfil.borrar(); alCambiar && alCambiar(); ajustes(alCambiar); };
}
export function ayuda() {
  modal('Cómo se juega', `<ol class="pasos"><li><b>Toca un obstáculo</b> (árbol, roca, camino roto…) para enviar a un trabajador. Cuesta los recursos que muestra su etiqueta. <b>Al terminar, el trabajador vuelve a su casa</b> antes de aceptar otra tarea: planifica los trayectos. No se pueden encolar órdenes: al tocar, el aro te dice si se puede (<b>verde</b>), si faltan recursos (<b>naranja</b>), si no hay trabajador libre (<b>azul</b>) o si está bloqueado (<b>rojo</b>). El reloj arranca con tu primera orden.</li>
    <li><b>Plagas</b> (murciélagos, avispones, torbellinos de polvo y leones, que aguantan 3 toques): mientras haya alguna en pantalla, los trabajadores no salen de casa. ¡Tócalas para eliminarlas! Los relojes sobre las pilas indican cuándo se reponen.</li>
    <li><b>Toca las pilas</b> de madera, piedra, comida y oro para recogerlas. Las granjas, aserraderos, canteras y minas generan más con el tiempo.</li>
    <li><b>Repara caminos y puentes</b> hasta llegar al castillo y reúne el oro pedido antes de que se acabe el tiempo.</li>
    <li>Usa los <b>bonus</b> (botas, pico, renovar y ayudante) cuando estén cargados. Arrastra el mapa y usa dos dedos para acercar.</li>
    <li>Gasta tus monedas en el <b>Taller</b> para mejorar a tus trabajadores.</li></ol>`);
}
export function modos(accion) {
  const hoy = new Date().toISOString().slice(0, 10), rec = Perfil.datos.diario['D' + hoy];
  modal('Modos de juego', `<div class="lista-m">
    <div class="fila"><div class="info"><b>Relajado</b><small>Sin límite de tiempo. Elige un nivel y juega a tu ritmo.</small></div><button class="btn btn-mini-c btn-principal" data-modo="relajado">Jugar</button></div>
    <div class="fila"><div class="info"><b>Contrarreloj</b><small>25% menos de tiempo. Puntos y monedas ×1,5.</small></div><button class="btn btn-mini-c btn-principal" data-modo="contrarreloj">Jugar</button></div>
    <div class="fila"><div class="info"><b>Desafío del día</b><small>Un nivel nuevo cada día${rec ? ' · Récord: ' + rec : ''}.</small></div><button class="btn btn-mini-c btn-principal" data-modo="diario">Jugar</button></div>
    <div class="fila"><div class="info"><b>Nivel por código</b><small>Escribe cualquier palabra: siempre genera el mismo nivel. ¡Compártelo con amigos!</small><div class="campos"><input id="p-cod" maxlength="20" placeholder="Código" autocomplete="off"><select id="p-tema"><option value="primavera">Primavera</option><option value="otono">Otoño</option><option value="nieve">Nieve</option><option value="crepusculo">Crepúsculo</option><option value="ceniza">Ceniza</option></select><select id="p-dif"><option value="0">Fácil</option><option value="1" selected>Normal</option><option value="2">Difícil</option></select></div></div><button class="btn btn-mini-c btn-principal" data-modo="personal">Jugar</button></div>
    <div class="fila"><div class="info"><b>Editor de niveles</b><small>Crea tus propios niveles, comprueba que se puedan ganar y juégalos.</small></div><button class="btn btn-mini-c btn-principal" data-modo="editor">Crear</button></div>
    <div class="fila"><div class="info"><b>Caza de avispones</b><small>Minijuego: aplasta 50 avispones antes de que se acabe el tiempo (45 s).</small></div><button class="btn btn-mini-c btn-principal" data-modo="avispones">Jugar</button></div>
    <div class="fila"><div class="info"><b>Lluvia de oro</b><small>Minijuego de 30 segundos: atrapa monedas para ganar monedas.</small></div><button class="btn btn-mini-c btn-principal" data-modo="minijuego">Jugar</button></div></div>`);
  $('m-cuerpo').querySelectorAll('button[data-modo]').forEach((b) => { b.onclick = () => { const cod = $('p-cod').value.trim() || 'reino', extra = { codigo: cod, tema: $('p-tema').value, dif: +$('p-dif').value }; cerrar(); accion(b.dataset.modo, extra); }; });
}

// ---- minijuego ----
export function lluviaDeOro(fin) {
  const cv = document.createElement('canvas'); cv.id = 'minijuego'; document.body.appendChild(cv); const g = cv.getContext('2d');
  let W, H, ancho = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; ancho(); addEventListener('resize', ancho);
  const items = [], pop = []; let t = 0, ptos = 0, vidas = 3, sig = 0, activo = true, ultimo = performance.now(); const DUR = 30;
  const tocar = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (Math.hypot(it.x - x, it.y - y) < it.r * 1.4) { items.splice(i, 1); if (it.mala) { vidas--; Sonido.error(); pop.push({ x, y, txt: '¡Ay!', v: 0.8, c: '#ff7a6a' }); } else { ptos += it.v; Sonido.moneda(); pop.push({ x, y, txt: '+' + it.v, v: 0.8, c: '#ffe27a' }); } return; } } };
  cv.addEventListener('pointerdown', tocar);
  const cerrarJ = () => { activo = false; removeEventListener('resize', ancho); cv.remove(); const m = Math.round(ptos * 1.5); Perfil.datos.monedas += m; Perfil.registrar('oro', ptos); Perfil.evaluar(); fin(m); };
  const bucle = (ms) => { if (!activo) return; const dt = Math.min(0.05, (ms - ultimo) / 1000); ultimo = ms; t += dt; sig -= dt;
    if (sig <= 0) { sig = 0.35 + Math.random() * 0.4 - t * 0.006; const mala = Math.random() < 0.2, r = Math.min(W, H) * (mala ? 0.05 : 0.045 + Math.random() * 0.02); items.push({ x: r + Math.random() * (W - 2 * r), y: -r, r, vy: (H * 0.22) + t * H * 0.006 + Math.random() * H * 0.1, mala, v: Math.random() < 0.2 ? 5 : 1, rot: Math.random() * 6 }); }
    items.forEach((it) => { it.y += it.vy * dt; it.rot += dt * 2; }); for (let i = items.length - 1; i >= 0; i--) if (items[i].y > H + 60) items.splice(i, 1);
    pop.forEach((p) => { p.v -= dt; p.y -= dt * 40; }); for (let i = pop.length - 1; i >= 0; i--) if (pop[i].v <= 0) pop.splice(i, 1);
    const cielo = g.createLinearGradient(0, 0, 0, H); cielo.addColorStop(0, '#3b6fd4'); cielo.addColorStop(1, '#8ad0ff'); g.fillStyle = cielo; g.fillRect(0, 0, W, H);
    items.forEach((it) => { g.save(); g.translate(it.x, it.y); g.scale(Math.cos(it.rot) * 0.4 + 0.6, 1); g.beginPath(); g.arc(0, 0, it.r, 0, 7);
      if (it.mala) { g.fillStyle = '#4a4a58'; g.fill(); g.strokeStyle = '#1a1a22'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#ff5a4a'; g.font = `bold ${it.r}px Georgia`; g.textAlign = 'center'; g.fillText('✕', 0, it.r * 0.35); }
      else { const gr = g.createRadialGradient(-it.r * 0.3, -it.r * 0.3, 1, 0, 0, it.r); gr.addColorStop(0, it.v > 1 ? '#fffbe0' : '#fff3a0'); gr.addColorStop(1, it.v > 1 ? '#e08a00' : '#e8b020'); g.fillStyle = gr; g.fill(); g.strokeStyle = '#7a4a00'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#9a6400'; g.font = `bold ${it.r}px Georgia`; g.textAlign = 'center'; g.fillText(it.v > 1 ? '5' : '$', 0, it.r * 0.35); } g.restore(); });
    g.textAlign = 'center'; g.font = 'bold 22px Georgia'; pop.forEach((p) => { g.globalAlpha = Math.min(1, p.v * 2); g.fillStyle = p.c; g.strokeStyle = '#3a2410'; g.lineWidth = 4; g.strokeText(p.txt, p.x, p.y); g.fillText(p.txt, p.x, p.y); }); g.globalAlpha = 1;
    g.textAlign = 'left'; g.font = 'bold 28px Georgia'; g.fillStyle = '#fff'; g.strokeStyle = '#3a2410'; g.lineWidth = 5; const txt = `Oro: ${ptos}   Tiempo: ${Math.max(0, Math.ceil(DUR - t))}   Vidas: ${'♥'.repeat(Math.max(0, vidas))}`; g.strokeText(txt, 20, 44); g.fillText(txt, 20, 44);
    if (t >= DUR || vidas <= 0) { cerrarJ(); return; } requestAnimationFrame(bucle); };
  requestAnimationFrame(bucle);
}

// ---- minijuego: aplastar 50 avispones ----
export function cazaAvispones(fin) {
  const cv = document.createElement('canvas'); cv.id = 'minijuego'; document.body.appendChild(cv); const g = cv.getContext('2d');
  let W, H; const ancho = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; ancho(); addEventListener('resize', ancho);
  const META = 50, DUR = 45, bichos = [], pop = []; let t = 0, muertos = 0, sig = 0, activo = true, ultimo = performance.now();
  const nuevo = () => { const lado = Math.random() < 0.5 ? -1 : 1, r = Math.min(W, H) * 0.05; bichos.push({ x: lado < 0 ? -r : W + r, y: H * (0.15 + Math.random() * 0.7), vx: -lado * (W * (0.12 + Math.random() * 0.12)), r, ph: Math.random() * 6, a: 0.6 + Math.random() * 0.8 }); };
  cv.addEventListener('pointerdown', (e) => { const rc = cv.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
    for (let i = bichos.length - 1; i >= 0; i--) { const b = bichos[i]; if (Math.hypot(b.x - x, b.y - y) < b.r * 1.7) { bichos.splice(i, 1); muertos++; Sonido.golpe(); pop.push({ x: b.x, y: b.y, txt: '¡Zas!', v: 0.7 }); return; } } });
  const cerrar = () => { activo = false; removeEventListener('resize', ancho); cv.remove(); const m = muertos >= META ? 60 + Math.round((DUR - t) * 2) : Math.round(muertos * 0.6); Perfil.datos.monedas += m; Perfil.registrar('oro', 0); Perfil.evaluar(); fin(m, muertos >= META); };
  const bucle = (ms) => { if (!activo) return; const dt = Math.min(0.05, (ms - ultimo) / 1000); ultimo = ms; t += dt; sig -= dt;
    if (sig <= 0) { sig = 0.3 + Math.random() * 0.35; nuevo(); if (Math.random() < 0.4) nuevo(); }
    bichos.forEach((b) => { b.x += b.vx * dt; b.y += Math.sin(t * 6 + b.ph) * H * 0.35 * dt * b.a; b.ph += dt * 0.5; }); for (let i = bichos.length - 1; i >= 0; i--) if (bichos[i].x < -80 || bichos[i].x > W + 80) bichos.splice(i, 1);
    pop.forEach((p) => { p.v -= dt; p.y -= dt * 40; }); for (let i = pop.length - 1; i >= 0; i--) if (pop[i].v <= 0) pop.splice(i, 1);
    const fo = g.createLinearGradient(0, 0, 0, H); fo.addColorStop(0, '#9be06a'); fo.addColorStop(1, '#3f8a2a'); g.fillStyle = fo; g.fillRect(0, 0, W, H);
    bichos.forEach((b) => { g.save(); g.translate(b.x, b.y); g.scale(b.vx > 0 ? 1 : -1, 1); const r = b.r, al = Math.sin(t * 40 + b.ph) * 0.4;
      g.fillStyle = 'rgba(220,240,255,.75)'; g.strokeStyle = '#6a8aa0'; g.lineWidth = 2; [[-0.2, -0.9 + al], [0.15, -0.95 - al]].forEach(([dx, dy]) => { g.beginPath(); g.ellipse(dx * r, dy * r, r * 0.55, r * 0.28, -0.5, 0, 7); g.fill(); g.stroke(); });
      g.beginPath(); g.ellipse(0, 0, r, r * 0.62, 0, 0, 7); g.fillStyle = '#f2c230'; g.fill(); g.strokeStyle = '#2a1a05'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#2a1a05'; [-0.35, 0.05, 0.4].forEach((dx) => g.fillRect(dx * r - 3, -r * 0.55, 6, r * 1.1)); g.beginPath(); g.arc(r * 0.85, -r * 0.1, r * 0.34, 0, 7); g.fillStyle = '#2a1a05'; g.fill(); g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(r * 0.95, -r * 0.18, r * 0.09, 0, 7); g.fill(); g.beginPath(); g.moveTo(-r, 0); g.lineTo(-r * 1.35, r * 0.1); g.lineTo(-r, r * 0.12); g.fillStyle = '#2a1a05'; g.fill(); g.restore(); });
    g.textAlign = 'center'; g.font = 'bold 22px Georgia'; pop.forEach((p) => { g.globalAlpha = Math.min(1, p.v * 2); g.fillStyle = '#fff'; g.strokeStyle = '#3a2410'; g.lineWidth = 4; g.strokeText(p.txt, p.x, p.y); g.fillText(p.txt, p.x, p.y); }); g.globalAlpha = 1;
    g.textAlign = 'left'; g.font = 'bold 28px Georgia'; g.fillStyle = '#fff'; g.strokeStyle = '#3a2410'; g.lineWidth = 5; const txt = `Avispones: ${muertos}/${META}   Tiempo: ${Math.max(0, Math.ceil(DUR - t))}`; g.strokeText(txt, 20, 44); g.fillText(txt, 20, 44);
    if (t >= DUR || muertos >= META) { cerrar(); return; } requestAnimationFrame(bucle); };
  requestAnimationFrame(bucle);
}
