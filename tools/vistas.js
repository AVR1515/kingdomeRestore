// Capturas de vistas: node tools/vistas.js <salida> <ancho> <alto> <prefijo>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), out = process.argv[2], ancho = +process.argv[3], alto = +process.argv[4], pre = process.argv[5];
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(raiz, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }), r.end(d))); }).listen(0, async () => {
  const b = await chromium.launch(), base = `http://localhost:${srv.address().port}/`;
  const nueva = async (h) => { const p = await b.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(base + h); await p.waitForTimeout(1200); return p; };
  let p = await nueva(''); await p.screenshot({ path: path.join(out, pre + '-menu.png') }); await p.click('#btn-jugar'); await p.waitForTimeout(600); await p.screenshot({ path: path.join(out, pre + '-mapa.png') }); await p.close();
  for (const [id, seg] of [['1.1', 14], ['1.7', 22], ['1.9', 22]]) {
    p = await nueva('#jugar=' + id);
    await p.evaluate((seg) => { const j = window.__juego; j.empezar(); document.getElementById('overlay').hidden = true; const prio = (o) => (['camino_roto', 'puente_roto'].includes(o.tipo) ? 0 : 1);
      for (let it = 0; it < seg * 20; it++) { if (it % 4 === 0 && j.trabajadores.some((w) => w.estado === 'libre')) {
        const obs = j.mapa.obstaculos.filter((o) => o.estado === 'activo' && !o.tarea && Object.entries(j.coste(o)).every(([k, v]) => j.rec[k] >= v) && j.libreAlguna({ tipo: 'obstaculo', obj: o }) && j.metasDe({ tipo: 'obstaculo', obj: o }).size);
        const pilas = j.mapa.pilas.filter((q) => !q.tarea && j.libreAlguna({ tipo: 'pila', obj: q }));
        obs.sort((a, b) => prio(a) - prio(b)); if (obs.length && j.rec.comida > 1) j.asignar(obs[0], 'obstaculo'); else if (pilas.length) j.asignar(pilas[0], 'pila'); } j.tick(0.05); } }, seg);
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `${pre}-juego-${id}.png`) }); await p.close();
  }
  await b.close(); srv.close();
});
