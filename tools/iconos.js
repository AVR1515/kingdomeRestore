// Genera los iconos PNG a partir de icon.svg (requiere Playwright). El icono llena todo el cuadro y el castillo queda dentro de la zona segura de los iconos maskable.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(), dir = path.resolve(__dirname, '../assets/icons'), svg = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(dir, 'icon.svg')).toString('base64');
  const hacer = async (size, salida, margen) => {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<body style="margin:0;background:${margen ? '#3a8fd0' : 'transparent'};display:grid;place-items:center;width:${size}px;height:${size}px"><img src="${svg}" style="width:${Math.round(size * (margen ? 0.78 : 1))}px;height:${Math.round(size * (margen ? 0.78 : 1))}px"></body>`);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(dir, salida), omitBackground: !margen }); await p.close();
  };
  await hacer(192, 'icon-192.png', false); await hacer(512, 'icon-512.png', false); await hacer(180, 'icon-180.png', false);
  await hacer(192, 'icon-maskable-192.png', false); await hacer(512, 'icon-maskable-512.png', false); // el icono ya llena todo el cuadro y su contenido cae dentro de la zona segura
  await b.close();
})();
