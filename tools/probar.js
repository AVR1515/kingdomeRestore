// Prueba automática: juega el nivel 1.1 y toma capturas. node tools/probar.js <salida>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), out = process.argv[2] || '/tmp';
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(raiz, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }), r.end(d))); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +(process.argv[3]||1180), height: +(process.argv[4]||820) }, deviceScaleFactor: 2 }), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`http://localhost:${srv.address().port}/#jugar`); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(out, process.argv[5]||'juego-inicio.png') });
  // jugar con la API: clic en objetivos por orden y avanzar el tiempo
  const orden = [['arbol', 4, 12], ['piedra', 9, 15], ['piedra', 10, 15], ['madera', 5, 9], ['madera', 5, 7], ['camino_roto', 8, 10], ['puente_roto', 13, 9], ['puente_roto', 14, 9],
    ['oro', 10, 6], ['oro', 12, 15], ['comida', 18, 13], ['oro', 18, 11], ['camino_roto', 20, 9], ['arbol', 22, 5], ['oro', 26, 7], ['roca', 20, 14], ['piedra', 22, 14], ['camino_roto', 24, 4], ['roca', 26, 4], ['oro', 24, 14]];
  const estado = await p.evaluate(async (orden) => {
    const { nodo } = await import('/src/niveles.js'); const j = window.__juego, esperar = (ms) => new Promise((r) => setTimeout(r, ms)); const log = [];
    for (const [k, x, y] of orden) {
      for (let i = 0; i < 400 && j.estado === 'jugando'; i++) {
        const o = j.mapa.obstaculos.find((o) => o.x === x && o.y === y && o.estado === 'activo') || j.mapa.pilas.find((q) => q.x === x && q.y === y);
        if (!o) break; if (!o.tarea) { j.alTocar({ preventDefault() {}, clientX: j.ox + (nodo(x, y)[0] + 2) * j.T, clientY: j.oy + (nodo(x, y)[1] + 2) * j.T }); }
        for (let s = 0; s < 10; s++) j.tick(0.05); if (i === 60 && x === 13) await esperar(10);
      }
      log.push(k + '@' + x + ',' + y + ' res=' + JSON.stringify(j.rec) + ' t=' + Math.round(j.restante));
      if (j.estado !== 'jugando') break;
    }
    return { estado: j.estado, log, puntos: j.puntos, obj: j.listaObjetivos() };
  }, orden);
  console.log(JSON.stringify(estado, null, 1)); console.log('errores:', errs.length ? errs : 'ninguno');
  await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, (process.argv[5]||'juego-inicio.png').replace('inicio','final')) });
  await b.close(); srv.close();
});
