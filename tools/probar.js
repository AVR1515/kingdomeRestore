// Prueba automática: un bot juega niveles y toma capturas. node tools/probar.js <salida> [ancho alto prefijo niveles...]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.resolve(__dirname, '..'), out = process.argv[2] || '/tmp', ancho = +(process.argv[3] || 1180), alto = +(process.argv[4] || 820), pre = process.argv[5] || 'n';
const niveles = process.argv.slice(6).length ? process.argv.slice(6) : ['1.1'];
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(raiz, u === '/' ? 'index.html' : u);
  fs.readFile(f, (e, d) => e ? (r.writeHead(404), r.end()) : (r.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' }), r.end(d))); }).listen(0, async () => {
  const b = await chromium.launch(); let fallos = 0;
  for (const id of niveles) {
    const p = await b.newPage({ viewport: { width: ancho, height: alto }, deviceScaleFactor: 1.5 }), errs = [];
    if (process.env.TV) await p.addInitScript((v) => { globalThis.__TV = v; }, +process.env.TV);
    p.on('pageerror', (e) => errs.push(e.message + ' @ ' + String(e.stack || '').split('\n').slice(1, 3).join('|').replace(/http:\/\/localhost:\d+\//g, ''))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(`http://localhost:${srv.address().port}/#jugar=${id}`); await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(out, `${pre}-${id}-intro.png`) });
    const r = await p.evaluate(async () => {
      const { nodo } = await import('/src/niveles.js'); const j = window.__juego; j.empezar();
      const costeOk = (o) => Object.entries(j.coste(o)).every(([k, v]) => j.rec[k] >= v + ((o.tipo === 'edificio_roto' && k === 'comida') ? 2 : 0) + (o.tipo === 'mejora_casa' && k !== 'comida' ? 5 : 0));
      const alcanza = (t) => j.libreAlguna(t) && j.metasDe(t).size > 0;
      for (let it = 0; it < 40000 && j.estado === 'jugando'; it++) {
        if (j.plagas.length && it % 40 === 0) { j.plagas[0].vidas = 0; j.matarPlaga(j.plagas[0]); } // el bot tarda un poco en ahuyentar cada murciélago
        if (it % 4 === 0 && j.trabajadores.some((w) => w.estado === 'libre')) {
          const obs = j.mapa.obstaculos.filter((o) => o.estado === 'activo' && !o.tarea && costeOk(o) && alcanza({ tipo: 'obstaculo', obj: o }));
          const pilas = j.mapa.pilas.filter((q) => !q.tarea && alcanza({ tipo: 'pila', obj: q }));
          const prio = (o) => (o.tipo === 'mejora_casa' ? -2 : o.tipo === 'edificio_roto' ? -1 : ['camino_roto', 'puente_roto'].includes(o.tipo) ? 0 : 1);
          obs.sort((a, b) => prio(a) - prio(b));
          if (obs.length && (j.rec.comida > 1 || !pilas.some((q) => q.tipo === 'comida'))) j.asignar(obs[0], 'obstaculo'); else if (pilas.length) { const pc = pilas.filter((q) => q.tipo === 'comida'), po = pilas.filter((q) => q.tipo === 'oro'); j.asignar(pilas.find((q) => q.tipo === 'flor') || (j.rec.comida < 3 && pc.length ? pc[0] : (po.length && j.rec.comida >= 3 ? po[0] : pilas[0])), 'pila'); }
          ['vel', 'pico', 'renovar', 'extra'].forEach((k) => { if (j.bonus[k].carga >= 1) j.usarBonus(k); });
        }
        j.tick(0.05);
      }
      return { estado: j.estado, restante: Math.round(j.restante), tiempo: j.def.tiempo, puntos: j.puntos, dbg: true ? JSON.stringify({ rec: j.rec, trab: j.trabajadores.map((w) => w.estado + (w.tarea ? ':' + w.tarea.obj.tipo : '')).join(','), t: Math.round(j.usado), act: j.mapa.obstaculos.filter((o) => o.estado === 'activo').map((o) => o.tipo + (o.tarea ? '*' : '') + ':' + (j.libreAlguna({ tipo: 'obstaculo', obj: o }) ? 'ok' : 'X')), pilas: j.mapa.pilas.map((q) => q.tipo + q.n), prod: j.mapa.productores.map((q) => q.tipo + (q.reparado ? '+' : '-')) }) : '', obj: j.listaObjetivos().map((o) => o.hecho + '/' + o.total) };
    });
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `${pre}-${id}-fin.png`) });
    if (r.estado !== 'ganado') fallos++;
    console.log(id, r.estado, `sobran ${r.restante}s de ${r.tiempo}`, r.obj.join(' '), process.env.DBG ? r.dbg : '', 'errores:', errs.length ? errs.slice(0, 3) : 'ninguno');
    await p.close();
  }
  await b.close(); srv.close(); process.exit(fallos ? 1 : 0);
});
