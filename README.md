# Kingdom Restore

Juego de gestión de recursos y tiempo en español, estilo cartoon, para navegador (PWA). Un jugador, 100 % offline, alojado en GitHub Pages.

- Hoja de ruta: [ROADMAP.md](ROADMAP.md) · Diseño: [docs/DISENO.md](docs/DISENO.md)
- Es un juego original (arte, niveles y música propios), inspirado en el género.

## Qué incluye (v0.7)
- 50 niveles en 5 regiones (primavera, otoño, nieve, crepúsculo, ceniza) con obstáculos propios por región.
- Cámara con zoom y arrastre, árboles que se mueven, ambiente animado, sonido y música sintetizados.
- Taller de mejoras con monedas, 16 logros, estadísticas, respaldo de partida (exportar/importar).
- Editor de niveles integrado (pintar, validar y jugar; compartir por código).
- Modos: relajado, contrarreloj, desafío del día, nivel por código y el minijuego «Lluvia de oro».
- Accesibilidad (texto grande, reducir movimiento) y calidad gráfica adaptativa.

## Probar en local
    python3 -m http.server 8080   # y abrir http://localhost:8080

## Publicar
Settings → Pages → Source: **GitHub Actions**. El workflow `.github/workflows/pages.yml` publica al subir a `main`.

## Herramientas
`node tools/probar.js <carpeta> <ancho> <alto> <prefijo> <niveles...>` (un bot juega los niveles y comprueba que se pueden ganar) · `node tools/vistas.js`, `node tools/menus.js`, `node tools/hoja.js` (capturas) · `node tools/iconos.js` (iconos PNG). Requieren Playwright.
