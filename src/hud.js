// Interfaz (HUD) del juego, en HTML/CSS sobre el canvas.
import { iconoRecurso } from './arte.js';
import { NOMBRES_REC } from './niveles.js';
import { Sonido } from './audio.js';
const $ = (id) => document.getElementById(id);
const REC = ['comida', 'madera', 'piedra', 'oro'];
const SVG = {
  rayo: '<svg viewBox="0 0 32 32"><path d="M18 2 6 18h8l-3 12 13-17h-8z" fill="#ffd23f" stroke="#7a4a00" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  pico: '<svg viewBox="0 0 32 32"><path d="M6 11c6-6 16-6 21 0l-4 2c-4-3-9-3-13 0z" fill="#b8c2cc" stroke="#3a4650" stroke-width="1.5" stroke-linejoin="round"/><rect x="14.5" y="11" width="3.2" height="17" rx="1.2" fill="#a9712f" stroke="#4a2a0a" stroke-width="1.3"/></svg>',
  renovar: '<svg viewBox="0 0 32 32"><path d="M16 5a11 11 0 1 0 10.5 14" fill="none" stroke="#7be05a" stroke-width="3.6" stroke-linecap="round"/><path d="M27 3v9h-9z" fill="#7be05a" stroke="#2c6a1a" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  extra: '<svg viewBox="0 0 32 32"><circle cx="16" cy="10" r="5" fill="#f1c9a0" stroke="#5a3418" stroke-width="1.5"/><path d="M6 28c0-7 4-11 10-11s10 4 10 11z" fill="#3b6fd4" stroke="#17306a" stroke-width="1.5"/><path d="M27 4v7M23.5 7.5h7" stroke="#ffd23f" stroke-width="2.6" stroke-linecap="round"/></svg>',
  mitad: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" fill="#ffd23f" stroke="#7a4a00" stroke-width="1.6"/><circle cx="16" cy="16" r="8.5" fill="none" stroke="#c28a00" stroke-width="1.2"/><text x="16" y="21" text-anchor="middle" font-size="13" font-weight="900" font-family="Georgia,serif" fill="#7a4a00">½</text></svg>',
  sonido: '<svg viewBox="0 0 32 32"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#fff4d6" stroke="#3a2008" stroke-width="1.6" stroke-linejoin="round"/><path d="M22 11c2.5 3 2.5 7 0 10M25 7c4.5 5 4.5 13 0 18" fill="none" stroke="#fff4d6" stroke-width="2" stroke-linecap="round"/></svg>',
  mudo: '<svg viewBox="0 0 32 32"><path d="M5 12h5l7-6v20l-7-6H5z" fill="#fff4d6" stroke="#3a2008" stroke-width="1.6" stroke-linejoin="round"/><path d="M22 12l7 8M29 12l-7 8" stroke="#ff7a6a" stroke-width="2.4" stroke-linecap="round"/></svg>',
  pausa: '<svg viewBox="0 0 32 32"><rect x="8" y="6" width="5.5" height="20" rx="1.5" fill="#fff4d6" stroke="#3a2008" stroke-width="1.4"/><rect x="18.5" y="6" width="5.5" height="20" rx="1.5" fill="#fff4d6" stroke="#3a2008" stroke-width="1.4"/></svg>',
};

