# Roadmap — Kingdom Restore (versión moderna PWA inspirada en *My Kingdom for the Princess*)

**Decisiones del proyecto**: nombre *Kingdom Restore* · estilo cartoon colorido · solo español · un jugador, sin online · alojado en GitHub Pages (sin presupuesto) · mecánicas = lo mejor de las 4 entregas.

## 1. Qué es el juego original (resumen de la investigación)

Serie de juegos de **gestión de tiempo/recursos** (Absolutist/Alawar, 2009–2014; PC, iPad/iPhone, Android). Hay 4 entregas; cada una amplía mecánicas.

**Bucle central**
- Un príncipe debe reconstruir el camino para que llegue la carroza/princesa. El nivel se gana cumpliendo **objetivos** antes del límite de tiempo (para estrellas/medalla: oro/plata/bronce).
- Se controlan **trabajadores** (siervos) tocando un destino: caminan, ejecutan la tarea y vuelven.
- **Recursos**: comida (la consumen casi todas las acciones), madera, piedra/oro (varía por entrega). Se recogen del mapa o se producen en edificios (granja, aserradero, mina…).
- **Obstáculos** que solo se quitan con un recurso/herramienta concretos: puentes rotos, troncos, rocas grandes, escombros, animales salvajes que hay que ahuyentar, etc.
- **Objetivos típicos**: reparar puentes, juntar X recursos, quitar rocas, ahuyentar animales, rescatar cristales/flores/artefactos, llegar a la casilla final.
- **Bonificaciones (power-ups)**: se cargan con una barra con el tiempo y cambian por nivel — trabajadores más rápidos, costo de quitar obstáculos a la mitad, producción mayor, trabajador extra. Conviene usarlas apenas se cargan.
- **Estructura**: ~10 niveles por región, +niveles bonus/minijuegos; la 3.ª entrega tiene 60 niveles en 5 etapas; la 4.ª transcurre en 5 reinos del cielo. Historia con viñetas entre regiones.
- **Móvil**: la versión iPad/Android es el mismo juego táctil: toque = ir/hacer, zoom y desplazamiento del mapa, barra superior con recursos y objetivos, botones de bonus abajo/lateral. (Reseñas: 4/5 en Gamezebo y Android Headlines.)

> Limitación: la web no ofrece mapas ni tablas de balance exactas de los niveles. Los **niveles los diseñaremos nosotros** con las mismas reglas. No hay información reciente (2025–26) de las versiones móviles; para ver cómo se ve hoy, lo ideal es que me pases capturas/video.

## 2. Decisiones técnicas (100 % compatible con GitHub Pages)

Regla: **solo archivos estáticos, sin paso de compilación obligatorio y sin servidor propio.** El repo se publica tal cual en GitHub Pages.

| Tema | Decisión |
|---|---|
| Lenguaje | **JavaScript moderno (ES modules)** + JSDoc para tipos; sin TypeScript, sin Vite, sin PixiJS |
| Render | **Canvas 2D** nativo (suficiente para un juego de cuadrícula 2D a 60 fps en móvil); UI en HTML/CSS |
| Estructura | `index.html`, `/src/*.js`, `/levels/*.json`, `/assets`; rutas **relativas** (Pages sirve en `/nombre-repo/`) |
| PWA | `manifest.webmanifest` + `service-worker.js` (cache offline), instalable en tablet/teléfono; HTTPS lo da Pages |
| Despliegue | GitHub Pages desde la rama principal (o GitHub Actions si luego quieres compilar algo) |
| Entrada | Pointer Events (táctil + ratón), pinch-zoom/pan |
| Niveles | JSON editable + editor de niveles en el navegador |
| Guardado | `localStorage`/IndexedDB; exportar/importar progreso como archivo |
| Online | **Descartado.** Juego 100 % offline y de un jugador |
| Pruebas | Pruebas de lógica con Node (`node --test`), Playwright para E2E, Lighthouse PWA |
| Arte/Audio | **Originales**, estilo cartoon colorido (no se copian assets del original) |
| Idioma | Solo español (textos en un archivo aparte para poder traducir luego) |

