# Documento de diseño (borrador, Fase 0)

## Reglas base
- Mapa en cuadrícula; el camino tiene tramos bloqueados por obstáculos.
- Trabajadores: tocar un destino → caminan, trabajan, vuelven. Máx. 2–4 según nivel/mejoras.
- Recursos: comida, madera, piedra, oro. Casi toda acción cuesta comida.
- Obstáculos: tronco (madera), roca (piedra), puente roto (madera+piedra), animal (oro/comida), escombros.
- Edificios: granja, aserradero, cantera, mina, cabaña de trabajadores; mejorables.
- Objetivos por nivel: reparar tramos, reunir recursos, quitar obstáculos, recoger objetos.
- Bonus (barra que se carga): velocidad, costo a la mitad, trabajador extra, producción x2, artefactos mágicos.
- Estrellas: bronce/plata/oro por tiempo restante.
- Eventos sorpresa (bonus), minijuegos entre regiones.

## Técnico
JS ES modules + Canvas 2D, rutas relativas, service worker con caché versionada (`VERSION` en `service-worker.js`), niveles en JSON, guardado local.

## Regiones previstas
1 Praderas · 2 Bosque · 3 Montañas · 4 Islas · 5 Reinos del cielo.
