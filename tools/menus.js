// Capturas de menús: node tools/menus.js <salida> <ancho> <alto> <prefijo>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), out = process.argv[2], ancho = +process.argv[3], alto = +process.argv[4], pre = process.argv[5];
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(raiz, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }), r.end(d))); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1.5 }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CON', m.text()));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(out, pre + '-menu.png') });
  await p.evaluate(() => { localStorage.setItem('kingdomrestore.perfil', JSON.stringify({ monedas: 340, mejoras: { botas: 2, reloj: 1, mochila: 0, recarga: 0, equipo: 0 }, stats: { niveles: 12, caminos: 30, puentes: 9, oro: 120, obstaculos: 70, partidas: 15 }, logros: { primer: 1, caminos: 1, oro: 1 } })); const pr = {}; for (let i = 1; i <= 10; i++) pr['1.' + i] = { estrellas: 1 + (i % 3), puntos: 1000 }; pr['2.1'] = { estrellas: 2 }; localStorage.setItem('kingdomrestore.progreso', JSON.stringify(pr)); });
  await p.reload(); await p.waitForTimeout(800);
  for (const [id, nombre] of [['btn-taller', 'taller'], ['btn-logros', 'logros'], ['btn-modos', 'modos'], ['btn-ajustes', 'ajustes']]) { await p.click('#' + id); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `${pre}-${nombre}.png`) }); await p.click('#m-cerrar'); }
  await p.click('#btn-jugar'); await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, pre + '-mapa.png') });
  await b.close(); srv.close(); });
