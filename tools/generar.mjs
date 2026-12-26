// Genera los niveles 1.2 ... 5.10 y los guarda en src/mapas.js (ejecutar: node tools/generar.mjs)
import { generarTodos, resolver } from '../src/niveles.js';
import { writeFileSync } from 'fs';
const L = generarTodos(); L.forEach((n) => { if (!resolver(n)) throw new Error('Insoluble: ' + n.id); });
writeFileSync(new URL('../src/mapas.js', import.meta.url), 'export default ' + JSON.stringify(L) + ';\n');
console.log(L.length + ' niveles escritos');
