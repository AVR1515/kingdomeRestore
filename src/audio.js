// Sonido sintetizado con WebAudio (sin archivos). Efectos y una música ambiental suave generativa.
let ctx = null, maestro = null, musica = null, mudo = false, timer = null;
try { mudo = localStorage.getItem('kingdomrestore.mudo') === '1'; } catch (e) { /* sin almacenamiento */ }

function iniciar() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); maestro = ctx.createGain(); maestro.gain.value = mudo ? 0 : 0.8; maestro.connect(ctx.destination);
  musica = ctx.createGain(); musica.gain.value = 0.9; musica.connect(maestro);
  if (pendiente && !mudo) arrancar(pendiente);
}
function tono(f, dur, tipo = 'sine', vol = 0.2, desliz = 0, t0 = 0, destino) {
  if (!ctx || mudo) return; const t = ctx.currentTime + t0, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (desliz) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + desliz), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(destino || maestro); o.start(t); o.stop(t + dur + 0.05);
}
function ruido(dur, vol = 0.1, f = 1200, t0 = 0) {
  if (!ctx || mudo) return; const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f; g.gain.value = vol;
  s.connect(fl); fl.connect(g); g.connect(maestro); s.start(ctx.currentTime + t0);
}
// ---------- Música: pequeño secuenciador con temas compuestos (uno para el menú y uno por región) ----------
const PM = [0, 2, 4, 7, 9], Pm = [0, 3, 5, 7, 10]; // escalas pentatónicas mayor y menor
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
const fr = (txt) => txt.replace(/\|/g, ' ').trim().split(/\s+/); // frase: 4 compases de 8 corcheas ('.' silencio, '-' sostener)
const TEMAS = {
  menu: { bpm: 88, raiz: 60, esc: PM, voz: 'arpa', perc: 1, prog: [[0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']],
    A: fr('4 . 6 . 4 . 2 . | 3 . 4 . 3 . 1 . | 2 . 3 . 4 . 6 . | 4 - - - . . 2 .'), B: fr('6 . 8 . 6 . 4 . | 5 . 6 . 5 . 3 . | 4 . 6 . 8 . 6 . | 4 - - - - - . .') },
  r1: { bpm: 100, raiz: 67, esc: PM, voz: 'arpa', perc: 1, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']],
    A: fr('3 . 5 4 3 . 1 . | 2 . 3 . 2 . 0 . | 1 . 2 3 4 . 3 . | 2 - - - . . . .'), B: fr('5 . 6 . 5 4 3 . | 4 . 3 . 1 . 2 . | 3 . 4 5 6 . 5 . | 3 - - - - - . .') },
  r2: { bpm: 78, raiz: 57, esc: Pm, voz: 'flauta', perc: 0, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']],
    A: fr('5 - - . 7 . 6 . | 5 - - . 3 . 4 . | 5 . 6 . 7 . 8 . | 6 - - - - - . .'), B: fr('8 - - . 9 . 8 . | 7 - - . 6 . 5 . | 6 . 7 . 6 . 4 . | 5 - - - - - . .') },
  r3: { bpm: 70, raiz: 62, esc: PM, voz: 'campana', perc: 0, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']],
    A: fr('7 . . . 9 . . . | 8 . . . 7 . 5 . | 6 . . . 8 . . . | 7 - - - . . . .'), B: fr('9 . 8 . 7 . . . | 5 . 6 . 7 . . . | 8 . 9 . 8 . 6 . | 7 - - - - - . .') },
  r4: { bpm: 92, raiz: 64, esc: Pm, voz: 'campana', perc: 1, pulso: 1, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']],
    A: fr('5 . 5 6 7 . 6 . | 5 . 5 6 8 . 7 . | 7 . 7 8 9 . 8 . | 6 - - 5 6 . . .'), B: fr('9 . 8 . 7 . 6 . | 8 . 7 . 6 . 5 . | 5 6 7 . 8 9 8 . | 7 - - - - - . .') },
  r5: { bpm: 104, raiz: 62, esc: Pm, voz: 'sierra', perc: 2, pulso: 1, prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']],
    A: fr('7 . 7 . 6 . 5 . | 7 . 8 . 7 . 6 . | 5 . 6 . 7 . 8 . | 9 - - - 7 . . .'), B: fr('9 . 8 7 8 . 9 . | 10 . 9 . 8 . 7 . | 6 . 7 8 9 . 8 . | 7 - - - - - . .') },
};
let eco = null, tema = null, pendiente = null, sig = 0, paso8 = 0, reloj = null;
function nota(f, t, dur, tipo, vol, att = 0.01, vib = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f;
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5; lg.gain.value = f * 0.008; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.3); }
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(musica); o.start(t); o.stop(t + dur + 0.1);
}
function bombo(t, vol) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(musica); o.start(t); o.stop(t + 0.25); }
function chasquido(t, vol, f) { const n = Math.floor(ctx.sampleRate * 0.05), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; fl.type = 'highpass'; fl.frequency.value = f; g.gain.value = vol; s.connect(fl); fl.connect(g); g.connect(musica); s.start(t); }
function corchea(T, k, t) { // una corchea del compás: acompañamiento + melodía
  const comp = Math.floor(k / 8) % 4, enF = k % 8, frase = Math.floor(k / 32) % 4, melod = frase === 1 || frase === 3 ? T.B : T.A, [off, cal] = T.prog[comp], r = T.raiz + off, dur = 60 / T.bpm / 2;
  const tri = cal === 'M' ? [0, 4, 7] : [0, 3, 7];
  if (enF === 0) { tri.forEach((x) => nota(mf(r + x), t, dur * 7.6, 'sine', 0.035, T.voz === 'campana' ? 0.5 : 0.25)); nota(mf(r - 24), t, dur * 3.5, 'triangle', 0.1, 0.02); }
  if (enF === 4) nota(mf(r - 24 + (frase === 2 ? 7 : 0)), t, dur * 3, 'triangle', 0.08, 0.02);
  if (T.pulso && enF % 2 === 0) nota(mf(r - 12), t, dur * 0.9, 'triangle', 0.045, 0.005);
  if (T.perc >= 1) { if (enF % 4 === 2) chasquido(t, T.perc === 2 ? 0.05 : 0.03, 6000); if (T.perc === 2 && (enF === 0 || enF === 4)) bombo(t, 0.22); }
  const tok = melod[(k % 32)];
  if (tok && tok !== '.' && tok !== '-') { const i = +tok, m = T.raiz + T.esc[i % 5] + 12 * Math.floor(i / 5) + (T.voz === 'campana' ? 12 : 0); let largo = 1; while (melod[(k % 32) + largo] === '-' && (k % 32) + largo < 32) largo++;
    const d = dur * largo * 0.95 + 0.25;
    if (T.voz === 'arpa') { nota(mf(m), t, Math.min(d, 1.1), 'triangle', 0.11, 0.004); nota(mf(m + 12), t, 0.35, 'sine', 0.03, 0.004); }
    else if (T.voz === 'flauta') nota(mf(m), t, d + 0.3, 'sine', 0.12, 0.08, 1);
    else if (T.voz === 'campana') { nota(mf(m), t, d + 1.2, 'sine', 0.1, 0.005); nota(mf(m + 19), t, 0.7, 'sine', 0.025, 0.005); nota(mf(m + 12), t, 1.0, 'sine', 0.03, 0.005); }
    else nota(mf(m), t, Math.min(d, 0.9), 'sawtooth', 0.045, 0.01); }
}
function planificar() {
  if (!ctx || !tema || mudo) return; const T = TEMAS[tema], d8 = 60 / T.bpm / 2;
  while (sig < ctx.currentTime + 0.4) { if (sig < ctx.currentTime) sig = ctx.currentTime + 0.05; corchea(T, paso8, sig); paso8++; sig += d8; }
}
function detener(rapido) { if (reloj) { clearInterval(reloj); reloj = null; } tema = null; if (ctx && musica) { musica.gain.cancelScheduledValues(ctx.currentTime); musica.gain.setTargetAtTime(0, ctx.currentTime, rapido ? 0.05 : 0.4); } }
function arrancar(nombre) {
  if (!ctx || mudo) { pendiente = nombre; return; } pendiente = null; if (tema === nombre && reloj) return;
  if (reloj) { clearInterval(reloj); reloj = null; }
  if (!eco) { const dl = ctx.createDelay(1); dl.delayTime.value = 0.34; const fb = ctx.createGain(); fb.gain.value = 0.32; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; const wet = ctx.createGain(); wet.gain.value = 0.55; musica.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); wet.connect(maestro); eco = true; }
  tema = nombre; paso8 = 0; sig = ctx.currentTime + 0.15; musica.gain.cancelScheduledValues(ctx.currentTime); musica.gain.setValueAtTime(0.0001, ctx.currentTime); musica.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 1.5);
  planificar(); reloj = setInterval(planificar, 120);
}
export const Sonido = {
  iniciar,
  get mudo() { return mudo; },
  alternar() { mudo = !mudo; try { localStorage.setItem('kingdomrestore.mudo', mudo ? '1' : '0'); } catch (e) { /* nada */ } if (maestro) maestro.gain.value = mudo ? 0 : 0.8; if (mudo) { const t = tema; detener(true); pendiente = t || pendiente; } else if (pendiente) arrancar(pendiente); return mudo; },
  toque() { tono(520, 0.08, 'triangle', 0.12, 160); },
  empezar() { tono(300, 0.09, 'square', 0.05, 80); },
  golpe() { ruido(0.07, 0.12, 700); tono(140, 0.07, 'triangle', 0.12, -40); },
  recoger() { tono(880, 0.1, 'triangle', 0.14); tono(1320, 0.16, 'triangle', 0.12, 0, 0.07); },
  moneda() { tono(1175, 0.08, 'square', 0.07); tono(1568, 0.22, 'square', 0.07, 0, 0.07); },
  reparar() { [523, 659, 784, 1047].forEach((f, i) => tono(f, 0.22, 'triangle', 0.14, 0, i * 0.07)); },
  error() { tono(160, 0.2, 'sawtooth', 0.1, -40); },
  bonus() { tono(300, 0.4, 'sawtooth', 0.07, 900); ruido(0.35, 0.05, 2500); },
  victoria() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tono(f, 0.3, 'triangle', 0.16, 0, i * 0.13)); },
  derrota() { [392, 330, 262, 196].forEach((f, i) => tono(f, 0.4, 'triangle', 0.14, 0, i * 0.2)); },
  // musica(true, 'r1'..'r5' | 'menu') arranca un tema; musica(false) lo apaga con fundido
  musica(si, nombre) { if (si) arrancar(TEMAS[nombre] ? nombre : (tema || pendiente || 'menu')); else { pendiente = null; detener(); } },
  tema(nombre) { arrancar(nombre); },
};