## 3. Fases

### Fase 0 — Fundamentos (1 semana)
- Repo con estructura estática, lint, despliegue en GitHub Pages.
- PWA vacía instalable en tablet/teléfono (verificar instalación real).
- Documento de diseño (GDD) con reglas fijadas.
- **Hecho cuando**: una página "hola mundo" se instala y abre offline.

### Fase 1 — Motor del juego (2–3 semanas)
- Mapa en cuadrícula/grafo de caminos, cámara (zoom/pan), render de tiles.
- Trabajadores: pathfinding (A*), cola de tareas, estados (caminar, trabajar, idle).
- Sistema de recursos (comida, madera, piedra, oro), costos por acción, almacén.
- Reloj de nivel, pausa, velocidad.
- **Hecho cuando**: puedo mandar un trabajador a recoger madera y aparece en el contador.

### Fase 2 — Mecánicas de nivel (2–3 semanas)
- Obstáculos y requisitos (puente, tronco, roca, escombro, animal).
- Edificios productores (granja, aserradero, mina) y mejoras.
- Objetivos configurables + condición de victoria/derrota + estrellas (oro/plata/bronce).
- Bonificaciones con barra de carga (velocidad, mitad de costo, trabajador extra, más producción).
- Eventos: recursos que se regeneran, animales, clima/desastres.
- **Hecho cuando**: un nivel completo se puede ganar y perder con reglas correctas.

### Fase 3 — Interfaz y móvil (2 semanas)
- HUD (recursos, objetivos, cronómetro, bonus), menús, selector de nivel/mapa del reino.
- Controles táctiles pulidos, diseño responsivo (teléfono/tablet/escritorio), safe-areas.
- Pantalla de victoria con estrellas, tutorial guiado en los primeros niveles.
- **Hecho cuando**: se juega cómodamente con el pulgar en un teléfono.

### Fase 4 — Contenido, parte 1 (3–4 semanas)
- Arte original (tiles, personajes, edificios), animaciones, partículas.
- Música y efectos (originales / licencia libre).
- Historia (viñetas) + **Región 1 (10 niveles)** + curva de dificultad + balance.
- **Hecho cuando**: una persona nueva termina la región 1 sin ayuda.

### Fase 5 — Contenido completo (6–8 semanas)
- Regiones 2–5 (≈50 niveles) con mecánicas nuevas por región (animales, hielo, cielo, etc.).
- Niveles bonus/minijuegos, logros, (los modos de juego van en la Fase 8).
- Balance con datos de partidas de prueba.
- **Hecho cuando**: ≈60 niveles jugables de principio a fin.

### Fase 6 — Progresión y extras de un jugador (2–3 semanas)
- Tablas de récords locales por nivel (mejor tiempo, estrellas), logros y misiones.
- Tienda/mejoras con monedas ganadas, estadísticas del jugador.
- Exportar/importar partida (archivo) como respaldo.
- Editor de niveles en el navegador para crear niveles propios.
- **Hecho cuando**: hay metas a largo plazo y puedo respaldar mi progreso.

### Fase 7 — Pulido, calidad y lanzamiento (2 semanas)
- Rendimiento (gama baja), accesibilidad (daltonismo, tamaño de texto, sonido).
- Pruebas E2E, Lighthouse PWA ≥ 90, pruebas en iOS Safari y Android Chrome.
- Página de instalación, versión 1.0 en GitHub Pages.

### Fase 8 (futura) — Modos de juego
- Modos inspirados en el original y sus entregas: contrarreloj, sin límite de tiempo/relajado, desafíos diarios locales, minijuegos, modo supervivencia.
- Nuevos paquetes de niveles/regiones, temas visuales.

**Total estimado**: ~5–6 meses a ritmo de una persona; con Claude Code, el MVP jugable (Fases 0–3 + región 1) es razonable en pocas semanas.

## 4. Riesgos
- **Propiedad intelectual**: reutilizar arte/sonido/nombre original no es posible; haremos un juego "inspirado en" con identidad propia.
- **Balance de niveles**: requiere muchas pruebas; el editor y las métricas ayudan.
- **iOS PWA**: limitaciones de audio/almacenamiento en Safari; se prueba pronto (Fase 0).

