# WP4.15-V.14.04 — Laboratorio World3D optativo

**Fecha:** 2026-12-12  
**Estado:** `PASS` para prototipo QA; no promueve un render de producción 3D  
**HEAD de entrada:** `940662c`

## Alcance implementado

Se añadió a Art Lab una escena Phaser `World3D` activada sólo en `/art-lab?world3d=1` y montada al
pulsar el control. Usa un plano, seis cajas de contexto/ayuntamiento, luz ambiental, direccional y dos
puntuales. La cámara responde a arrastre, rueda y cuatro botones. La ficha muestra renderer, mallas,
luces, draw calls y memoria RGBA8 aproximada del render target (640×360); no presenta esa estimación
como memoria GPU total.

El Ayuntamiento es geometría proxy declarada en pantalla, no asset aprobado. La escena no lee ni
escribe `GameState`, snapshots ni comandos. No se convierte en selector de estilo ni reemplaza la
ciudad 2.5D. Si falta WebGL, ofrece un fallback hacia el catálogo visual 2.5D.

## Verificación

- `pnpm typecheck`: PASS.
- `pnpm build`: PASS; bundle principal 3,245.92 kB / 791.76 kB gzip. Persiste el aviso de chunk >500
  kB.
- `pnpm smoke:art-lab`: PASS. Confirma la escena WebGL, 7 mallas/2 luces, draw calls observados,
  acercamiento de cámara, tres ciclos de apertura/cierre con igual número de mundos creados y
  destruidos, y fallback al simular ausencia de WebGL. También conserva los checks de Art Lab:
  17 edificios, 22 personajes, 8 estados de comparación y 60 sprites densos.
- Captura local revisada: `artifacts/v14-world3d-lab.png` (ignorada por Git). Se ve el bloque proxy y
  el terreno; no se interpreta como aceptación artística de escala/materiales.
- La escena sólo se crea a demanda. Cada desmontaje llama `game.destroy(true)`; las tres iteraciones
  no dejaron canvas o conteo de recursos desbalanceado.

## Límites y siguiente parada

El smoke confirma contrato técnico y ciclo de vida, no compatibilidad visual con un modelo real, GPU
dedicada, rendimiento de hardware de usuario ni aceptación artística humana. El renderer observado
en Chromium es WebKit WebGL de entorno headless. V14.05 debe conectar el prototipo a una geometría o
asset representativo existente sin modificar la simulación y documentar la comparación contra el
render 2.5D.

`firebase-debug.log` queda fuera del commit. No se autoriza aquí promover el prototipo a gameplay.
