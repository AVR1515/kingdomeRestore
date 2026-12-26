// Hoja de arte: node tools/hoja.js <png>
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), tipos = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, r) => { const f = path.join(raiz, q.url.split('?')[0] === '/' ? 'tools/hoja.html' : q.url.split('?')[0]); fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'text/html' }), r.end(d))); }).listen(0, async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 800 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForTimeout(800); await p.screenshot({ path: process.argv[2] }); await b.close(); srv.close(); });
