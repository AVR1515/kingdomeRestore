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
// ---------- Música: secuenciador con temas de aire medieval (modos, laúd, flauta, cuernos y tambores) ----------
const MAJ = [0, 2, 4, 5, 7, 9, 11], DOR = [0, 2, 3, 5, 7, 9, 10], EOL = [0, 2, 3, 5, 7, 8, 10], ARM = [0, 2, 3, 5, 7, 8, 11];
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
const compases = (txt) => txt.split('|').map((b) => b.trim().split(/\s+/)); // un compás por bloque; '.' silencio, '-' sostener
// Cada tema: 'oc' = duración de la corchea (s), 'pasos' = corcheas por compás (6 = 6/8, 8 = 4/4), 'esc' = modo, 'prog' = 8 acordes (semitonos sobre la tónica y calidad)
const TEMAS = {
  menu: { oc: 0.27, pasos: 6, raiz: 62, esc: DOR, lead: 'laud', orn: 1, drone: 1, perc: 'bodhran', prog: [[0, 'm'], [10, 'M'], [5, 'M'], [0, 'm'], [0, 'm'], [3, 'M'], [10, 'M'], [0, 'm']],
    A: compases('7 - 9 11 - 9 | 10 - 8 6 - 8 | 7 - 5 3 - 5 | 4 - 7 - - . | 7 - 9 11 - 12 | 13 - 11 9 - 11 | 10 - 8 6 - 8 | 7 - - - - .'),
    B: compases('11 - 13 14 - 13 | 13 - 11 10 - 8 | 10 - 12 10 - 7 | 9 - 7 4 - . | 11 - 13 14 - 15 | 13 - 14 13 - 11 | 10 - 8 10 - 6 | 7 - - - - .') },
  r1: { oc: 0.24, pasos: 8, raiz: 55, esc: MAJ, lead: 'laud', orn: 1, drone: 0, perc: 'pandero', prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [7, 'M'], [5, 'M'], [0, 'M']],
    A: compases('9 . 11 9 7 . 9 . | 8 . 10 11 13 . 11 . | 9 . 7 5 . 7 9 . | 7 . 8 . 7 5 3 . | 9 . 11 . 14 . 11 9 | 13 . 11 . 13 15 14 . | 14 . 12 . 10 . 12 . | 11 . 9 . 7 - - -'),
    B: compases('14 . 11 . 14 . 16 . | 15 . 13 . 11 . 13 . | 14 . 12 . 9 . 11 . | 10 . 12 . 14 . 12 . | 11 . 14 . 16 . 14 11 | 13 . 15 . 17 . 15 13 | 14 . 12 . 10 . 12 14 | 11 - - - 7 - - .') },
  r2: { oc: 0.30, pasos: 6, raiz: 57, esc: EOL, lead: 'flauta', orn: 1, drone: 1, perc: 'bodhran', prog: [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M'], [0, 'm'], [8, 'M'], [7, 'M'], [0, 'm']],
    A: compases('11 - 9 7 - 9 | 12 - 11 9 - 7 | 13 - 11 9 - 11 | 10 - 8 6 - 8 | 11 - 12 14 - 12 | 12 - 11 9 - 11 | 8 - 11 8 - 11 | 7 - - - - .'),
    B: compases('14 - 12 11 - 12 | 12 - 14 16 - 14 | 16 - 14 13 - 14 | 13 - 15 13 - 10 | 14 - 16 17 - 16 | 16 - 14 12 - 14 | 15 - 14 11 - 8 | 7 - - - - .') },
  r3: { oc: 0.36, pasos: 8, raiz: 62, esc: MAJ, lead: 'campana', orn: 0, drone: 0, perc: 'timbal', prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [5, 'M'], [7, 'M'], [0, 'M']],
    A: compases('7 . . . 9 . 7 . | 6 . . . 8 . 11 . | 5 . . . 7 . 9 . | 3 . . . 5 . 7 . | 9 . 7 . 4 . . . | 7 . 5 . 3 . . . | 8 . 6 . 4 . . . | 7 - - - - - . .'),
    B: compases('11 . 9 . 7 . 9 . | 13 . 11 . 8 . 11 . | 12 . 9 . 7 . 5 . | 10 . 7 . 5 . 7 . | 14 . 11 . 9 . 11 . | 10 . 12 . 14 . 12 . | 13 . 11 . 8 . 6 . | 7 - - - - - . .') },
  r4: { oc: 0.33, pasos: 8, raiz: 52, esc: DOR, lead: 'arpa', orn: 1, drone: 1, perc: 'timbal', prog: [[0, 'm'], [10, 'M'], [0, 'm'], [5, 'M'], [0, 'm'], [3, 'M'], [10, 'M'], [0, 'm']],
    A: compases('7 . 9 . 11 . 9 . | 10 . 8 . 6 . 8 . | 11 . 13 . 11 . 9 . | 12 . 10 . 12 . 14 . | 14 . 11 . 9 . 11 . | 13 . 11 . 9 . 11 . | 13 . 15 . 13 . 10 . | 11 - - - 7 - - .'),
    B: compases('14 . 16 . 14 . 11 . | 13 . 15 . 17 . 15 . | 16 . 14 . 11 . 14 . | 17 . 15 . 14 . 12 . | 14 . 16 . 18 . 16 . | 16 . 13 . 11 . 13 . | 15 . 13 . 10 . 13 . | 14 - - - 11 - 7 .') },
  r5: { oc: 0.24, pasos: 8, raiz: 50, esc: ARM, lead: 'cuerno', orn: 0, drone: 1, perc: 'guerra', prog: [[0, 'm'], [8, 'M'], [5, 'm'], [7, 'M'], [0, 'm'], [8, 'M'], [7, 'M'], [0, 'm']],
    A: compases('7 . 7 . 9 . 11 . | 12 . 14 . 12 . 9 . | 10 . 12 . 14 . 12 . | 13 . 11 . 13 . 15 . | 14 . 11 . 7 . 11 . | 12 . 9 . 12 . 14 . | 13 . 15 . 13 . 11 . | 7 - - - 7 - . .'),
    B: compases('14 . 14 . 16 . 18 . | 19 . 18 . 16 . 14 . | 17 . 16 . 14 . 12 . | 13 . 15 . 18 . 15 . | 14 . 16 . 18 . 16 . | 19 . 16 . 14 . 12 . | 15 . 13 . 11 . 13 . | 14 - - - 7 - - .') },
};
const FORMA = ['A', 'A', 'B', 'A']; // cada sección dura 8 compases; la música añade capas a medida que avanza
let reverb = null, tema = null, pendiente = null, sig = 0, paso = 0, reloj = null, sal = null;
const grados = (T, i) => T.raiz + T.esc[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7);
function crearReverb() { const dur = 2.4, n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); } const cv = ctx.createConvolver(); cv.buffer = b; return cv; }
function env(g, t, vol, att, dur, rel = 0.05) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.setTargetAtTime(0.0001, t + Math.max(att, dur - rel * 3), rel); }
function osc(tipo, f, t, dur, nodo, det = 0) { const o = ctx.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det; o.connect(nodo); o.start(t); o.stop(t + dur + 0.5); return o; }
function vozLaud(f, t, dur, vol) { const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(3600, t); fl.frequency.exponentialRampToValueAtTime(500, t + 0.45); osc('sawtooth', f, t, dur, fl, -4); osc('triangle', f, t, dur, fl, 4); osc('sine', f * 2, t, dur, fl); fl.connect(g); g.connect(sal); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.setTargetAtTime(0.0001, t + 0.01, Math.min(0.55, dur * 0.45)); }
function vozFlauta(f, t, dur, vol) { const g = ctx.createGain(); const o = osc('sine', f, t, dur, g); osc('sine', f * 2, t, dur, g, 3); const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.011, t + Math.min(0.4, dur)); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.5); env(g, t, vol, 0.07, dur, 0.09); g.connect(sal);
  const n = Math.floor(ctx.sampleRate * Math.min(dur, 0.6)), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 4); const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gn = ctx.createGain(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3; gn.gain.value = vol * 0.35; s.connect(bp); bp.connect(gn); gn.connect(sal); s.start(t); }