export class Hud {
  constructor(acciones) { this.acc = acciones; this.juego = null; this.crear(); }
  crear() {
    $('panel-rec').innerHTML = REC.map((r) => `<div class="rec" id="rec-${r}" title="${NOMBRES_REC[r]}"><span class="medallon"><img src="${iconoRecurso(r)}" alt=""></span><b>0</b><i></i></div>`).join('');
    const BB = [['vel', 'Botas: los trabajadores caminan más rápido', 'rayo'], ['pico', 'Pico: trabajan más rápido', 'pico'], ['renovar', 'Renovar: los edificios producen ya', 'renovar'], ['extra', 'Ayudante: un trabajador extra un rato', 'extra']];
    $('bonus').innerHTML = BB.map(([k, t, ic]) => `<button class="bonus-btn" id="bonus-${k}" title="${t}">${SVG[ic]}<u></u></button>`).join(''); BB.forEach(([k]) => { $('bonus-' + k).onclick = () => this.juego.usarBonus(k); });
    $('btn-menu-juego').onclick = () => this.menu();
    $('btn-sonido').onclick = () => { Sonido.iniciar(); this.iconoSonido(Sonido.alternar()); if (!Sonido.mudo && this.juego?.estado === 'jugando') Sonido.musica(true, 'r' + Math.min(5, Math.max(1, +String(this.juego.def.id).split('.')[0] || 1))); };
    this.iconoSonido(Sonido.mudo);
  }
  iconoSonido(m) { $('btn-sonido').innerHTML = m ? SVG.mudo : SVG.sonido; }
  reiniciar(j) { this.juego = j; $('overlay').hidden = true; this.rt = {}; }
  nivel(def) { $('etq-nivel').textContent = String(def.id).startsWith('D') ? def.nombre : `Nivel ${def.id}`; }
  recursos(rec, tipo, n) {
    REC.forEach((r) => { $('rec-' + r).querySelector('b').textContent = rec[r]; });
    if (tipo && n) { const i = $('rec-' + tipo).querySelector('i'); i.textContent = (n > 0 ? '+' : '') + n; i.className = n > 0 ? 'sube' : 'baja'; i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; }
  }
  parpadeo(tipo) { const e = $('rec-' + tipo); e.classList.remove('falta'); void e.offsetWidth; e.classList.add('falta'); }
  objetivos(lista) { $('lista-obj').innerHTML = lista.map((o) => `<li class="${o.ok ? 'ok' : ''}"><span class="marca">${o.ok ? '✔' : '◆'}</span> ${o.texto}: <b>${o.ok ? '¡listo!' : o.falta + ' restantes'}</b></li>`).join(''); }
  puntos(p) { $('puntos').textContent = 'Puntos: ' + p; }
  tiempo(rest, total, relajado = false, usado = 0) {
    if (relajado) { const u = Math.floor(usado), txt = '∞  ' + Math.floor(u / 60) + ':' + String(u % 60).padStart(2, '0'); if (this.rt.txt !== txt) { $('tiempo-txt').textContent = txt; this.rt.txt = txt; } $('tiempo-fill').style.width = '100%'; $('tiempo-fill').classList.remove('poco'); return; }
    const s = Math.max(0, Math.ceil(rest)), txt = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (this.rt.txt !== txt) { $('tiempo-txt').textContent = txt; this.rt.txt = txt; }
    const f = Math.max(0, rest / total); $('tiempo-fill').style.width = (f * 100).toFixed(1) + '%'; $('tiempo-fill').classList.toggle('poco', f < 0.2);
  }
  bonus(b, cfg) {
    ['vel', 'pico', 'renovar', 'extra'].map((k) => [k, 'bonus-' + k]).forEach(([k, id]) => {
      const e = $(id), s = b[k], lista = s.carga >= 1 && s.activo <= 0;
      e.classList.toggle('lista', lista); e.classList.toggle('activo', s.activo > 0); e.disabled = !lista;
      e.querySelector('u').style.height = (s.activo > 0 ? (cfg[k].dura ? s.activo / cfg[k].dura : 0) : s.carga) * 100 + '%';
    });
  }
  toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('ver'); void t.offsetWidth; t.classList.add('ver'); }
  caja(titulo, html, botones) {
    $('overlay').hidden = false; $('ov-titulo').textContent = titulo; $('ov-cuerpo').innerHTML = html;
    $('ov-botones').innerHTML = botones.map(([id, txt, cls]) => `<button class="btn ${cls || ''}" id="${id}">${txt}</button>`).join('');
  }
  intro(def, objetivos, cb, modo = 'normal', extra = '') {
    const MODOS = { normal: '', relajado: '<p class="modo">Modo relajado: sin límite de tiempo (máximo 2 estrellas, recompensa a la mitad)</p>', contrarreloj: '<p class="modo">Contrarreloj: 25% menos de tiempo, puntos y monedas ×1,5</p>' };
    this.caja(`${String(def.id).startsWith('D') ? '' : 'Nivel ' + def.id + ': '}${def.nombre}`, `${MODOS[modo] || ''}<p class="sub">Restaura el camino hasta el castillo antes de que se acabe el tiempo.</p><ul class="metas">${objetivos.map((o) => `<li>◆ ${o.texto}: <b>${o.total}</b></li>`).join('')}</ul><p class="consejo">Toca un obstáculo o un recurso para enviar a un trabajador. Arrastra el mapa y usa dos dedos para acercar.</p>${extra ? `<p class="consejo nuevo">${extra}</p>` : ''}`, [['ov-empezar', '¡Empezar!', 'btn-principal']]);
    $('ov-empezar').onclick = () => { $('overlay').hidden = true; cb(); };
  }
  resultado(r) {
    if (r.ganado) {
      const min = Math.floor(r.tiempo / 60), seg = Math.round(r.tiempo % 60);
      this.caja(r.final ? '¡El reino está restaurado!' : '¡Camino restaurado!', `<div id="ov-estrellas">${[1, 2, 3].map((i) => `<span class="${i <= r.estrellas ? 'on' : ''}" style="animation-delay:${i * 0.25}s">★</span>`).join('')}</div><p>Puntos: <b>${r.puntos}</b> · Tiempo: <b>${min}:${String(seg).padStart(2, '0')}</b></p><p class="monedas">+${r.monedas} monedas</p>${r.epilogo ? `<p class="relato">${r.epilogo}</p>` : ''}${r.final ? '<p class="relato">La princesa Elara cruza por fin el último puente y el hechizo se disipa. Gracias a ti, el reino vuelve a estar unido. ¡Eres el mejor constructor que ha visto el reino!</p>' : ''}${this.logros(r.logros)}`,
        [...(r.final ? [['ov-final', 'Ver el final', 'btn-principal']] : []), ...(r.siguiente ? [['ov-sig', 'Siguiente nivel', 'btn-principal']] : []), ['ov-reiniciar', 'Jugar de nuevo'], ['ov-menu', 'Mapa de niveles']]);
      if (r.final) $('ov-final').onclick = () => this.acc.final();
      if (r.siguiente) $('ov-sig').onclick = () => this.acc.nivel(r.siguiente);
    } else this.caja('Se acabó el tiempo', '<p>La carroza no pudo llegar. ¡Inténtalo otra vez!</p>' + this.logros(r.logros), [['ov-reiniciar', 'Reintentar', 'btn-principal'], ['ov-menu', 'Mapa de niveles']]);
    $('ov-reiniciar').onclick = () => this.juego.reiniciar(); $('ov-menu').onclick = () => this.acc.salir();
  }
  logros(l) { return l && l.length ? `<div class="logros-nuevos">${l.map((x) => `<div class="logro-n">★ <b>${x.nombre}</b> <span>+25 monedas</span></div>`).join('')}</div>` : ''; }
  menu() {
    const j = this.juego; if (j.estado !== 'jugando') return; j.pausar(true);
    this.caja('Pausa', '', [['ov-seguir', 'Continuar', 'btn-principal'], ['ov-reiniciar', 'Reiniciar nivel'], ['ov-menu', 'Mapa de niveles']]);
    $('ov-seguir').onclick = () => { $('overlay').hidden = true; j.pausar(false); }; $('ov-reiniciar').onclick = () => { j.estado = 'jugando'; j.reiniciar(); }; $('ov-menu').onclick = () => this.acc.salir();
  }
}
