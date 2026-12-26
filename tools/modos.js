const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), out = process.argv[2];
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(raiz, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }), r.end(d))); }).listen(0, async () => {
  const b = await chromium.launch(), base = `http://localhost:${srv.address().port}/`; const errs = [];
  const nueva = async (h) => { const p = await b.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1.5 }); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(base + h); await p.waitForTimeout(1000); return p; };
  let p = await nueva('#jugar=3.3'); await p.evaluate(() => { const j = window.__juego; j.empezar(); document.getElementById('overlay').hidden = true; for (let i = 0; i < 300; i++) j.tick(0.05); }); await p.waitForTimeout(300); await p.screenshot({ path: out + '/o-3.3.png' }); await p.close();
  p = await nueva('#jugar=2.2'); await p.evaluate(() => { const j = window.__juego; j.empezar(); document.getElementById('overlay').hidden = true; for (let i = 0; i < 200; i++) j.tick(0.05); }); await p.screenshot({ path: out + '/o-2.2.png' }); await p.close();
  p = await nueva('#jugar=1.2&modo=relajado'); const r = await p.evaluate(() => { const j = window.__juego; j.empezar(); for (let i = 0; i < 2000; i++) j.tick(0.05); return [j.modo, j.estado, Math.round(j.usado)]; }); console.log('relajado', r); await p.screenshot({ path: out + '/o-relajado.png' }); await p.close();
  p = await nueva(''); await p.click('#btn-modos'); await p.click('button[data-modo=diario]'); await p.waitForTimeout(900); console.log('diario', await p.evaluate(() => [window.__juego.def.id, window.__juego.def.tema])); await p.screenshot({ path: out + '/o-diario.png' });
  await p.close(); p = await nueva(''); await p.click('#btn-modos'); await p.click('button[data-modo=minijuego]'); await p.waitForTimeout(3000); await p.screenshot({ path: out + '/o-mini.png' });
  console.log('errores', errs); await b.close(); srv.close(); });