function vozCuerno(f, t, dur, vol) { const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = 2; fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(1500, t + 0.2); fl.frequency.setTargetAtTime(700, t + 0.3, 0.3); osc('sawtooth', f, t, dur, fl, -6); osc('sawtooth', f, t, dur, fl, 6); fl.connect(g); env(g, t, vol, 0.09, dur, 0.12); g.connect(sal); }
function vozCampana(f, t, dur, vol) { const g = ctx.createGain(); osc('sine', f, t, dur + 1.5, g); osc('sine', f * 2.01, t, 1, g); osc('sine', f * 3.97, t, 0.5, g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setTargetAtTime(0.0001, t + 0.02, 0.9); g.connect(sal); }
function vozArpa(f, t, dur, vol) { const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 3200; osc('triangle', f, t, dur, fl); osc('sine', f * 2, t, dur, fl); fl.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setTargetAtTime(0.0001, t + 0.01, 0.35); g.connect(sal); }
function pad(f, t, dur, vol) { const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 900; osc('sawtooth', f, t, dur, fl, -9); osc('sawtooth', f, t, dur, fl, 9); osc('triangle', f / 2, t, dur, fl); fl.connect(g); env(g, t, vol, dur * 0.35, dur, dur * 0.18); g.connect(sal); }
function bajo(f, t, dur, vol) { const g = ctx.createGain(), fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 700; osc('triangle', f, t, dur, fl); osc('sine', f / 2, t, dur, fl); fl.connect(g); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.setTargetAtTime(0.0001, t + 0.02, Math.min(0.4, dur * 0.4)); g.connect(sal); }
function tambor(t, vol, grave = 1) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140 * grave, t); o.frequency.exponentialRampToValueAtTime(48 * grave, t + 0.2); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(sal); o.start(t); o.stop(t + 0.35);
  const n = Math.floor(ctx.sampleRate * 0.04), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), gn = ctx.createGain(); s.buffer = b; fl.type = 'lowpass'; fl.frequency.value = 1800; gn.gain.value = vol * 0.8; s.connect(fl); fl.connect(gn); gn.connect(sal); s.start(t); }
