// Escena de portada (arte original, dibujado con Canvas 2D, sin imágenes externas).
// Capas: fondo (cielo+montañas) -> nubes animadas -> frente (colinas, castillo, camino...) -> animaciones.
const MARRON = '#4a2a0e';

function rng(s) {
  return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, t) => a + (b - a) * t;

export function iniciarEscena(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, lw = 2;
  let back, front, anclas = [], humo = null, rioY = () => 0, rioGrosor = 0;
  const nubes = Array.from({ length: 7 }, (_, i) => ({ x: i / 7, y: 0.07 + (i % 3) * 0.08, s: 0.8 + (i % 4) * 0.25, v: 0.5 + i * 0.1, seed: i + 3 }));

  function capa() { const c = document.createElement('canvas'); c.width = w * dpr; c.height = h * dpr; const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return [c, x]; }

  // ---------- utilidades de dibujo ----------
  const trazo = (c, col = MARRON, g = lw) => { c.lineWidth = g; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
  const vgrad = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
  const hgrad = (c, x0, x1, stops) => { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };

  function montanas(c, base, alto, n, c1, c2, seed, nieve) {
    const r = rng(seed), dx = w / n, pts = [];
    for (let i = 0; i <= n; i++) pts.push([i * dx, base - (i % 2 ? alto * (0.3 + r() * 0.25) : alto * (0.7 + r() * 0.3))]);
    c.beginPath(); c.moveTo(0, h); pts.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(w, h); c.closePath();
    c.fillStyle = vgrad(c, base - alto, base, [[0, c1], [1, c2]]); c.fill();
    if (nieve) {
      c.save(); c.clip();
      pts.forEach((p, i) => {
        if (i % 2) return; const [x, y] = p, a = alto;
        c.beginPath(); c.moveTo(x, y - 2);
        c.lineTo(x + dx * 0.5, y + a * 0.3); c.lineTo(x + dx * 0.3, y + a * 0.24); c.lineTo(x + dx * 0.18, y + a * 0.36);
        c.lineTo(x, y + a * 0.26); c.lineTo(x - dx * 0.16, y + a * 0.38); c.lineTo(x - dx * 0.3, y + a * 0.24); c.lineTo(x - dx * 0.5, y + a * 0.3); c.closePath();
        c.fillStyle = '#f4fbff'; c.fill();
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + dx * 0.5, y + a * 0.62); c.lineTo(x + dx * 0.12, y + a * 0.62); c.closePath(); // sombra lateral
        c.fillStyle = 'rgba(70,110,170,.18)'; c.fill();
      });
      c.restore();
    }
    c.beginPath(); c.moveTo(0, h); pts.forEach((p) => c.lineTo(p[0], p[1])); c.lineTo(w, h); trazo(c, 'rgba(60,80,140,.55)', lw * 0.9);
  }

  function colina(c, base, amp, fase, freq, c1, c2) {
    const y = (x) => base + Math.sin(x / w * freq + fase) * amp + Math.sin(x / w * freq * 2.3 + fase * 1.7) * amp * 0.4;
    c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, y(x));
    c.lineTo(w, h); c.closePath();
    c.fillStyle = vgrad(c, base - amp, h, [[0, c1], [1, c2]]); c.fill();
    c.beginPath(); for (let x = 0; x <= w + 6; x += 6) (x ? c.lineTo(x, y(x)) : c.moveTo(x, y(x)));
    trazo(c, MARRON, lw);
    // brillo en el borde superior
    c.beginPath(); for (let x = 0; x <= w + 6; x += 6) (x ? c.lineTo(x, y(x) + lw * 2) : c.moveTo(x, y(x) + lw * 2));
    trazo(c, 'rgba(255,255,255,.28)', lw * 1.4);
    return y;
  }

  function copa(c, x, y, r, base, luz, sombra) {
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = base; c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
    c.beginPath(); c.arc(x + r * 0.25, y + r * 0.35, r * 1.05, 0, 7); c.fillStyle = sombra; c.fill();
    c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.62, 0, 7); c.fillStyle = luz; c.fill();
    c.restore();
  }
  function arbol(c, x, y, s, seed = 1, tipo = 0) {
    const r = rng(seed * 97 + (x | 0));
    // sombra en el suelo
    c.beginPath(); c.ellipse(x + s * 0.1, y, s * 0.42, s * 0.09, 0, 0, 7); c.fillStyle = 'rgba(20,60,20,.3)'; c.fill();
    if (tipo === 1) { // pino
      c.beginPath(); c.rect(x - s * 0.05, y - s * 0.25, s * 0.1, s * 0.25); c.fillStyle = '#7a4a21'; c.fill(); trazo(c);
      for (let i = 0; i < 4; i++) {
        const yy = y - s * 0.2 - i * s * 0.2, ww = s * (0.42 - i * 0.07);
        c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x, yy - s * 0.34); c.lineTo(x + ww, yy); c.closePath();
        c.fillStyle = hgrad(c, x - ww, x + ww, [[0, '#46b957'], [0.5, '#2e9448'], [1, '#1f6f3a']]); c.fill(); trazo(c);
      }
      return;
    }
    // tronco
    c.beginPath(); c.moveTo(x - s * 0.09, y); c.quadraticCurveTo(x - s * 0.07, y - s * 0.3, x - s * 0.05, y - s * 0.5);
    c.lineTo(x + s * 0.05, y - s * 0.5); c.quadraticCurveTo(x + s * 0.07, y - s * 0.3, x + s * 0.09, y); c.closePath();
    c.fillStyle = hgrad(c, x - s * 0.1, x + s * 0.1, [[0, '#a2692f'], [1, '#6b3f19']]); c.fill(); trazo(c);
    // copa: contorno de la unión y luego relleno
    const blobs = [[0, -0.85, 0.42], [-0.3, -0.68, 0.3], [0.3, -0.68, 0.3], [-0.14, -1.05, 0.28], [0.17, -1.0, 0.27]];
    c.lineJoin = 'round';
    blobs.forEach(([dx, dy, rr]) => { c.beginPath(); c.arc(x + dx * s, y + dy * s, rr * s, 0, 7); c.lineWidth = lw * 2.2; c.strokeStyle = MARRON; c.stroke(); });
    blobs.forEach(([dx, dy, rr]) => copa(c, x + dx * s, y + dy * s, rr * s, '#3fae49', '#7fdc5c', '#2a8a3e'));
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * s * 0.8, y - s * (0.6 + r() * 0.5), s * 0.025, 0, 7); c.fillStyle = r() > 0.5 ? '#ff5252' : 'rgba(255,255,255,.45)'; c.fill(); }
  }
  function arbusto(c, x, y, s, seed) {
    const r = rng(seed);
    c.beginPath(); c.ellipse(x, y + s * 0.05, s * 0.7, s * 0.12, 0, 0, 7); c.fillStyle = 'rgba(20,60,20,.3)'; c.fill();
    const bl = [[-0.4, 0, 0.32], [0, -0.12, 0.4], [0.4, 0, 0.32]];
    bl.forEach(([dx, dy, rr]) => { c.beginPath(); c.arc(x + dx * s, y + dy * s, rr * s, 0, 7); c.lineWidth = lw * 2.2; c.strokeStyle = MARRON; c.stroke(); });
    bl.forEach(([dx, dy, rr]) => copa(c, x + dx * s, y + dy * s, rr * s, '#47b84f', '#86e063', '#2c8f40'));
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + (r() - 0.5) * s * 1.0, y - r() * s * 0.4, s * 0.045, 0, 7); c.fillStyle = '#e8384f'; c.fill(); trazo(c, MARRON, lw * 0.6); }
  }
  function flor(c, x, y, s, col) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + s * 1.3); trazo(c, '#2f8f3a', lw * 0.8);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; c.beginPath(); c.arc(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, s * 0.42, 0, 7); c.fillStyle = col; c.fill(); trazo(c, 'rgba(74,42,14,.7)', lw * 0.5); }
    c.beginPath(); c.arc(x, y, s * 0.35, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); trazo(c, 'rgba(74,42,14,.7)', lw * 0.5);
  }
  function mata(c, x, y, s) {
    c.strokeStyle = '#2c8a3a'; c.lineWidth = lw * 0.9; c.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * s * 0.18, y); c.quadraticCurveTo(x + i * s * 0.3, y - s * 0.6, x + i * s * 0.5, y - s * (0.9 - Math.abs(i) * 0.15)); c.stroke(); }
    c.strokeStyle = '#7fd458'; c.lineWidth = lw * 0.5;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - s * 0.5, x + s * 0.05, y - s * 0.95); c.stroke();
  }
  function roca(c, x, y, s, seed = 1, grieta = true) {
    const r = rng(seed), n = 9, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, rr = s * (0.82 + r() * 0.3); pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.72]); }
    c.beginPath(); c.ellipse(x + s * 0.15, y + s * 0.6, s * 1.0, s * 0.22, 0, 0, 7); c.fillStyle = 'rgba(30,50,20,.32)'; c.fill();
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    c.fillStyle = hgrad(c, x - s, x + s, [[0, '#c4c9cf'], [0.55, '#9aa1a8'], [1, '#6c737b']]); c.fill(); trazo(c, MARRON, lw * 1.3);
    c.beginPath(); c.ellipse(x - s * 0.3, y - s * 0.3, s * 0.32, s * 0.14, -0.5, 0, 7); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill();
    if (grieta) { c.beginPath(); c.moveTo(x + s * 0.1, y - s * 0.5); c.lineTo(x - s * 0.05, y - s * 0.1); c.lineTo(x + s * 0.12, y + s * 0.15); c.lineTo(x, y + s * 0.4); trazo(c, 'rgba(60,40,20,.7)', lw * 0.8); }
  }
  function troncos(c, x, y, s) {
    const tr = (px, py, ang) => {
      c.save(); c.translate(px, py); c.rotate(ang);
      c.beginPath(); c.roundRect(-s * 0.55, -s * 0.17, s * 1.1, s * 0.34, s * 0.12); c.fillStyle = vgrad(c, -s * 0.17, s * 0.17, [[0, '#b97c3e'], [1, '#7a4a21']]); c.fill(); trazo(c);
      c.beginPath(); c.ellipse(s * 0.55, 0, s * 0.08, s * 0.17, 0, 0, 7); c.fillStyle = '#e8c48a'; c.fill(); trazo(c, MARRON, lw * 0.8);
      c.beginPath(); c.ellipse(s * 0.55, 0, s * 0.035, s * 0.085, 0, 0, 7); trazo(c, '#a06a2d', lw * 0.6);
      c.restore();
    };
    tr(x, y, 0.05); tr(x + s * 0.1, y - s * 0.3, -0.04); tr(x - s * 0.05, y - s * 0.58, 0.02);
  }
  function persona(c, x, y, s, camisa, sombrero) { // pequeño trabajador
    c.beginPath(); c.ellipse(x, y, s * 0.35, s * 0.08, 0, 0, 7); c.fillStyle = 'rgba(0,0,0,.25)'; c.fill();
    c.beginPath(); c.roundRect(x - s * 0.22, y - s * 0.62, s * 0.44, s * 0.5, s * 0.12); c.fillStyle = camisa; c.fill(); trazo(c);
    c.beginPath(); c.rect(x - s * 0.18, y - s * 0.14, s * 0.13, s * 0.14); c.rect(x + s * 0.05, y - s * 0.14, s * 0.13, s * 0.14); c.fillStyle = '#5a3a1a'; c.fill(); trazo(c, MARRON, lw * 0.8);
    c.beginPath(); c.arc(x, y - s * 0.8, s * 0.24, 0, 7); c.fillStyle = '#ffd6a8'; c.fill(); trazo(c);
    c.beginPath(); c.ellipse(x, y - s * 0.95, s * 0.36, s * 0.09, 0, 0, 7); c.fillStyle = sombrero; c.fill(); trazo(c, MARRON, lw * 0.9);
    c.beginPath(); c.arc(x, y - s * 0.98, s * 0.19, Math.PI, 0); c.fill(); trazo(c, MARRON, lw * 0.9);
    c.fillStyle = MARRON; c.beginPath(); c.arc(x - s * 0.08, y - s * 0.8, s * 0.025, 0, 7); c.arc(x + s * 0.08, y - s * 0.8, s * 0.025, 0, 7); c.fill();
    c.beginPath(); c.arc(x, y - s * 0.74, s * 0.07, 0.2, Math.PI - 0.2); trazo(c, MARRON, lw * 0.7);
    c.beginPath(); c.moveTo(x + s * 0.2, y - s * 0.5); c.lineTo(x + s * 0.5, y - s * 0.95); trazo(c, '#7a4a21', lw * 1.6); // pala/hacha
    c.beginPath(); c.moveTo(x + s * 0.44, y - s * 1.0); c.lineTo(x + s * 0.66, y - s * 0.88); c.lineTo(x + s * 0.56, y - s * 0.76); c.closePath(); c.fillStyle = '#b8c0c8'; c.fill(); trazo(c, MARRON, lw * 0.9);
  }

  // ---------- castillo ----------
  function castillo(c, cx, by, u) {
    const L = lw * 1.3;
    const ladrillos = (x, y, ww, hh) => {
      c.save(); c.beginPath(); c.rect(x, y, ww, hh); c.clip();
      c.strokeStyle = 'rgba(120,88,50,.32)'; c.lineWidth = Math.max(1, u * 0.025);
      const bh = u * 0.24; let row = 0;
      for (let yy = y; yy < y + hh; yy += bh, row++) {
        c.beginPath(); c.moveTo(x, yy); c.lineTo(x + ww, yy); c.stroke();
        for (let xx = x + (row % 2 ? u * 0.22 : 0); xx < x + ww; xx += u * 0.44) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy + bh); c.stroke(); }
      }
      c.restore();
    };
    const muro = (x, y, ww, hh, almenas = true) => {
      if (almenas) {
        const n = Math.max(2, Math.round(ww / (u * 0.5))), sp = ww / n;
        for (let i = 0; i < n; i++) { c.beginPath(); c.rect(x + i * sp + sp * 0.12, y - u * 0.28, sp * 0.62, u * 0.32); c.fillStyle = hgrad(c, x, x + ww, [[0, '#f6ead0'], [1, '#cdb584']]); c.fill(); trazo(c, MARRON, L); }
      }
      c.beginPath(); c.rect(x, y, ww, hh);
      c.fillStyle = hgrad(c, x, x + ww, [[0, '#f6ead0'], [0.55, '#e6d3a8'], [1, '#c4aa78']]); c.fill(); trazo(c, MARRON, L);
      ladrillos(x, y, ww, hh);
      c.beginPath(); c.rect(x, y, ww, u * 0.12); c.fillStyle = 'rgba(0,0,0,.14)'; c.fill();
    };
    const ventana = (x, y, s = 1) => {
      c.beginPath(); c.moveTo(x - u * 0.15 * s, y + u * 0.36 * s); c.lineTo(x - u * 0.15 * s, y); c.arc(x, y, u * 0.15 * s, Math.PI, 0); c.lineTo(x + u * 0.15 * s, y + u * 0.36 * s); c.closePath();
      c.fillStyle = vgrad(c, y - u * 0.15, y + u * 0.36, [[0, '#fff3b0'], [1, '#ff9f43']]); c.fill(); trazo(c, MARRON, L * 0.9);
      c.beginPath(); c.moveTo(x, y - u * 0.15 * s); c.lineTo(x, y + u * 0.36 * s); c.moveTo(x - u * 0.15 * s, y + u * 0.12 * s); c.lineTo(x + u * 0.15 * s, y + u * 0.12 * s); trazo(c, MARRON, L * 0.6);
      c.beginPath(); c.rect(x - u * 0.2 * s, y + u * 0.36 * s, u * 0.4 * s, u * 0.06 * s); c.fillStyle = '#b79b6a'; c.fill(); trazo(c, MARRON, L * 0.7);
    };
    const techo = (x, ww, y, hh, c1, c2, bandera) => {
      const ax = x + ww / 2;
      c.beginPath(); c.moveTo(x - u * 0.2, y); c.lineTo(ax, y - hh); c.lineTo(x + ww + u * 0.2, y); c.closePath();
      c.fillStyle = hgrad(c, x, x + ww, [[0, c1], [0.5, c1], [0.5, c2], [1, c2]]); c.fill();
      c.save(); c.clip();
      c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = lw * 0.9;
      for (let i = 1; i < 7; i++) { const yy = y - i * hh / 7; for (let xx = x - u * 0.3; xx < x + ww + u * 0.3; xx += u * 0.26) { c.beginPath(); c.arc(xx + (i % 2 ? u * 0.13 : 0), yy, u * 0.13, 0.05, Math.PI - 0.05); c.stroke(); } }
      c.restore();
      c.beginPath(); c.moveTo(x - u * 0.2, y); c.lineTo(ax, y - hh); c.lineTo(x + ww + u * 0.2, y); c.closePath(); trazo(c, MARRON, L);
      c.beginPath(); c.moveTo(x - u * 0.2, y); c.lineTo(x + ww + u * 0.2, y); trazo(c, MARRON, L * 1.2);
      // asta
      c.beginPath(); c.moveTo(ax, y - hh); c.lineTo(ax, y - hh - u * 0.95); trazo(c, MARRON, L * 1.1);
      c.beginPath(); c.arc(ax, y - hh - u * 0.97, u * 0.06, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); trazo(c, MARRON, L * 0.7);
      if (bandera) anclas.push({ x: ax, y: y - hh - u * 0.9, len: u * 0.95, col: bandera });
    };
    // cimientos
    c.beginPath(); c.ellipse(cx, by + u * 0.05, u * 3.3, u * 0.42, 0, 0, 7); c.fillStyle = 'rgba(20,60,20,.35)'; c.fill();
    c.beginPath(); c.roundRect(cx - u * 2.7, by - u * 0.3, u * 5.4, u * 0.42, u * 0.1); c.fillStyle = vgrad(c, by - u * 0.3, by + u * 0.1, [[0, '#a3a8ad'], [1, '#6c737b']]); c.fill(); trazo(c, MARRON, L);
    // torres traseras, muro y torres
    muro(cx - u * 1.9, by - u * 2.0, u * 3.8, u * 1.75);
    muro(cx - u * 2.7, by - u * 3.3, u * 1.15, u * 3.0);
    muro(cx + u * 1.55, by - u * 3.3, u * 1.15, u * 3.0);
    techo(cx - u * 2.7, u * 1.15, by - u * 3.58, u * 1.55, '#ee5a4c', '#b8362b', '#ffd23f');
    techo(cx + u * 1.55, u * 1.15, by - u * 3.58, u * 1.55, '#ee5a4c', '#b8362b', '#ffd23f');
    // torre central
    muro(cx - u * 0.75, by - u * 4.6, u * 1.5, u * 4.35);
    techo(cx - u * 0.75, u * 1.5, by - u * 4.88, u * 1.95, '#4f95ea', '#2c62b8', '#ff5a7a');
    ventana(cx - u * 2.12, by - u * 2.6); ventana(cx + u * 2.12, by - u * 2.6);
    ventana(cx, by - u * 3.5, 1.1); ventana(cx - u * 1.35, by - u * 1.4, 0.85); ventana(cx + u * 1.35, by - u * 1.4, 0.85);
    // puerta
    const pw = u * 0.62, ph = u * 1.15;
    c.beginPath(); c.moveTo(cx - pw, by - u * 0.25); c.lineTo(cx - pw, by - ph); c.arc(cx, by - ph, pw, Math.PI, 0); c.lineTo(cx + pw, by - u * 0.25); c.closePath();
    c.fillStyle = hgrad(c, cx - pw, cx + pw, [[0, '#8a5a2b'], [0.5, '#a66f35'], [1, '#6b3f19']]); c.fill(); trazo(c, MARRON, L * 1.3);
    c.save(); c.clip();
    c.strokeStyle = 'rgba(40,20,5,.55)'; c.lineWidth = lw;
    for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(cx + i * pw / 3.2, by - u * 2); c.lineTo(cx + i * pw / 3.2, by); c.stroke(); }
    c.strokeStyle = '#3b3b44'; c.lineWidth = lw * 2;
    [0.45, 0.85].forEach((f) => { c.beginPath(); c.moveTo(cx - pw, by - u * f); c.lineTo(cx + pw, by - u * f); c.stroke(); });
    c.restore();
    c.beginPath(); c.arc(cx + pw * 0.45, by - u * 0.6, u * 0.05, 0, 7); c.fillStyle = '#ffd23f'; c.fill(); trazo(c, MARRON, lw * 0.6);
    // antorchas
    [-1, 1].forEach((d) => {
      const tx = cx + d * u * 1.05, ty = by - u * 0.95;
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx, ty + u * 0.4); trazo(c, '#5a3516', lw * 2);
      const g = c.createRadialGradient(tx, ty - u * 0.1, 0, tx, ty - u * 0.1, u * 0.7); g.addColorStop(0, 'rgba(255,200,80,.55)'); g.addColorStop(1, 'rgba(255,200,80,0)');
      c.fillStyle = g; c.beginPath(); c.arc(tx, ty - u * 0.1, u * 0.7, 0, 7); c.fill();
      c.beginPath(); c.moveTo(tx, ty - u * 0.3); c.quadraticCurveTo(tx + u * 0.15, ty - u * 0.1, tx, ty); c.quadraticCurveTo(tx - u * 0.15, ty - u * 0.1, tx, ty - u * 0.3); c.fillStyle = '#ff9f1c'; c.fill(); trazo(c, '#c2410c', lw * 0.7);
    });
  }

  function cabana(c, x, y, u) {
    c.beginPath(); c.ellipse(x, y + u * 0.02, u * 1.6, u * 0.25, 0, 0, 7); c.fillStyle = 'rgba(20,60,20,.3)'; c.fill();
    // chimenea
    c.beginPath(); c.rect(x + u * 0.45, y - u * 1.9, u * 0.32, u * 0.9); c.fillStyle = '#9aa1a8'; c.fill(); trazo(c);
    // paredes de tablones
    c.beginPath(); c.rect(x - u * 1.1, y - u * 1.05, u * 2.2, u * 1.05); c.fillStyle = hgrad(c, x - u * 1.1, x + u * 1.1, [[0, '#c28a4a'], [1, '#8a5a2b']]); c.fill(); trazo(c, MARRON, lw * 1.2);
    c.strokeStyle = 'rgba(60,30,8,.45)'; c.lineWidth = lw * 0.8;
    for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - u * 1.1, y - i * u * 0.21); c.lineTo(x + u * 1.1, y - i * u * 0.21); c.stroke(); }
    // techo
    c.beginPath(); c.moveTo(x - u * 1.35, y - u * 1.0); c.lineTo(x, y - u * 2.1); c.lineTo(x + u * 1.35, y - u * 1.0); c.closePath();
    c.fillStyle = hgrad(c, x - u * 1.3, x + u * 1.3, [[0, '#e0674f'], [0.5, '#e0674f'], [0.5, '#b2432f'], [1, '#b2432f']]); c.fill(); trazo(c, MARRON, lw * 1.2);
    c.save(); c.clip(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = lw * 0.8;
    for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(x - u * 1.4, y - u * 1.0 - i * u * 0.22); c.lineTo(x + u * 1.4, y - u * 1.0 - i * u * 0.22); c.stroke(); } c.restore();
    // puerta y ventana
    c.beginPath(); c.roundRect(x - u * 0.62, y - u * 0.78, u * 0.42, u * 0.78, [u * 0.2, u * 0.2, 0, 0]); c.fillStyle = '#6b3f19'; c.fill(); trazo(c, MARRON, lw);
    c.beginPath(); c.rect(x + u * 0.25, y - u * 0.8, u * 0.5, u * 0.42); c.fillStyle = vgrad(c, y - u * 0.8, y - u * 0.38, [[0, '#fff3b0'], [1, '#ffb347']]); c.fill(); trazo(c, MARRON, lw);
    c.beginPath(); c.moveTo(x + u * 0.5, y - u * 0.8); c.lineTo(x + u * 0.5, y - u * 0.38); c.moveTo(x + u * 0.25, y - u * 0.59); c.lineTo(x + u * 0.75, y - u * 0.59); trazo(c, MARRON, lw * 0.7);
    humo = { x: x + u * 0.61, y: y - u * 1.95, u: u * 0.55 };
  }

  // ---------- camino ----------
  let muestras = [];
  function calcularCamino(cx, by) {
    const P = [[cx, by], [cx - 0.06 * w, by + 0.1 * h], [cx + 0.07 * w, by + 0.22 * h], [cx - 0.02 * w, h * 1.06]];
    muestras = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80, m = 1 - t;
      const x = m * m * m * P[0][0] + 3 * m * m * t * P[1][0] + 3 * m * t * t * P[2][0] + t * t * t * P[3][0];
      const y = m * m * m * P[0][1] + 3 * m * m * t * P[1][1] + 3 * m * t * t * P[2][1] + t * t * t * P[3][1];
      muestras.push({ t, x, y, a: lerp(h * 0.035, h * 0.2, Math.pow(t, 1.25)) });
    }
    muestras.forEach((p, i) => { const q = muestras[Math.min(i + 1, 80)], o = muestras[Math.max(i - 1, 0)]; const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1; p.tx = dx / l; p.ty = dy / l; p.nx = -p.ty; p.ny = p.tx; });
  }
  const enY = (y) => muestras.reduce((b, p) => (Math.abs(p.y - y) < Math.abs(b.y - y) ? p : b), muestras[0]);
  const enRoad = (x, y, margen = 1.15) => { const p = enY(y); return Math.abs(x - p.x) < p.a * margen; };

  function dibujarCamino(c) {
    const izq = muestras.map((p) => [p.x + p.nx * p.a / 2, p.y + p.ny * p.a / 2]);
    const der = muestras.map((p) => [p.x - p.nx * p.a / 2, p.y - p.ny * p.a / 2]);
    const ruta = () => { c.beginPath(); izq.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); for (let i = der.length - 1; i >= 0; i--) c.lineTo(der[i][0], der[i][1]); c.closePath(); };
    // borde de tierra
    ruta(); c.lineWidth = lw * 5; c.strokeStyle = '#8a6a3a'; c.lineJoin = 'round'; c.stroke();
    ruta(); c.fillStyle = vgrad(c, h * 0.62, h, [[0, '#e8cc8c'], [1, '#c99655']]); c.fill();
    c.save(); ruta(); c.clip();
    const r = rng(11);
    // surcos
    [-0.22, 0.22].forEach((o) => { c.beginPath(); muestras.forEach((p, i) => { const x = p.x + p.nx * p.a * o, y = p.y + p.ny * p.a * o; i ? c.lineTo(x, y) : c.moveTo(x, y); }); trazo(c, 'rgba(120,80,30,.25)', lw * 2.5); });
    // adoquines
    for (let k = 0; k < 520; k++) {
      const p = muestras[Math.floor(Math.pow(r(), 0.85) * 80)], off = (r() - 0.5) * 0.9, sz = p.a * (0.05 + r() * 0.045);
      const x = p.x + p.nx * p.a * off, y = p.y + p.ny * p.a * off;
      c.beginPath(); c.ellipse(x, y, sz * 1.25, sz * 0.8, 0, 0, 7);
      c.fillStyle = ['#f3dfaa', '#d7b46f', '#bd9559', '#e7c98a'][Math.floor(r() * 4)]; c.fill(); trazo(c, 'rgba(100,60,20,.55)', lw * 0.55);
    }
    c.restore();
    ruta(); trazo(c, MARRON, lw * 1.3);
    // hierba en los bordes
    for (let k = 0; k < 90; k++) { const p = muestras[Math.floor(r() * 81)], lado = r() > 0.5 ? 1 : -1; mata(c, p.x + p.nx * lado * (p.a * 0.52 + r() * p.a * 0.06), p.y + p.ny * lado * p.a * 0.5, p.a * 0.12); }
  }

  function dibujarRioYPuente(c) {
    rioGrosor = h * 0.072;
    rioY = (x) => h * 0.855 + Math.sin(x / w * 3.2 + 0.8) * h * 0.018;
    const top = (x) => rioY(x) - rioGrosor / 2, bot = (x) => rioY(x) + rioGrosor / 2;
    c.beginPath(); for (let x = 0; x <= w + 6; x += 6) (x ? c.lineTo(x, top(x)) : c.moveTo(x, top(x)));
    for (let x = w + 6; x >= 0; x -= 6) c.lineTo(x, bot(x)); c.closePath();
    c.fillStyle = vgrad(c, h * 0.8, h * 0.93, [[0, '#7fdcff'], [0.5, '#37aef0'], [1, '#2377c9']]); c.fill();
    // orilla
    c.beginPath(); for (let x = 0; x <= w + 6; x += 6) (x ? c.lineTo(x, top(x)) : c.moveTo(x, top(x))); trazo(c, MARRON, lw * 1.3);
    c.beginPath(); for (let x = 0; x <= w + 6; x += 6) (x ? c.lineTo(x, top(x) - lw * 2.5) : c.moveTo(x, top(x) - lw * 2.5)); trazo(c, '#d8b26e', lw * 2);
    c.beginPath(); for (let x = 0; x <= w + 6; x += 6) (x ? c.lineTo(x, bot(x)) : c.moveTo(x, bot(x))); trazo(c, MARRON, lw * 1.3);
    // reflejos estáticos
    const r = rng(5); c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = lw;
    for (let i = 0; i < 30; i++) { const x = r() * w, y = rioY(x) + (r() - 0.5) * rioGrosor * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w * 0.012, y - h * 0.006, x + w * 0.024, y); c.stroke(); }
    // puente roto
    const a = muestras.findIndex((p) => p.y >= top(p.x) - h * 0.004), b = muestras.findIndex((p) => p.y >= bot(p.x) + h * 0.004);
    if (a < 0 || b < 0) return;
    const pa = muestras[a], pb = muestras[b];
    [-0.43, 0.43].forEach((o) => { c.beginPath(); c.moveTo(pa.x + pa.nx * pa.a * o, pa.y + pa.ny * pa.a * o); c.lineTo(pb.x + pb.nx * pb.a * o, pb.y + pb.ny * pb.a * o); trazo(c, MARRON, lw * 6); c.stroke(); trazo(c, '#8a5a2b', lw * 4); });
    const N = 8, falta = [3, 4];
    for (let i = 0; i <= N; i++) {
      const f = i / N, x = lerp(pa.x, pb.x, f), y = lerp(pa.y, pb.y, f), q = muestras[Math.round(lerp(a, b, f))], ww = q.a * 1.04, th = (pb.y - pa.y) / N * 0.78;
      if (falta.includes(i)) continue;
      const rota = i === 2 || i === 5, f0 = rota ? 0.55 : 1;
      const nx = q.nx, ny = q.ny, s = rota ? (i === 2 ? 1 : -1) : 0;
      const cxp = x + (rota ? nx * ww * (1 - f0) / 2 * s : 0), cyp = y + (rota ? ny * ww * (1 - f0) / 2 * s : 0);
      c.beginPath();
      c.moveTo(cxp + nx * ww * f0 / 2, cyp + ny * ww * f0 / 2 - th / 2); c.lineTo(cxp - nx * ww * f0 / 2, cyp - ny * ww * f0 / 2 - th / 2);
      c.lineTo(cxp - nx * ww * f0 / 2, cyp - ny * ww * f0 / 2 + th / 2); c.lineTo(cxp + nx * ww * f0 / 2, cyp + ny * ww * f0 / 2 + th / 2); c.closePath();
      c.fillStyle = i % 2 ? '#b9833f' : '#a66f35'; c.fill(); trazo(c, MARRON, lw * 1.1);
      c.beginPath(); c.moveTo(cxp + nx * ww * f0 / 2, cyp + ny * ww * f0 / 2 - th / 2 + lw * 1.5); c.lineTo(cxp - nx * ww * f0 / 2, cyp - ny * ww * f0 / 2 - th / 2 + lw * 1.5); trazo(c, 'rgba(255,230,170,.45)', lw * 0.8);
    }
    // postes
    [[pa, -1], [pa, 1], [pb, -1], [pb, 1]].forEach(([p, d]) => {
      const x = p.x + p.nx * d * p.a * 0.53, y = p.y + p.ny * d * p.a * 0.53;
      c.beginPath(); c.roundRect(x - h * 0.008, y - h * 0.05, h * 0.016, h * 0.06, h * 0.004); c.fillStyle = '#8a5a2b'; c.fill(); trazo(c, MARRON, lw);
    });
  }

  // ---------- construcción de capas ----------
  function construir() {
    anclas = []; humo = null;
    [back, ] = [null];
    const [cb, b] = capa(); const [cf, f] = capa(); back = cb; front = cf;
    // cielo
    b.fillStyle = vgrad(b, 0, h * 0.75, [[0, '#2e8ad8'], [0.55, '#7cc7f5'], [1, '#d9f2ff']]); b.fillRect(0, 0, w, h);
    const sx = w * 0.88, sy = h * 0.16, g = b.createRadialGradient(sx, sy, 0, sx, sy, h * 0.4);
    g.addColorStop(0, 'rgba(255,250,200,.95)'); g.addColorStop(0.25, 'rgba(255,240,170,.5)'); g.addColorStop(1, 'rgba(255,240,170,0)');
    b.fillStyle = g; b.fillRect(0, 0, w, h);
    b.beginPath(); b.arc(sx, sy, h * 0.065, 0, 7); b.fillStyle = vgrad(b, sy - h * 0.065, sy + h * 0.065, [[0, '#fff7b0'], [1, '#ffc93c']]); b.fill(); trazo(b, '#e59a00', lw * 1.3);
    montanas(b, h * 0.62, h * 0.34, 8, '#b9cdf2', '#d6e6fb', 7, true);
    montanas(b, h * 0.66, h * 0.24, 11, '#8fb1e6', '#c3dcf5', 21, true);
    // frente
    const yA = colina(f, h * 0.6, h * 0.025, 0.5, 4.5, '#7bd857', '#4cae42');
    // bosque en la colina lejana
    const r = rng(3);
    for (let x = -10; x < w; x += w * 0.018) { const yy = yA(x) + h * 0.012; arbol(f, x, yy, h * (0.06 + r() * 0.03), x | 0, r() > 0.55 ? 1 : 0); }
    const cx = w * 0.745, by = h * 0.665, u = h * 0.056;
    calcularCamino(cx, by);
    // montículo del castillo
    f.beginPath(); f.ellipse(cx, by + u * 0.2, u * 4.2, u * 0.9, 0, Math.PI, 0); f.closePath();
    f.fillStyle = vgrad(f, by - u, by + u, [[0, '#8be05f'], [1, '#52b343']]); f.fill(); trazo(f, MARRON, lw * 1.2);
    castillo(f, cx, by, u);
    const yB = colina(f, h * 0.715, h * 0.022, 2.1, 3.6, '#6fd04c', '#3d9a3a');
    // texturas en pradera
    const q = rng(8);
    dibujarCamino(f);
    dibujarRioYPuente(f);
    cabana(f, w * 0.585, h * 0.755, h * 0.05);
    // obstáculos en el camino
    const pr = muestras[34], pl = muestras[46];
    roca(f, pr.x - pr.a * 0.08, pr.y, pr.a * 0.16, 4); roca(f, pr.x + pr.a * 0.2, pr.y + pr.a * 0.04, pr.a * 0.1, 6, false);
    troncos(f, pl.x + pl.a * 0.62, pl.y + pl.a * 0.02, pl.a * 0.2);
    persona(f, pr.x - pr.a * 0.36, pr.y + pr.a * 0.1, pr.a * 0.2, '#3f7fe0', '#f2c94c');
    // decoración: tréboles/flores/matas fuera del camino y del río
    const libre = (x, y) => !enRoad(x, y, 1.2) && Math.abs(y - rioY(x)) > rioGrosor * 0.75 && y > yB(x) + h * 0.015;
    for (let i = 0; i < 190; i++) { const x = q() * w, y = h * (0.74 + q() * 0.26); if (libre(x, y)) mata(f, x, y, h * (0.012 + q() * 0.012)); }
    const cols = ['#ff6b8b', '#ffffff', '#ffb347', '#b69cff', '#ff5252'];
    for (let i = 0; i < 90; i++) { const x = q() * w, y = h * (0.74 + q() * 0.26); if (libre(x, y)) flor(f, x, y, h * (0.008 + q() * 0.006), cols[i % 5]); }
    // árboles y arbustos de primer plano
    arbol(f, w * 0.035, h * 1.0, h * 0.36, 1, 0); arbol(f, w * 0.135, h * 0.95, h * 0.24, 2, 1);
    arbusto(f, w * 0.27, h * 0.96, h * 0.1, 3); arbusto(f, w * 0.46, h * 0.99, h * 0.09, 5);
    arbol(f, w * 0.975, h * 1.0, h * 0.3, 6, 0); arbol(f, w * 0.935, h * 0.8, h * 0.18, 4, 1); arbusto(f, w * 0.64, h * 0.93, h * 0.08, 9);
    arbol(f, w * 0.43, h * 0.8, h * 0.13, 8, 0); arbusto(f, w * 0.88, h * 0.98, h * 0.09, 12);
    // viñeta
    const v = f.createRadialGradient(w / 2, h / 2, h * 0.5, w / 2, h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,20,60,.32)');
    f.fillStyle = v; f.fillRect(0, 0, w, h);
    // postes de banderas: ya dibujados; las banderas se animan
  }

  function ajustar() {
    dpr = Math.min(window.devicePixelRatio || 1, Math.min(innerWidth, innerHeight) < 600 ? 1.5 : 2);
    w = canvas.clientWidth; h = canvas.clientHeight; lw = Math.max(1.5, h * 0.0042);
    canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    construir();
  }
  addEventListener('resize', ajustar); ajustar();

  // ---------- animación ----------
  function nube(c, x, y, s, seed) {
    const r = rng(seed), rr = h * 0.04 * s, bl = [];
    for (let i = 0; i < 5; i++) bl.push([i * rr * 0.85, -Math.sin(i / 4 * Math.PI) * rr * 0.7 + r() * rr * 0.2, rr * (0.7 + Math.sin(i / 4 * Math.PI) * 0.5)]);
    c.save(); c.globalAlpha = 0.97;
    bl.forEach(([dx, dy, r2]) => { c.beginPath(); c.arc(x + dx, y + dy, r2, 0, 7); c.fillStyle = vgrad(c, y - rr * 1.5, y + rr, [[0, '#ffffff'], [0.6, '#f1f9ff'], [1, '#bcdcf3']]); c.fill(); });
    c.beginPath(); c.ellipse(x + rr * 1.7, y + rr * 0.55, rr * 2.1, rr * 0.35, 0, 0, 7); c.fillStyle = '#c6e1f5'; c.fill();
    c.restore();
  }
  function bandera(c, a, t) {
    c.beginPath(); const top = [], bot = [];
    for (let k = 0; k <= 8; k++) { const f = k / 8, px = a.x + a.len * f, py = a.y + Math.sin(t * 5 - f * 4) * a.len * 0.09 * f; top.push([px, py]); bot.push([px, py + a.len * 0.3 * (1 - f * 0.85)]); }
    top.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); for (let i = bot.length - 1; i >= 0; i--) c.lineTo(bot[i][0], bot[i][1]); c.closePath();
    c.fillStyle = a.col; c.fill(); trazo(c, MARRON, lw);
  }

  function dibujar(t) {
    ctx.drawImage(back, 0, 0, w, h);
    // rayos de sol
    ctx.save(); ctx.translate(w * 0.88, h * 0.16); ctx.rotate(t * 0.04);
    for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(h * 0.9, -h * 0.07); ctx.lineTo(h * 0.9, h * 0.07); ctx.closePath(); ctx.fillStyle = 'rgba(255,248,200,.07)'; ctx.fill(); }
    ctx.restore();
    nubes.forEach((n) => { const x = ((n.x + t * n.v * 0.006) % 1.35) * (w * 1.1) - w * 0.2; nube(ctx, x, n.y * h, n.s, n.seed); });
    ctx.drawImage(front, 0, 0, w, h);
    { const g = ctx.createLinearGradient(0, h * 0.93, 0, h); g.addColorStop(0, 'rgba(63,162,45,0)'); g.addColorStop(1, '#3fa22d'); ctx.fillStyle = g; ctx.fillRect(0, h * 0.93, w, h * 0.07); } // se funde con el fondo de la página (franja inferior de la PWA)
    // reflejos del río
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = lw; ctx.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const x = ((i * 0.071 + t * 0.012) % 1.1 - 0.05) * w, y = rioY(x) + Math.sin(i * 7) * rioGrosor * 0.3; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w * 0.01, y - h * 0.005, x + w * 0.02, y); ctx.stroke(); }
    anclas.forEach((a) => bandera(ctx, a, t));
    if (humo) for (let i = 0; i < 6; i++) { const p = (t * 0.22 + i / 6) % 1, x = humo.x + Math.sin(p * 6 + i) * humo.u * 0.4 + p * humo.u * 1.8, y = humo.y - p * humo.u * 5.5, r = humo.u * (0.45 + p * 1.1); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = `rgba(255,255,255,${(1 - p) * 0.7})`; ctx.fill(); }
    // aves
    ctx.strokeStyle = '#3a2b4a'; ctx.lineWidth = lw * 1.1;
    for (let i = 0; i < 4; i++) { const x = (((t * 0.02 + i * 0.27) % 1.2) - 0.1) * w, y = h * (0.13 + i * 0.045) + Math.sin(t * 2 + i) * h * 0.01, s = h * 0.016, fl = Math.sin(t * 9 + i * 2) * s * 0.6; ctx.beginPath(); ctx.moveTo(x - s, y - fl); ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.5 + fl * 0.3, x, y); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.5 + fl * 0.3, x + s, y - fl); ctx.stroke(); }
  }

  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activo = true;
  let ultimoF = 0;
  function bucle(ms) { if (!activo) return; requestAnimationFrame(bucle); if (ms - ultimoF < 30) return; ultimoF = ms; dibujar(reducir ? 2 : ms / 1000); } // ~30 fps: suficiente para el fondo y más ligero
  requestAnimationFrame(bucle);
  return { parar() { activo = false; canvas.width = canvas.height = 1; /* libera memoria mientras se juega */ }, reanudar() { if (!activo) { activo = true; ajustar(); requestAnimationFrame(bucle); } } };
}
