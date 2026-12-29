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
- **Validado técnicamente:** evidencia local y expedientes V17/V18; no se ha repetido una CI completa sobre el HEAD integrado desde este conector.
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
- No afirmar CI verde ni ausencia de secretos para el delta completo hasta ejecutar el workflow desde GitHub o un checkout válido.

## Ramas

- Catorce referencias quedan completamente absorbidas y son candidatas de borrado administrativo; inventario en `snapshots/2026-12-29-repository-consolidation.md`.
- `wip/nightly-playtest-audit` conserva dos commits exclusivos y debe revisarse por separado.
- El conector disponible no expone eliminación de refs; ninguna rama divergente fue borrada o reescrita.

## Siguiente paquete único

1. Ejecutar CI completa sobre `develop` y registrar el primer fallo real, sin ocultar el gate de licencias.
2. Revisar y, si procede, portar los dos commits exclusivos de `wip/nightly-playtest-audit`.
3. Después abordar aceptación humana y derechos de distribución antes de preparar cualquier PR hacia `main`.
