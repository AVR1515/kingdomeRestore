# Traspaso para retomar el proyecto (humano o IA)

Estado: **v1.30.0**, publicado en `main` → https://avr1515.github.io/kingdomerestore/
Juego original «Kingdom Restore» (gestión de tiempo y recursos, género «My Kingdom for the Princess»; **todo el arte, niveles y música son propios: no copiar assets de otros juegos**). Solo español, un jugador, offline, PWA. El usuario lo prueba en un iPad (PWA instalada) y envía capturas; responde siempre **en español**.

## Reglas de trabajo
- JS ES modules + Canvas 2D, **sin build ni dependencias**. Probar en local: `python3 -m http.server 8080`.
- Publicar = subir `main`; el workflow `.github/workflows/pages.yml` ejecuta `node tools/verificar.mjs` y despliega.
- **Cada publicación sube la versión en `src/version.js` Y en `service-worker.js`** (`const VERSION='vX.Y.Z'`); deben coincidir o falla. Sin esto el iPad no se actualiza (el usuario debe cerrar y reabrir la PWA).
- Antes de publicar: `TV=3 node tools/probar.js <carpeta> 1180 820 h 1.2 2.4 3.2 4.6 5.4 5.9` (bot que gana niveles; debe decir «errores: ninguno») y `node tools/verificar.mjs` («Todo correcto para publicar.»). Requiere Playwright.
- Revisión visual: `node tools/captura_nivel.js '#jugar=3.2' [zoom|no] salida.png` y mirar la imagen. Al usuario le importa mucho el aspecto: **sin líneas/contornos duros, caminos claros fundidos con el pasto, objetos con volumen y sombra suave, nada que choque**.
- Git: rama de desarrollo `claude/intelligent-archimedes-nvzxk5` y fast-forward a `main`. No crear PR salvo que se pida.

## Mapa del código (`src/`)
| Archivo | Contenido |
|---|---|
| `main.js`, `menus.js`, `styles.css` | Menú, mapa de niveles (serpentín), ventanas, tienda, logros, ajustes |
| `juego.js` | Bucle, cámara, trabajadores, capa dinámica (árboles animados, agua, humo, ambiente) |
| `render.js` | Clase `Mundo`: genera el terreno (suelo, río, caminos, mesetas), coloca edificios/huertos/árboles. Capas estáticas en caché + objetos ordenados por `y` (`items.push({y,f})`) |
| `arte.js` | **Todo el arte procedural** (en unidades de casilla): `arbol`, `pino`, `pinoNieve`, `arbusto`, `follaje`, `roca`, `casa`, `castillo`, `molino`, `pozo`, `granja`, `aserradero`, `cantera`, `mina`, `huerto3d`, `valla`, `puenteLargo`, `dibujarEdificio` |
| `niveles.js`, `mapas.js` | Definición de niveles; `mapas.js` es generado por `node tools/generar.mjs` (49 mapas precalculados) |
| `escena.js`, `final.js` | Escenas de historia y final |
| `audio.js` | Música medieval y efectos sintetizados (secuenciador WebAudio) |
| `editor.js`, `perfil.js`, `ajustes.js`, `hud.js`, `util.js` | Editor de niveles, progreso/logros, opciones, HUD, utilidades |

## Conceptos clave que causaron errores
- Mapas 30×18, `PAD=2`. Los **árboles (`this.arboles`) se dibujan en la capa dinámica, siempre por encima de los edificios estáticos**; por eso se evitan por **exclusión geométrica** (`copaChoca` en `dibujarBosque`), no por orden de dibujo.
- `Mundo.apartar(e)` desplaza casas/molino/pozo a una posición válida; cualquier cálculo de colisión debe usar las posiciones **ya apartadas** (`_edV`). `Mundo.vis(e)` da el espacio visual real (aserradero, cantera y mina ocupan más que su huella lógica).
- Huertos: un solo modelo `huerto3d` (variante nieve). Jardines de casas (`_jardines`) y parcela de la granja (`parcelas`) se colocan comprobando colisión con edificios, caminos, agua y entre sí.
- `dibujarEdificio` pinta en lienzo aparte con sombra de contacto y luz cálida; la extrusión lateral solo se aplica al castillo.

## Historial resumido
v1.16–1.17 mecánicas de la guía Gamezebo · v1.18/1.21 música medieval · v1.19 final y accesibilidad · v1.20 props por región · v1.22 río/caminos sin líneas, degradados continuos · v1.23–1.24 huertos 3D y granja · v1.24.1 fin de colisiones árbol/edificio/huerto · v1.25 aserradero, cantera y mina nuevos · v1.26 árboles con follaje de hojas, arbustos, castillo · v1.27 puentes, vallas y pinos de nieve.

## Pendiente / ideas
- **Afinar dificultad** jugando de verdad (diferido hasta que el usuario juegue; no tocar antes).
- Más pulido visual si el usuario lo pide: casas (variedad de tejados), molino, pozo, rocas, caminos de piedra, trabajadores y animales.
- Posible ajuste: densidad/tamaño de bosque (tras v1.26 los árboles son algo más pequeños), cantidad de nieve en pinos (v1.27).
- Pendiente de comprobación en dispositivo real: todo lo visual de las últimas versiones solo se verificó en capturas de escritorio.
