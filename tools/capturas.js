// Genera capturas del juego: node tools/capturas.js <salida-dir>
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), out = process.argv[2] || '/tmp';
const tipos = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.webmanifest':'application/manifest+json' };
const srv = http.createServer((q, r) => {
  const f = path.join(raiz, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0]);
  fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }), r.end(d)));
}).listen(0, async () => {
  const url = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch();
  for (const [nombre, vp, extra] of [['tablet', { width: 1180, height: 820 }, {}], ['telefono', { width: 844, height: 390 }, { isMobile: true, hasTouch: true }]]) {
    const c = await b.newContext({ viewport: vp, deviceScaleFactor: 2, ...extra });
    const p = await c.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(url); await p.waitForTimeout(800);
    await p.screenshot({ path: path.join(out, `portada-${nombre}.png`) });
    console.log(nombre, 'errores:', errs.length ? errs : 'ninguno');
    await c.close();
  }
  await b.close(); srv.close();
});
