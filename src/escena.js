// Escena de portada dibujada con Canvas 2D (estilo cartoon, sin imágenes externas).
export function iniciarEscena(canvas) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1;
  const nubes = Array.from({ length: 6 }, (_, i) => ({ x: i / 6, y: 0.08 + (i % 3) * 0.09, s: 0.7 + (i % 4) * 0.2, v: 0.004 + i * 0.0008 }));

  function ajustar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener('resize', ajustar); ajustar();

  const contorno = (c = '#5a3516', g = Math.max(2, h * 0.006)) => { ctx.lineWidth = g; ctx.strokeStyle = c; ctx.lineJoin = 'round'; ctx.stroke(); };

  function nube(x, y, s) {
    const r = h * 0.045 * s;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7); ctx.arc(x + r * 1.1, y - r * 0.5, r * 1.2, 0, 7); ctx.arc(x + r * 2.3, y, r, 0, 7);
    ctx.fillStyle = '#fff'; ctx.fill();
  }
  function colina(base, amp, fase, color) {
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, base + Math.sin(x / w * 5 + fase) * amp);
    ctx.lineTo(w, h); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); contorno();
  }
  function castillo(cx, by, u) {
    ctx.fillStyle = '#e8d9b8';
    const torre = (x, ancho, alto, techo) => {
      ctx.beginPath(); ctx.rect(x, by - alto, ancho, alto); ctx.fill(); contorno();
      ctx.beginPath(); ctx.moveTo(x - u * 0.15, by - alto); ctx.lineTo(x + ancho / 2, by - alto - u * 1.2); ctx.lineTo(x + ancho + u * 0.15, by - alto); ctx.closePath();
      ctx.fillStyle = techo; ctx.fill(); contorno(); ctx.fillStyle = '#e8d9b8';
    };
    torre(cx - u * 1.9, u * 0.9, u * 2.2, '#d9483b');
    torre(cx + u * 1.0, u * 0.9, u * 2.2, '#d9483b');
    ctx.beginPath(); ctx.rect(cx - u * 1.1, by - u * 1.7, u * 2.2, u * 1.7); ctx.fill(); contorno();
    torre(cx - u * 0.45, u * 0.9, u * 2.9, '#3b7dd9');
    ctx.beginPath(); ctx.arc(cx, by, u * 0.45, Math.PI, 0); ctx.fillStyle = '#7a4a21'; ctx.fill(); contorno();
    ctx.fillStyle = '#8fd3ff';
    [[-1.65, 1.4], [1.25, 1.4], [-0.15, 2.2]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(cx + u * dx + u * 0.22, by - u * dy, u * 0.16, 0, 7); ctx.fill(); contorno(); });
  }
  function camino(t) {
    // camino sinuoso desde abajo hacia el castillo
    const cx = w * 0.74, top = h * 0.64;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.015, top);
    ctx.bezierCurveTo(w * 0.6, h * 0.72, w * 0.95, h * 0.82, w * 0.8, h);
    ctx.lineTo(w * 0.55, h);
    ctx.bezierCurveTo(w * 0.8, h * 0.84, w * 0.62, h * 0.74, cx + w * 0.015, top);
    ctx.closePath(); ctx.fillStyle = '#d8b26e'; ctx.fill(); contorno();
    // piedras sueltas (a reparar)
    ctx.fillStyle = '#9aa0a6';
    [[0.72, 0.8], [0.68, 0.9], [0.745, 0.72]].forEach(([px, py], i) => {
      ctx.beginPath(); ctx.ellipse(w * px, h * py, h * 0.025, h * 0.018, 0, 0, 7); ctx.fill(); contorno();
    });
  }
  function arbol(x, y, s) {
    ctx.beginPath(); ctx.rect(x - s * 0.1, y - s * 0.5, s * 0.2, s * 0.5); ctx.fillStyle = '#8a5a2b'; ctx.fill(); contorno();
    ctx.beginPath(); ctx.arc(x, y - s * 0.85, s * 0.5, 0, 7); ctx.fillStyle = '#3fae49'; ctx.fill(); contorno();
  }

  function dibujar(t) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a95d8'); g.addColorStop(0.7, '#a9e0ff'); g.addColorStop(1, '#d6f1ff');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // sol
    ctx.beginPath(); ctx.arc(w * 0.85, h * 0.18, h * 0.07, 0, 7); ctx.fillStyle = '#ffe066'; ctx.fill(); contorno('#e0a800');
    nubes.forEach((n) => { const x = ((n.x + t * n.v * 0.05) % 1.3) * w - w * 0.15; nube(x, n.y * h, n.s); });
    colina(h * 0.58, h * 0.03, 0, '#6cc04a');
    castillo(w * 0.74, h * 0.66, h * 0.08);
    colina(h * 0.72, h * 0.035, 2, '#52b043');
    camino(t);
    arbol(w * 0.04, h * 0.95, h * 0.2); arbol(w * 0.47, h * 0.78, h * 0.12);
    arbol(w * 0.95, h * 0.88, h * 0.2); arbol(w * 0.9, h * 0.7, h * 0.12);
  }

  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function bucle(ms) { dibujar(reducir ? 0 : ms / 1000); requestAnimationFrame(bucle); }
  requestAnimationFrame(bucle);
}
