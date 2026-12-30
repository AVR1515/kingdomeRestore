# Kingdom Restore

Juego de gestión de recursos y tiempo en español, estilo cartoon, para navegador (PWA). Un jugador, 100 % offline, alojado en GitHub Pages.

- **Retomar el proyecto: [HANDOFF.md](HANDOFF.md)** · Hoja de ruta: [ROADMAP.md](ROADMAP.md) · Diseño: [docs/DISENO.md](docs/DISENO.md)
- Es un juego original (arte, niveles y música propios), inspirado en el género.

## Qué incluye
- 50 niveles en 5 regiones (primavera, otoño, nieve, crepúsculo, ceniza) con obstáculos propios por región.
- Cámara con zoom y arrastre, árboles que se mueven, ambiente animado, sonido y música sintetizados.
- Taller de mejoras con monedas, 16 logros, estadísticas, respaldo de partida (exportar/importar).
- Editor de niveles integrado (pintar, validar y jugar; compartir por código).
- Modos: relajado, contrarreloj, desafío del día, nivel por código y el minijuego «Lluvia de oro».
- Accesibilidad (texto grande, reducir movimiento) y calidad gráfica adaptativa.

## Probar en local
    python3 -m http.server 8080   # y abrir http://localhost:8080

## Publicar (GitHub Pages)
1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions** (una sola vez).
2. Sube los cambios a `main`: el workflow `.github/workflows/pages.yml` verifica (`node tools/verificar.mjs`), prepara `dist/` solo con lo necesario y publica en `https://<usuario>.github.io/<repositorio>/`.
3. Antes de cada publicación sube la versión en `src/version.js` **y** en `service-worker.js` (si no coinciden, el workflow falla). Así los jugadores reciben la actualización.

## PWA
- Instalable (manifest con iconos `any` y `maskable`, `display: standalone`, rutas relativas, funciona en subdirectorios de Pages).
- 100 % offline tras la primera visita (service worker con caché versionada y actualización automática).
- iOS: Compartir → «Añadir a pantalla de inicio». Android/Chrome: botón «Instalar» del menú o del navegador.

## Herramientas
`node tools/probar.js <carpeta> <ancho> <alto> <prefijo> <niveles...>` (un bot juega los niveles y comprueba que se pueden ganar) · `node tools/vistas.js`, `node tools/menus.js`, `node tools/hoja.js` (capturas) · `node tools/iconos.js` (iconos PNG) · `node tools/captura_nivel.js '#jugar=3.2' [zoom] salida.png` (captura de un nivel) · `node tools/verificar.mjs` (comprobaciones de publicación). Requieren Playwright.
