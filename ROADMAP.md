# Roadmap — Reino por la Princesa (clon moderno PWA de *My Kingdom for the Princess*)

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
| Online | Como Pages no tiene backend: **Firebase** o **Supabase** (plan gratuito) llamados desde el navegador para cuentas, sincronización y rankings. Fase opcional; el juego funciona 100 % offline sin esto |
| Pruebas | Pruebas de lógica con Node (`node --test`), Playwright para E2E, Lighthouse PWA |
| Arte/Audio | **Originales** (no se copian assets del original). Nombre propio |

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
- Niveles bonus/minijuegos, logros, modos extra (contrarreloj, "sin límite").
- Balance con datos de partidas de prueba.
- **Hecho cuando**: ≈60 niveles jugables de principio a fin.

### Fase 6 — Online (3 semanas)
- Cuentas (Firebase/Supabase, sin servidor propio), sincronización de progreso entre dispositivos.
- Rankings y tiempos por nivel, logros en nube.
- Editor de niveles + compartir niveles de la comunidad.
- **Hecho cuando**: empiezo en el teléfono y continúo en la tablet.

### Fase 7 — Pulido, calidad y lanzamiento (2 semanas)
- Rendimiento (gama baja), accesibilidad (daltonismo, tamaño, sonido), i18n (ES/EN).
- Pruebas E2E, Lighthouse PWA ≥ 90, pruebas en iOS Safari y Android Chrome.
- Analítica ligera opcional, página de instalación, versión 1.0.

### Fase 8 — Extensión continua
- Nuevos paquetes de niveles/regiones, eventos semanales, temas visuales, mod/editor ampliado.

**Total estimado**: ~5–6 meses a ritmo de una persona; con Claude Code, el MVP jugable (Fases 0–3 + región 1) es razonable en pocas semanas.

## 4. Riesgos
- **Propiedad intelectual**: reutilizar arte/sonido/nombre original no es posible; haremos un juego "inspirado en" con identidad propia.
- **Balance de niveles**: requiere muchas pruebas; el editor y las métricas ayudan.
- **iOS PWA**: limitaciones de audio/almacenamiento en Safari; se prueba pronto (Fase 0).

## 5. Preguntas para ti
1. **Nombre** del juego y ¿tono/estilo gráfico? (cartoon colorido como el original, pixel art, otro)
2. **Idioma**: ¿Español, Inglés o ambos?
3. ¿Qué entrega del original te gusta más (1, 2, 3 o 4)? Tomo esa como base de mecánicas.
4. **Online** significa para ti: ¿solo sincronizar progreso/ranking, o también multijugador/niveles compartidos?
5. ¿Tienes capturas o recuerdos concretos del original (edificios, bonus, personajes) que quieras conservar?
6. ¿Te sirve Firebase/Supabase (gratis) para la parte online?

## Fuentes
- [Gamezebo – reseña](https://www.gamezebo.com/reviews/my-kingdom-for-the-princess-review/) · [reseña de la 3.ª](https://www.gamezebo.com/reviews/my-kingdom-for-the-princess-iii-review/)
- [Casual Game Guides – walkthroughs](https://casualgameguides.com/walkthroughs/my-kingdom-for-the-princess)
- [Gamezebo – walkthrough 2](https://www.gamezebo.com/walkthroughs/my-kingdom-for-the-princess-2-walkthrough/)
- [MobyGames](https://mobygames.com/game/42228/my-kingdom-for-the-princess)
- [148Apps – reseña iOS](https://www.148apps.com/reviews/kingdom-princess-review) · [Android Headlines](https://www.androidheadlines.com/2012/10/featured-game-review-my-kingdom-for-the-princess.html)
- [App Store – versión HD](https://apps.apple.com/us/app/id377182568)