function sonaja(t, vol) { const n = Math.floor(ctx.sampleRate * 0.06), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 5); const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; fl.type = 'highpass'; fl.frequency.value = 5500; g.gain.value = vol; s.connect(fl); fl.connect(g); g.connect(sal); s.start(t); }
function voz(T, tipo, f, t, dur, vol) { ({ laud: vozLaud, flauta: vozFlauta, cuerno: vozCuerno, campana: vozCampana, arpa: vozArpa })[tipo](f, t, dur, vol); }
const jit = () => (Math.random() - 0.5) * 0.012; // pequeña imperfección humana en el tiempo
function corchea(T, k, t) {
  const P = T.pasos, comp = Math.floor(k / P), enC = k % P, sec = Math.floor(comp / 8) % 4, pasadas = Math.floor(comp / 32), cm = comp % 8, forma = FORMA[sec], capas = pasadas === 0 && sec === 0 ? 0 : sec === 2 ? 2 : 1, d = T.oc;
  const [off, cal] = T.prog[cm], r = T.raiz + off, tri = cal === 'M' ? [0, 4, 7] : [0, 3, 7], melod = T[forma][cm], tok = melod[enC];
  // acordes envolventes (cuerdas) desde la 2.ª sección; el bajo y el bordón sostienen siempre
  if (enC === 0) { if (capas >= 1) tri.forEach((x) => pad(mf(r + x), t, d * P * 1.02, sec === 2 ? 0.026 : 0.018)); bajo(mf(r - 24), t, d * P * 0.45, 0.13);
    if (T.drone && (comp % 8 === 0)) { const g = ctx.createGain(); osc('sine', mf(T.raiz - 24), t, d * P * 8, g); osc('sine', mf(T.raiz - 17), t, d * P * 8, g); env(g, t, 0.035, 1.2, d * P * 8, 0.6); g.connect(sal); } }
  if (enC === (P === 6 ? 3 : 4)) bajo(mf(r - 24 + (cm % 2 ? 7 : 0)), t, d * P * 0.4, 0.09);
  // acompañamiento arpegiado (laúd/arpa) en los huecos de la melodía
  if ((tok === '.') && capas >= 1 && (T.lead === 'laud' || T.lead === 'arpa' || T.lead === 'campana') && enC % 2 === 1) vozArpa(mf(r + 12 + tri[(enC >> 1) % 3]), t + jit(), 0.6, 0.032);
  // percusión
  if (capas >= 1 || T.perc === 'guerra') { const pc = T.perc;
    if (pc === 'bodhran') { if (enC === 0 || enC === 3) tambor(t, 0.16, 1); if (enC === 2 || enC === 5) tambor(t, 0.07, 1.4); }
    else if (pc === 'pandero') { if (enC === 0 || enC === 4) tambor(t, 0.12, 1.1); if (enC % 2 === 1) sonaja(t, 0.035); }
    else if (pc === 'timbal') { if (enC === 0) tambor(t, 0.1, 0.8); if (capas >= 2 && enC === 4) tambor(t, 0.07, 0.8); }
    else if (pc === 'guerra') { if (enC === 0 || enC === 3 || enC === 4) tambor(t, enC === 0 ? 0.24 : 0.14, 0.7); if (enC === 6) tambor(t, 0.1, 0.9); if (capas >= 1 && enC % 2 === 1) sonaja(t, 0.03); } }
  // melodía
  if (tok && tok !== '.' && tok !== '-') { const i = +tok; let largo = 1; while (melod[enC + largo] === '-') largo++; const dur = d * largo, f = mf(grados(T, i)), vol = { laud: 0.13, flauta: 0.13, cuerno: 0.075, campana: 0.1, arpa: 0.11 }[T.lead];
    // adorno: pequeña nota de paso antes de las notas largas
    if (T.orn && largo >= 2 && Math.random() < 0.6) voz(T, T.lead, mf(grados(T, i + 1)), t - d * 0.28 + jit(), d * 0.3, vol * 0.55);
    voz(T, T.lead, f, t + jit(), dur * 0.97 + (T.lead === 'laud' ? 0.4 : 0.2), vol);
    // en la sección B la melodía va armonizada una tercera por debajo
    if (forma === 'B') voz(T, T.lead === 'cuerno' ? 'cuerno' : (T.lead === 'laud' ? 'flauta' : T.lead), mf(grados(T, i - 2)), t + jit(), dur * 0.95, vol * 0.5);
    if (T.lead === 'cuerno' && largo >= 3) voz(T, 'cuerno', mf(grados(T, i) - 12), t, dur, vol * 0.55); }
}
function planificar() {
  if (!ctx || !tema || mudo) return; const T = TEMAS[tema];
  while (sig < ctx.currentTime + 0.5) { if (sig < ctx.currentTime) sig = ctx.currentTime + 0.05; corchea(T, paso, sig); paso++; sig += T.oc; }
}
function detener(rapido) { if (reloj) { clearInterval(reloj); reloj = null; } tema = null; if (ctx && musica) { musica.gain.cancelScheduledValues(ctx.currentTime); musica.gain.setTargetAtTime(0, ctx.currentTime, rapido ? 0.05 : 0.5); } }
function arrancar(nombre) {
  if (!ctx || mudo) { pendiente = nombre; return; } pendiente = null; if (tema === nombre && reloj) return;
  if (reloj) { clearInterval(reloj); reloj = null; }
  if (!sal) { sal = ctx.createGain(); sal.gain.value = 1; sal.connect(musica); reverb = crearReverb(); const hum = ctx.createGain(); hum.gain.value = 0.42; sal.connect(reverb); reverb.connect(hum); hum.connect(musica); }
  tema = nombre; paso = 0; sig = ctx.currentTime + 0.2; musica.gain.cancelScheduledValues(ctx.currentTime); musica.gain.setValueAtTime(0.0001, ctx.currentTime); musica.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
  planificar(); reloj = setInterval(planificar, 120);
}
export const Sonido = {
  pausar(si) { if (!ctx) return; try { if (si) ctx.suspend(); else if (!mudo) ctx.resume(); } catch (e) { /* nada */ } }, // al salir de la app se detiene el audio (ahorra batería)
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
