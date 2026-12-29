# Ciclo de vida del contexto y del producto

## Propósito

Este documento impide dos fallos recurrentes: cargar toda la historia en cada sesión y declarar «terminado» un trabajo que sólo ha alcanzado una etapa técnica intermedia.

## Estados que no deben confundirse

| Estado | Acreditación mínima |
|---|---|
| Propuesto | Documento o issue; no existe comportamiento verificable. |
| Decidido | Entrada en `DECISIONS.md` y, cuando corresponda, ADR aceptado. |
| Implementado | Código/assets existen en una rama y pasan la validación declarada. |
| Integrado | Commit alcanzable desde `develop`. |
| Validado técnicamente | Tests, smokes, benchmarks y evidencia reproducibles sobre el commit indicado. |
| Aceptado por humano | Revisión visual/jugable explícita sobre evidencia identificada. |
| Release-ready | Todos los gates de release, incluidos IP, rendimiento, saves y experiencia, están cerrados. |
| Fusionado en `main` | Cambio incorporado a la rama protegida de release. |
| Distribuido | Existe build/tag/paquete público acreditado. |

Un estado superior no se deduce de uno inferior. En particular:

- integrado no significa validado;
- validado técnicamente no significa aceptado visualmente;
- `main` no significa distribuido;
- una licencia declarada como `not_stated` no queda resuelta por uso interno;
- un laboratorio World3D no convierte 3D en renderer autoritativo.

## Responsabilidad de los archivos

### Presente reescribible

`CURRENT-STATE.md` contiene sólo:

- base verificada;
- estado de ciclo de vida;
- gates y bloqueos actuales;
- siguiente paquete único.

Debe mantenerse normalmente en 80 líneas o menos. El presente obsoleto se reemplaza, no se acumula.

### Navegación

`INDEX.md` enlaza documentos y rutas por tipo de trabajo. No debe convertirse en una segunda cronología.

### Decisiones persistentes

`DECISIONS.md` conserva decisiones anteriores. Una decisión nueva debe indicar qué sustituye o enmienda. Los detalles extensos viven en ADR bajo `docs/engineering/adr/`.

### Huecos vigentes

`KNOWN-GAPS.md` describe deuda real y condiciones de cierre. Cuando un hueco se resuelve, se actualiza su entrada; no se crea otra versión contradictoria.

### Historia y evidencia

- `PROJECT-STATE.md`: hitos acumulados.
- `snapshots/`: cortes fechados de auditorías, integraciones y releases.
- `docs/execution/`: pruebas, comandos, métricas, capturas, límites y handoffs.

La historia es append-only salvo corrección explícita de un error factual. No se reescribe para aparentar un gate posterior.

## Carga L0/L1/L2

### L0

`AGENTS.md` + `CURRENT-STATE.md`.

### L1

Índice, decisión/ADR y documentos del bounded context afectado.

### L2

Cronología, snapshots, expedientes y artefactos históricos necesarios para verificar una afirmación.

## Gobernanza de ramas

- `main`: rama protegida de release.
- `develop`: rama de integración.
- `work/*`, `wip/*`, `docs/*`, `fix/*`, `review/*`: paquetes temporales.

Una rama sólo es candidata a borrado cuando:

1. su HEAD es ancestro de la rama de integración o la comparación devuelve `ahead_by=0`;
2. no existe un PR abierto que dependa de ella;
3. no contiene evidencia privada no preservada fuera de Git;
4. la clasificación queda registrada en un snapshot o acta.

Una rama divergente no se borra ni se fusiona en bloque. Se revisan sus commits exclusivos y se decide entre portar, cerrar como obsoleta o conservar.

## Protocolo de snapshot

Crear un snapshot fechado cuando ocurra alguno de estos eventos:

- integración de una línea larga de trabajo;
- cambio de gate;
- promoción a `main`;
- release o distribución;
- auditoría de ramas;
- cambio material de arquitectura, snapshot o renderer;
- aceptación humana o rechazo de arte.

El snapshot debe incluir fecha, base, ramas/commits, estado de ciclo de vida, evidencia, límites, acciones no realizadas y siguiente paquete.

## Comprobación automática

`node scripts/check-ai-context.mjs` valida como mínimo:

- presencia de archivos L0;
- tamaño acotado de `CURRENT-STATE.md`;
- formato de `Base verificada`;
- existencia y ancestralidad del commit declarado;
- referencias de navegación esenciales.

El checker evita incoherencias mecánicas; no demuestra que la documentación sea verdadera ni sustituye revisión de código, runtime o evidencia humana.