## 5. Pendiente
- Referencias visuales: las busco en internet (capturas y videos del original) para guiar el estilo; si hace falta algo concreto te aviso.
- Qué mecánicas de cada entrega entran: lo definimos en el documento de diseño de la Fase 0.

## Fuentes
- [Gamezebo – reseña](https://www.gamezebo.com/reviews/my-kingdom-for-the-princess-review/) · [reseña de la 3.ª](https://www.gamezebo.com/reviews/my-kingdom-for-the-princess-iii-review/)
- [Casual Game Guides – walkthroughs](https://casualgameguides.com/walkthroughs/my-kingdom-for-the-princess)
- [Gamezebo – walkthrough 2](https://www.gamezebo.com/walkthroughs/my-kingdom-for-the-princess-2-walkthrough/)
- [MobyGames](https://mobygames.com/game/42228/my-kingdom-for-the-princess)
- [148Apps – reseña iOS](https://www.148apps.com/reviews/kingdom-princess-review) · [Android Headlines](https://www.androidheadlines.com/2012/10/featured-game-review-my-kingdom-for-the-princess.html)
- [App Store – versión HD](https://apps.apple.com/us/app/id377182568)

## Estado actual (v0.4.0)
- Hecho: motor de juego, cámara con zoom/arrastre, tarjeta de inicio, sonido sintetizado, efectos ambientales (humo, banderas, hojas, nieve), HUD con marcos, mapa de niveles, 10 niveles generados y verificados con bot (primavera, otoño, nieve).
- Siguiente: más regiones, logros, minijuegos, modos de juego (fase futura), más pulido gráfico de rocas, troncos y puentes.

## Estado v0.6.0
- Hecho: 3 regiones × 10 niveles (30) con obstáculos nuevos (maleza, barricada, hielo), taller de mejoras con monedas, 14 logros, estadísticas, exportar/importar partida, modos (relajado, contrarreloj, desafío del día), minijuego "Lluvia de oro", ayuda, sombras de árboles y de nubes, rayos de luz.
- Pendiente: Regiones 4–5, tutorial guiado interactivo, accesibilidad (daltonismo/tamaño de texto), editor de niveles, pruebas en dispositivos reales, más pulido gráfico.

## Estado v0.7.0
- Hecho además: Regiones 4 (Valle Encantado) y 5 (Reino de Ceniza) → 50 niveles, historia en viñetas, tutorial con aro guía, accesibilidad (texto grande, reducir movimiento), calidad gráfica adaptativa.
- Pendiente: editor de niveles, pruebas en dispositivos reales, más pulido gráfico.

## Estado v1.0.0 (completado)
- Fases 0–8 implementadas: motor, interfaz, 50 niveles en 5 regiones, historia, tutorial, taller, logros, estadísticas, respaldo, editor de niveles, modos (relajado, contrarreloj, diario, código, minijuego), accesibilidad y calidad adaptativa.
- Verificación: bot automático gana los 50 niveles; el editor valida y juega niveles propios.
- Futuro: más regiones y mecánicas (animales, hielo deslizante), música compuesta, pruebas en dispositivos reales y ajuste de dificultad con jugadores.

## Cambios recientes (v1.1 – v1.6)
- Puentes continuos, mesetas con acantilado, campos con cercas, castillo nuevo.
- Agua vectorial (ríos de ancho variable, lagos y mares), 49 niveles precalculados en `src/mapas.js` (`node tools/generar.mjs`).
- Colores vivos, caminos de tierra irregulares, tres estilos de casa, aserradero, cantera y mina rediseñados.
- Trabajadores con variantes; patos, peces, nenúfares y rocas con espuma en el agua.

## Cambios v1.16 – v1.27
Ver `HANDOFF.md` (historial, mapa del código y pendientes). Resumen: mecánicas de la guía, música medieval, final, accesibilidad, mapa y menús rediseñados, terreno sin líneas, huertos 3D, colisiones resueltas, edificios de producción nuevos, árboles/puentes/vallas/pinos de nieve rehechos.
