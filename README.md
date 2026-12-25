# Kingdom Restore

Juego de gestión de recursos y tiempo en español, estilo cartoon, para navegador (PWA). Un jugador, 100 % offline, alojado en GitHub Pages.

- Hoja de ruta: [ROADMAP.md](ROADMAP.md) · Diseño: [docs/DISENO.md](docs/DISENO.md)
- Es un juego original (arte, niveles y música propios), inspirado en el género.

## Probar en local
    python3 -m http.server 8080   # y abrir http://localhost:8080

## Publicar
Settings → Pages → Source: **GitHub Actions**. El workflow `.github/workflows/pages.yml` publica al subir a `main`.

## Herramientas
`node tools/capturas.js <carpeta>` (capturas, requiere Playwright) · `node tools/iconos.js` (iconos PNG).
