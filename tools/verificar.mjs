// Comprobaciones previas a publicar: archivos del service worker, iconos del manifest, versiones y rutas relativas.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); let fallos = 0;
const mal = (m) => { console.error('✗', m); fallos++; }, bien = (m) => console.log('✓', m);
const sw = fs.readFileSync(path.join(raiz, 'service-worker.js'), 'utf8'), ver = fs.readFileSync(path.join(raiz, 'src/version.js'), 'utf8');
const vSw = /VERSION = 'v([^']+)'/.exec(sw)?.[1], vJs = /VERSION\s*=\s*'([^']+)'/.exec(ver)?.[1];
vSw && vSw === vJs ? bien(`versión ${vJs} coincide en service-worker.js y src/version.js`) : mal(`versiones distintas: sw=${vSw} version.js=${vJs}`);
const lista = [...sw.slice(sw.indexOf('ARCHIVOS = ['), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './');
lista.forEach((f) => { if (!fs.existsSync(path.join(raiz, f))) mal('falta en disco: ' + f); }); bien(`${lista.length} archivos precacheados comprobados`);
const man = JSON.parse(fs.readFileSync(path.join(raiz, 'manifest.webmanifest'), 'utf8'));
man.icons.forEach((i) => { if (!fs.existsSync(path.join(raiz, i.src))) mal('icono del manifest inexistente: ' + i.src); else if (!lista.includes(i.src)) mal('icono sin precachear: ' + i.src); });
['name', 'short_name', 'start_url', 'scope', 'display', 'icons', 'id'].forEach((k) => { if (!man[k]) mal('manifest sin ' + k); });
if (!man.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512')) mal('falta icono maskable 512');
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
[...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]).forEach((u) => { if (u.startsWith('/') || /^https?:/.test(u)) mal('ruta no relativa en index.html: ' + u); else if (!u.startsWith('data:') && !fs.existsSync(path.join(raiz, u))) mal('recurso inexistente en index.html: ' + u); });
for (const f of fs.readdirSync(path.join(raiz, 'src')).filter((f) => f.endsWith('.js'))) { const t = fs.readFileSync(path.join(raiz, 'src', f), 'utf8'); [...t.matchAll(/from\s+'([^']+)'/g)].forEach((m) => { if (!m[1].startsWith('.')) mal(`${f}: import no relativo ${m[1]}`); else if (!fs.existsSync(path.join(raiz, 'src', m[1]))) mal(`${f}: import inexistente ${m[1]}`); }); }
fallos ? (console.error(`\n${fallos} problema(s)`), process.exit(1)) : console.log('\nTodo correcto para publicar.');
