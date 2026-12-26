// Genera los niveles 1.2 ... 5.10 y los guarda en src/mapas.js (ejecutar: node tools/generar.mjs)
// tools/semillas.json: {"2.5": 1} cambia la semilla de los niveles que el bot de pruebas no logre ganar.
import { generarTodos, resolver } from '../src/niveles.js';
import { writeFileSync, readFileSync, existsSync } from 'fs';
const aj = existsSync(new URL('./semillas.json', import.meta.url)) ? JSON.parse(readFileSync(new URL('./semillas.json', import.meta.url))) : {};
const L = generarTodos(aj); L.forEach((n) => { if (!resolver(n)) throw new Error('Insoluble: ' + n.id); });
writeFileSync(new URL('../src/mapas.js', import.meta.url), 'export default ' + JSON.stringify(L) + ';\n');
console.log(L.length + ' niveles escritos');
