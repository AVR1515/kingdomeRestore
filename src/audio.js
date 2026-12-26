// Sonido sintetizado con WebAudio (sin archivos). Efectos y una música ambiental suave generativa.
let ctx = null, maestro = null, musica = null, mudo = false, timer = null;
try { mudo = localStorage.getItem('kingdomrestore.mudo') === '1'; } catch (e) { /* sin almacenamiento */ }

function iniciar() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC(); maestro = ctx.createGain(); maestro.gain.value = mudo ? 0 : 0.8; maestro.connect(ctx.destination);
  musica = ctx.createGain(); musica.gain.value = 0.5; musica.connect(maestro);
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
const NOTAS = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
export const Sonido = {
  iniciar,
  get mudo() { return mudo; },
  alternar() { mudo = !mudo; try { localStorage.setItem('kingdomrestore.mudo', mudo ? '1' : '0'); } catch (e) { /* nada */ } if (maestro) maestro.gain.value = mudo ? 0 : 0.8; return mudo; },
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
  musica(si) {
    if (timer) { clearInterval(timer); timer = null; } if (!si || !ctx) return;
    let i = 0; const acorde = [[0, 2, 4], [1, 3, 5], [2, 4, 6], [0, 3, 5]];
    const paso = () => { if (mudo || !ctx) return; const ac = acorde[Math.floor(i / 4) % 4], n = NOTAS[ac[i % 3]] / (i % 4 === 0 ? 2 : 1);
      tono(n, 1.6, 'sine', 0.05, 0, 0, musica); if (Math.random() < 0.6) tono(NOTAS[ac[Math.floor(Math.random() * 3)]] * 2, 0.9, 'triangle', 0.03, 0, 0.3, musica); i++; };
    paso(); timer = setInterval(paso, 1100);
  },
};
