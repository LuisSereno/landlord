# Encargo autocontenido — Integración UI ilustrada Landlord v1

Objetivo: **mejorar la identidad visual del HUD real** usando el paquete `Landlord_ArtDirection_Kit_v1`, preservando todas las acciones y datos autoritativos existentes. El entregable es un HUD verificable con iconografía y personajes reales (SVG/PNG) **no** una captura conceptual.

## Premisas

- Capturas facilitadas: día/noche 1366×768 y 1920×1080, obra, minimapa y gobierno. Manifest adjunto.
- Las capturas son de una rama local del usuario que puede no coincidir con `main`/`develop` publicados. **Verifica tu HEAD, la rama y el working tree; no sobrescribas modificaciones sin relación.**
- `develop` consultada contiene `apps/web/src/ui/icons.tsx`, `game-hud.tsx`, `hubs.tsx`, `panels.tsx` y `styles.css`, con prueba de paridad del registro de SVG. Se debe revalidar en la rama objetivo.
- Lo que hay en `demo/index.html` sólo guía el tratamiento visual. No copiar sus datos, nombres/acciones ni el wallpaper al juego real.

## Tareas por orden

1. Medir baseline visual con capturas reales a **1366×768 y 1920×1080**, día y noche, en obra, edificio terminado, gobierno y vista ciudad. Archivar ancho útil del mapa y colisiones entre paneles. No modificar simulación.
2. Importar únicamente recursos con fondo alfa real: `assets/icons/svg/*.svg`, y `assets/characters/*.png`/`portraits`. Versionar manifiesto de procedencia. No utilizar láminas compuestas como sprites para HTML ni falsificar vectores desde un PNG.
3. Crear un componente ilustrativo de imagen aislado (`IllustratedIcon`, `CharacterPortrait`) con fallback seguro y tamaños controlados. **Preservar `UiIcon` actual**, que comparte serialización Phaser; no romper `UiIconName` ni `icon-parity.fixture.json` por cambiar decoración de las cabeceras.
4. Rediseñar la navegación superior usando emblemas de `ciudad`, `propiedades`, `construccion`, `gobierno`, `finanzas` y `cartera` de 32–40 px. No exponer `operaciones` salvo que exista una ruta funcional y la proyección tenga capacidad real. Mantener nombres y focus visible.
5. Rediseñar los inspectores contextualizados: encabezados con icono de 48–64 px, ficha clara, objetivo/estado, barra de progreso con número, acción principal destacada y otra secundaria discreta. Mostrar personaje sólo si encaja semánticamente (obra/jefa_obra, municipio/alcalde, finanzas/banquera, etc.); debe ser decorativo, con texto accesible fuera de la imagen.
6. Conservar el selector 3×3 conectado a `SetObservedDistrict`, alimentándolo **solo** de datos reales. Mejorar estilo de mosaico, rol urbano y selección. No introducir falsos mapas o estadísticas basados en la demo. Verificar selección por teclado y reflejo en Phaser.
7. Minimizar superposiciones: panel derecho <=360px a 1366px, paneles secundarios plegables, onboarding no oculto permanentemente, capas de mapa compactas. Mantener mapa visible, selección y overlays funcionales.
8. Aplicar tokens de estilo del paquete, priorizando legibilidad: no transformar todos los paneles en azul oscuro por pasar a noche; el mapa sí puede oscurecerse. Contraste de texto, estados disabled reales y 44px objetivo táctil cuando proceda.
9. Verificar typecheck, lint sobre ficheros alterados, build, pruebas de `ui/icons`, paridad de iconos, browser smoke de Phaser y pruebas de flujo comprar → obra → edificio terminado → gobierno. Registrar errores previos por separado; no declararlos reparados sin pruebas.
10. Capturar imágenes con datos reales y mismos encuadres antes/después, día/noche y ambas resoluciones. Comprobar solapes, truncamientos, errores de consola, interacciones y rendimiento del render. Informe final con lista de cambios, pruebas, incidencias y deuda, sin afirmar GO si falta evidencia.

## Reglas de aceptación

- No hay iconos rotos, imágenes con fondo opaco, HUD ilegible por contraste ni sprites del personaje cubriendo controles.
- El SVG se usa como recurso ilustrado; los iconos técnicos pequeños siguen su ruta original.
- Las acciones de negocio funcionan como antes, el mapa sigue siendo Phaser y los datos proceden de `ViewProjection`.
- Las ocho ilustraciones de personajes son opcionales/contextuales, no nuevas identidades en el motor.
- El nuevo HUD mejora de forma visible la comparación de capturas a 1366×768 y 1920×1080.
- Commit solo con cambios de esta tarea; no modificar archivos sin relación ni promocionar assets 3D.

## Acceso rápido al diseño

- `previews/iconos-45.png` y `previews/personajes-8.png`: catálogo real de los ficheros suministrados.
- `previews/demo-dia-1366x768.png` y `previews/demo-noche-1920x1080.png`: ejemplo visual QA de composición.
- `demo/index.html`: prototipo navegable no integrado. 
- `integration/IllustratedAssets.tsx` y `integration/design-tokens.css`: punto de partida opcional.
