# Workflow para agentes

## 1. Preparación

1. Leer `/AGENTS.md` y `CURRENT-STATE.md`.
2. Verificar repositorio, rama, HEAD, estado del árbol y worktrees activos.
3. Declarar una única base verificada y un único objetivo.
4. Abrir `INDEX.md` y cargar sólo el contexto L1 necesario.
5. Antes de cambiar arquitectura, dominio, saves, arte o política de assets, localizar la decisión y el ADR aplicables.
6. Usar `PROJECT-STATE.md`, snapshots y `docs/execution/` sólo cuando haga falta reconstruir historia o evidencia.

## 2. Definición del paquete

Antes de editar, registrar brevemente:

- problema de jugador o mantenimiento que se resuelve;
- alcance y fuera de alcance;
- archivos previstos;
- contrato que puede cambiar;
- riesgos de determinismo, saves, rendimiento, IP y experiencia;
- validación mínima fiable;
- condición de STOP.

Un paquete no inicia automáticamente el siguiente.

## 3. Implementación

Preferir incrementos verticales pequeños:

```text
input -> command -> domain -> event -> projection -> render -> test
```

Reglas:

- no introducir lógica económica en React o Phaser;
- no usar render como fuente de verdad;
- no regenerar goldens o digests para ocultar una regresión;
- separar cambios de schema, tuning económico, assets y rebaseline cuando sea posible;
- conservar una ruta de rollback para contratos, snapshots y promociones de assets;
- no mezclar trabajo de otro agente en un checkout compartido.

## 4. Validación

Ejecutar el conjunto mínimo que pueda demostrar el cambio y ampliar según el riesgo. Rutas habituales:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm smoke:phase2
pnpm smoke:alpha
pnpm smoke:art-lab
pnpm art:jobs:validate
pnpm art:blender:check
pnpm art:binaries:check
pnpm art:licenses:check
pnpm format:check
node scripts/check-ai-context.mjs
```

No convertir un PASS focal en afirmación de suite completa. Si una validación no puede ejecutarse, registrar el motivo y el riesgo residual.

## 5. Documentación

Actualizar únicamente donde cambió la verdad:

- `CURRENT-STATE.md`: presente, gates y siguiente paquete;
- `DECISIONS.md` + ADR: decisión material nueva o sustitución explícita;
- `KNOWN-GAPS.md`: hueco abierto, cerrado o reclasificado;
- documento de dominio/arquitectura/arte afectado;
- `PROJECT-STATE.md`: hito histórico sustancial;
- snapshot fechado: auditoría, integración, release o cambio de gate;
- acta bajo `docs/execution/`: evidencia, comandos, resultados y límites.

No copiar la misma cronología en cinco archivos.

## 6. Git y ramas

- Crear ramas desde una base verificada.
- Antes de borrar una referencia, comparar contra la rama de integración y demostrar `ahead_by=0`.
- Preservar cualquier rama divergente hasta revisar sus commits exclusivos.
- `develop` es integración; `main` es release protegida. Un fast-forward a `develop` no autoriza promoción a `main`.
- Evitar force-push, rebase destructivo, `reset --hard` y `clean -fd` sin autorización explícita.

## 7. Handoff

El cierre debe indicar:

```text
Paquete:
Estado: COMPLETADO / PARCIAL / BLOQUEADO
Base verificada:
Rama y HEAD:
Archivos modificados:
Contratos o decisiones:
Pruebas ejecutadas y resultados:
Evidencia producida:
Acciones externas:
Gates que cambian:
Riesgos y límites:
Trabajo no realizado:
Siguiente paquete único:
Archivos que debe leer el siguiente agente:
Condición GO / NO GO:
```

## 8. Prohibiciones

- declarar una función operativa sin evidencia;
- afirmar release o distribución porque el código esté en `develop`;
- tratar aprobación técnica como aprobación artística humana;
- rebajar un gate de licencias para obtener CI verde;
- inventar métricas, resultados, costes o estado de ramas;
- copiar contenido protegido o versionar secretos;
- ejecutar dos paquetes independientes y ocultarlos bajo un único handoff.
