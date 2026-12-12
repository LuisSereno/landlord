# V14.11 — Remediación de lint

**Estado: BLOCKED/PARCIAL.** `pnpm lint` pasa para las fuentes del proyecto, pero no se declaran
resueltos los 13 errores de scripts locales ignorados por Git.

## Baseline y grupos corregidos

`pnpm lint` al inicio informó 63 errores en 20 archivos. Los grupos de fuente versionada quedaron
corregidos en seis commits separados:

| Grupo | Archivos | Errores iniciales | Commit | Verificación |
|---|---:|---:|---|---|
| variables sin uso (fixture QA y terrain painter) | 2 | 2 | `c6789f2` | 13 tests Vitest; ESLint focalizado |
| globals/imports de capturas FX | 3 | 7 | `cc7c083` | ESLint focalizado |
| globals y causa de error FX | 2 | 12 | `3ba43d0` | ESLint focalizado |
| globals Node/browser de capturas Phaser | 3 | 3 | `98d3efb` | ESLint focalizado |
| globals de capturas de materiales/estados | 3 | 9 | `b836ac5` | ESLint focalizado |
| import sin uso y globals de toolchain visual | 3 | 17 | `4dce210` | ESLint focalizado y `node scripts/lib/style-mood.test.mjs` |

Los cambios funcionales fueron nulos salvo hacer explícito un assert ya implícito sobre la omisión de
`candidateProfile`. La configuración de ESLint excluye ahora `artifacts/qa-playtest/**`: es una
sesión local ignorada por Git, no una fuente distribuida. Sus cuatro archivos siguen intactos y
contienen 13 errores identificados (globals de Node/browser, un import y una variable sin uso).
No se añaden al repositorio ni se atribuye su corrección a este trabajo.

## Estado final observado

- `pnpm lint`: PASS; ESLint termina sin errores y `check:architecture` pasa.
- Baseline de fuente versionada: 50 errores en 16 archivos corregidos; errores restantes en alcance
  versionado: 0.
- Fuera de alcance por ser local/ignorado: 13 errores en `artifacts/qa-playtest/{act,cdp-keeper,session-server,start-game}.mjs`.
- Comprobaciones focalizadas: Vitest 13/13 en candidate QA/terrain paint; script de `style-mood`
  pasa; ESLint focalizado pasa en los grupos modificados.

La fase sigue bloqueada para declarar “63/63 errores reparados” debido a los 13 errores del árbol
local. Para cerrar ese residuo se necesitaría una decisión explícita de alcance/versionado; no se
ocultaron errores con desactivaciones de reglas.

`firebase-debug.log` permanece fuera de los commits. Continúa V14.12 con la suite de simulación.
