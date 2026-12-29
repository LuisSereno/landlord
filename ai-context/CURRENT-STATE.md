# Estado vigente de Landlord

- **Base verificada:** `develop @ 87cb26592b46e747bb68d8b83edf793d8fb2297d`.
- **Fecha del snapshot:** `2026-12-29`.
- **Rama de integración:** `develop`.
- **Rama de release protegida:** `main @ 95804eec2f460812144ae13f86cc4324cc9980a6`, 673 commits por detrás de `develop` y 0 por delante.
- **Última integración:** PR #7, fast-forward de `wip/organization-headquarters` a `develop`, 252 commits.
- **Alcance de esta consolidación:** integración, auditoría de ramas, contexto y CI; sin release, despliegue ni distribución.

## Estado del producto

- Ciudad determinista 3×3 con nueve distritos, parcelas multi-cell, edificios multiparcela, suelo público y equipamientos municipales.
- Core loop disponible: compra, permiso, obra, cuadrilla, ocupación, renta, financiación, seguro, reparación, producción y campaña de 24 meses.
- Snapshot/protocolo v3 y simulación autoritativa separada de React/Phaser.
- 2.5D es el renderer predeterminado.
- World3D existe como piloto experimental y no está promocionado.
- Phaser está fijado en 4.3.0.

## Ciclo de vida real

- **Implementado:** V.d y estabilización V14–V18, incluidos core loop, renderer dual experimental y optimización del retorno a 2.5D.
- **Integrado:** sí, en `develop`.
- **Validado técnicamente:** evidencia local V17/V18. La CI completa del HEAD integrado aún no está acreditada; los PR documentales #8/#9 registran fallo de assets de checkout.
- **Aceptado visualmente:** no; revisión humana V.d pendiente.
- **Release-ready:** no.
- **Fusionado en `main`:** no.
- **Distribuido públicamente:** no autorizado.

## Evidencia técnica vigente

- V18.2: retorno a 2.5D de 3.033 ms a 1.221 ms de mediana a 1×; siete retornos con hash RGBA idéntico.
- V18.5: `smoke:vd-core-loop` 15 pasos PASS; 64 pruebas focales, typecheck, lint focal, build, arquitectura, referencias runtime y presupuesto binario PASS.
- V17.6 documenta suites completas: shared 81 PASS; web 511 PASS/4 skip; simulation 703 PASS/22 skip; snapshot/canonical focal 24 PASS; smoke UX 27 pasos PASS.
- Estas cifras son evidencia versionada de aquellos cortes; no se presentan como una nueva ejecución del commit actual.

## Gates y bloqueos

- **Desarrollo interno:** `CONDITIONAL GO`.
- **Distribución/release:** `NO GO`.
- `art:licenses:check` conserva seis errores de derechos/procedencia en los kits de personajes, secciones e interfaz ilustrada.
- Aceptación visual/jugable humana pendiente; faltan panorámica completa, parque/plaza dedicados y cierre de campaña representativo.
- World3D no tiene medición representativa de VRAM ni aprobación artística.
- Balance competitivo: 3/36 campañas favorables al jugador, condicionado por guiones que no representan una estrategia humana suficiente.
- La PSS del renderer se estabilizó en un nivel alto tras calentamiento; no equivale a certificar ausencia general de fugas.

## CI y seguridad

- El workflow ahora escucha pushes a `main` y `develop`, además de pull requests, y dispone de ejecución manual.
- Las operaciones del conector que crearon y sincronizaron el PR #7 no emitieron un run de GitHub Actions.
- GitGuardian omitió el PR de integración por superar su límite de tamaño; resultado neutral, no escaneo aprobado.
- **CI PR #9 (run 52604709161):** contexto, lint y typecheck PASS; `pnpm test` FAIL al buscar `characters-kenney/construction_worker_a-d0-idle-00.png`, entre 504 PNG promocionados excluidos de Git. Build, smokes, presupuesto y licencias no se ejecutaron después. La nueva guarda falla antes, sin ocultar el defecto. Ver `docs/execution/phase-4/repository-ci-recovery-2026-12-29.md`.
- **Formato global:** CI [#52614979715](https://github.com/LuisSereno/landlord/actions/runs/52614979715) PASS en contexto/lint/typecheck, FAIL en `pnpm format:check`. Inventario [#52615305909](https://github.com/LuisSereno/landlord/actions/runs/52615305909): 66 archivos no conformes, todos ya presentes y no modificados en `develop` (0 intersección con el diff de PR #9). Los tres archivos nuevos sujetos a Prettier están conformes. Ver `docs/execution/phase-4/repository-formatting-debt-2026-12-29.md`.
- No afirmar CI verde ni ausencia de secretos para el delta completo hasta ejecutar el workflow desde GitHub o un checkout válido.

## Ramas

- Catorce referencias quedan completamente absorbidas y son candidatas de borrado administrativo; inventario en `snapshots/2026-12-29-repository-consolidation.md`.
- `wip/nightly-playtest-audit` conserva dos commits exclusivos y debe revisarse por separado.
- El conector disponible no expone eliminación de refs; ninguna rama divergente fue borrada o reescrita.

## Siguiente paquete único

0. Resolver en PR separado la deuda de formato preexistente de 66 archivos, con revisión y pruebas; no relajar `pnpm format:check`.

1. Publicar/restaurar de forma reproducible los 504 PNG Kenney aprobados, verificando hashes, procedencia y presupuesto; no omitir pruebas ni generar reemplazos ficticios.
2. Reejecutar `pnpm test`, build, smokes y gates. Resolver por separado los seis errores de derechos sin degradar el guard D-083.
3. La rama nocturna ya tiene su corrección NL-002 y pruebas en `develop`; los dos commits exclusivos se conservan como historia, sin reaplicación funcional.
