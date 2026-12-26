// Interfaz (HUD) del juego, en HTML/CSS sobre el canvas.
import { iconoRecurso } from './arte.js';
import { NOMBRES_REC } from './niveles.js';
const $ = (id) => document.getElementById(id);
const REC = ['comida', 'madera', 'piedra', 'oro'];

export class Hud {
  constructor(acciones) {
    this.acc = acciones; this.juego = null; this.crear();
  }
  crear() {
    $('panel-rec').innerHTML = REC.map((r) => `<div class="rec" id="rec-${r}" title="${NOMBRES_REC[r]}"><img src="${iconoRecurso(r)}" alt=""><b>0</b><i></i></div>`).join('');
    $('bonus').innerHTML = `<button class="bonus-btn" id="bonus-vel" title="Velocidad"><span class="ico">⚡</span><em>Velocidad</em><u></u></button>
      <button class="bonus-btn" id="bonus-mitad" title="Mitad de coste"><span class="ico">½</span><em>Mitad de coste</em><u></u></button>`;
    $('bonus-vel').onclick = () => this.juego.usarBonus('vel'); $('bonus-mitad').onclick = () => this.juego.usarBonus('mitad');
    $('btn-menu-juego').onclick = () => this.menu();
  }
  reiniciar(j) { this.juego = j; $('overlay').hidden = true; this.rt = {}; }
  recursos(rec, tipo, n) {
    REC.forEach((r) => { $('rec-' + r).querySelector('b').textContent = rec[r]; });
    if (tipo && n) { const i = $('rec-' + tipo).querySelector('i'); i.textContent = (n > 0 ? '+' : '') + n; i.className = n > 0 ? 'sube' : 'baja'; i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; }
  }
  parpadeo(tipo) { const e = $('rec-' + tipo); e.classList.remove('falta'); void e.offsetWidth; e.classList.add('falta'); }
  objetivos(lista) {
    $('lista-obj').innerHTML = lista.map((o) => `<li class="${o.ok ? 'ok' : ''}"><span class="marca">${o.ok ? '✔' : '●'}</span> ${o.texto}: <b>${o.ok ? 'listo' : o.falta + ' restantes'}</b></li>`).join('');
  }
  puntos(p) { $('puntos').textContent = 'Puntos: ' + p; }
  tiempo(rest, total) {
    const s = Math.max(0, Math.ceil(rest)), txt = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (this.rt.txt !== txt) { $('tiempo-txt').textContent = txt; this.rt.txt = txt; }
    const f = Math.max(0, rest / total); $('tiempo-fill').style.width = (f * 100).toFixed(1) + '%'; $('tiempo-fill').classList.toggle('poco', f < 0.2);
  }
  bonus(b, cfg) {
    [['vel', 'bonus-vel'], ['mitad', 'bonus-mitad']].forEach(([k, id]) => {
      const e = $(id), s = b[k], lista = s.carga >= 1 && s.activo <= 0;
      e.classList.toggle('lista', lista); e.classList.toggle('activo', s.activo > 0); e.disabled = !lista;
      e.querySelector('u').style.width = (s.activo > 0 ? s.activo / cfg[k].dura : s.carga) * 100 + '%';
    });
  }
  toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.remove('ver'); void t.offsetWidth; t.classList.add('ver'); }
  resultado(r) {
    const o = $('overlay'); o.hidden = false;
    if (r.ganado) {
      const min = Math.floor(r.tiempo / 60), seg = Math.round(r.tiempo % 60);
      $('ov-titulo').textContent = '¡Camino restaurado!'; $('ov-estrellas').innerHTML = [1, 2, 3].map((i) => `<span class="${i <= r.estrellas ? 'on' : ''}">★</span>`).join('');
      $('ov-texto').textContent = `Puntos: ${r.puntos} · Tiempo: ${min}:${String(seg).padStart(2, '0')}`;
      $('ov-botones').innerHTML = `<button class="btn" id="ov-reiniciar">Jugar de nuevo</button><button class="btn" id="ov-menu">Menú principal</button>`;
    } else {
      $('ov-titulo').textContent = 'Se acabó el tiempo'; $('ov-estrellas').innerHTML = ''; $('ov-texto').textContent = 'La carroza no pudo llegar. ¡Inténtalo otra vez!';
      $('ov-botones').innerHTML = `<button class="btn btn-principal" id="ov-reiniciar">Reintentar</button><button class="btn" id="ov-menu">Menú principal</button>`;
    }
    $('ov-reiniciar').onclick = () => this.juego.reiniciar(); $('ov-menu').onclick = () => this.acc.salir();
  }
  menu() {
    const j = this.juego; if (j.estado !== 'jugando') return; j.pausar(true);
    $('overlay').hidden = false; $('ov-titulo').textContent = 'Pausa'; $('ov-estrellas').innerHTML = ''; $('ov-texto').textContent = '';
    $('ov-botones').innerHTML = `<button class="btn btn-principal" id="ov-seguir">Continuar</button><button class="btn" id="ov-reiniciar">Reiniciar nivel</button><button class="btn" id="ov-menu">Menú principal</button>`;
    $('ov-seguir').onclick = () => { $('overlay').hidden = true; j.pausar(false); }; $('ov-reiniciar').onclick = () => { j.estado = 'jugando'; j.reiniciar(); }; $('ov-menu').onclick = () => this.acc.salir();
  }
}
