// Captura un nivel (escritorio 1180x820 @2x) para revisar el arte.
// Uso: node tools/captura_nivel.js '#jugar=3.2' [zoom|no] <salida.png>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(raiz, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }), r.end(d))); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/${process.argv[2] || '#jugar=1.1'}`); await p.waitForTimeout(1000);
  await p.evaluate((zoom) => { const j = window.__juego; j.empezar(); document.getElementById('overlay').hidden = true; j.guia = false;
    if (zoom) { j.cam.z = 2.4; const c = j.mapa.castillo; j.cam.x = j.canvas.clientWidth / 2 - (c.x + 2) * j.T * 2.4; j.cam.y = j.canvas.clientHeight / 2 - (c.y + 2) * j.T * 2.4; j.limitar(); }
    for (let i = 0; i < 10; i++) j.tick(0.05); }, process.argv[3] === 'zoom');
  await p.waitForTimeout(300); await p.screenshot({ path: process.argv[4] || 'captura.png' }); await b.close(); srv.close(); });
