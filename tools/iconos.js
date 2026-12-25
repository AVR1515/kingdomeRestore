const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const svg = 'file://' + path.resolve(__dirname, '../assets/icons/icon.svg');
  for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.goto(svg); await p.screenshot({ path: path.resolve(__dirname, `../assets/icons/icon-${s}.png`) }); }
  await b.close();
})();
