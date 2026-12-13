# WP4.15-V16.5 — paquete de aceptación humana V.d

**Fecha:** 2026-12-13
**Estado:** CONDITIONAL — paquete parcial preparado; aceptación funcional, visual y de producto PENDING.
**Seed funcional reproducible:** seed 7, `ciudad_del_umbral_v1` (nueve barrios), caja inicial 100.000 u. para el recorrido de traslado. La planta industrial usa un escenario separado de un barrio, seed 7, caja 30.000 u.; no presentar ambos como una única partida.

## Alcance del paquete

Se reúnen capturas de la aplicación real operada por Playwright desde controles públicos y pruebas de estabilidad con la partida real. No se usan proyecciones inyectadas ni mockups para afirmar jugabilidad. Los reportes JSON preservan pasos, ticks y resultado automatizado. Los archivos están en `artifacts/qa-playtest/wp4-15-v16/05-acceptance/` (ignorados por Git).

| Captura | Contenido y procedencia | Qué acredita | Límite |
|---|---|---|---|
| `crew-in-transit-ui.jpg` | Playtest V16.1D, paso 2, seed 7 y ciudad de 9 barrios | UI de Cartera informa destino y ETA de cuadrilla en viaje | Plano actual del barrio no contiene ciudad completa |
| `remote-construction.jpg` | V16.1D, paso 6 | Obra residencial iniciada en el destino y cuadrilla asignada | Captura instantánea; la finalización se evidencia en el flujo, no en esta imagen |
| `remote-work-save-load.jpg` | V16.1D, paso 7 | Obra y asignación tras save/load; reporte registra progreso conservado | No prueba calidad visual de una ciudad poblada |
| `two-parcel-cement-production.jpg` | V16.2C, paso 2, seed 7 | Planta de cemento operativa sobre dos parcelas; UI de edificio y ciclo | Ciudad de un barrio; captura industrial aislada |
| `pilot-2-5d.png` | V16.4, partida real de 9 barrios | Vista 2.5D del barrio piloto | Inicio de sesión/tutorial; no es una vista total de ciudad |
| `pilot-world3d.png` | Mismo estado de partida V16.4 | Vista World3D del mismo barrio piloto y estado aproximado | Geometría proxy; diferencias de presentación esperables |
| `transfer-e2e.json`, `production-e2e.json` | Reportes Playwright originales | Seed, ciudad, hitos/ticks, persistencia, caja, producción e invariantes operativos | Evidencia automatizada, no evaluación subjetiva |

Los originales completos permanecen en `01d-transfer-e2e/`, `02c-production/` y `04-render/soak/`. La captura `pilot-world3d.png` muestra deliberadamente el estado del piloto experimental; no implica promoción. El paquete no contiene capturas satisfactorias para todos los puntos de aceptación solicitados.

## V16.5B — inventario mínimo de capturas

| # | Escena solicitada | Evidencia actual | Estado de captura |
|---:|---|---|---|
| 1 | Ciudad completa | Indicador UI “9 barrios” en `pilot-2-5d.png`; sólo se ve un barrio | PENDIENTE: panorámica/mapa legible de ciudad completa |
| 2 | Centro cívico | No disponible en el paquete real | PENDIENTE |
| 3 | Distrito residencial | Parcela residencial y obra en `remote-construction.jpg` | PARCIAL: falta barrio poblado contextual |
| 4 | Zona industrial | Planta de cemento operativa en dos parcelas | PARCIAL: falta contexto de distrito industrial |
| 5 | Suelo público y equipamientos | No disponible en el paquete | PENDIENTE |
| 6 | Parcelas seleccionadas | `remote-construction.jpg` y planta seleccionada | PARCIAL: revisar legibilidad humana |
| 7 | Construcción multiparcela | Planta real sobre dos parcelas; `two-parcel-cement-production.jpg` | DISPONIBLE |
| 8 | Cuadrilla trasladándose | Cartera con destino/ETA en `crew-in-transit-ui.jpg` | DISPONIBLE |
| 9 | Cuadrilla trabajando en otro distrito | Flujo y progreso remoto en el reporte; escena `remote-work-save-load.jpg` | PARCIAL: persona/animación no queda claramente visible en la imagen |
| 10 | Producción y estado operativo | Panel de planta con ciclo/coste/estado; reporte de producto | DISPONIBLE |
| 11 | Fin de campaña | 36 campañas automatizadas, sin captura de pantalla de fin de campaña UI | PENDIENTE |
| 12 | Barrio piloto 2.5D | `pilot-2-5d.png` | DISPONIBLE |
| 13 | Mismo barrio en World3D | `pilot-world3d.png` | DISPONIBLE; experimental |

## V16.5C — checklist del responsable

Para cada criterio, la persona revisora puede registrar `APROBAR`, `RECHAZAR` o `NO APLICA`, junto con defecto y prioridad. El estado actual de todos los criterios es **PENDING HUMAN**.

| Criterio | Evidencia que debe revisarse | Resultado automático | Evaluación humana | Defecto / prioridad |
|---|---|---|---|---|
| Calidad general y lectura de la ciudad | Ciudad completa, centro, residencial e industrial (capturas pendientes/parciales) | E2E funcional; cobertura de capturas incompleta | PENDING | — |
| Coherencia entre distritos | Partida reproducible de nueve barrios y UI de traslado | Cambio de distrito y obra remota PASS; cinco cambios en soak | PENDING | — |
| Legibilidad de edificios | Planta industrial, edificio residencial y sede cívica | Edificio seleccionable; muestreo visual automático no juzga legibilidad | PENDING | — |
| Calidad de personajes | Agente/cuadrilla en viaje y obra | Estado funcional; presencia visual clara no acreditada en todas las capturas | PENDING | — |
| Cámara y límites | 2.5D, World3D, zoom/picking y panorama | Smoke runtime previo PASS; revisión visual pendiente | PENDING | — |
| Zoom | Captura comparativa a varios niveles | Benchmarks no cubren aprobación de encuadre | PENDING | — |
| Selección | Parcela, planta y construcción | Selección compartida ya cubierta por smoke | PENDING | — |
| Claridad de compra y construcción | Capturas de parcela/obra y flujo V16.1D | Compra e inicio de obra por UI PASS | PENDING | — |
| Gestión de cuadrillas | Traslado, ETA, llegada, asignación y trabajo | Flujo V16.1D PASS en un destino | PENDING | — |
| Comprensión del HUD | Capturas de Cartera, edificio, economía y mapa | Controles responden; comprensibilidad no automatizada | PENDING | — |
| Economía | Préstamos, garantía, seguro, mantenimiento, producción | E2E UI V16.2A–D PASS | PENDING | — |
| Competencia del rival | Campañas y actividad visible durante la partida | 36 campañas reproducibles; jugador arriba 3/36 en patrimonio | PENDING; señal de balance requiere decisión | — |
| Progresión de campaña | Inicio y fin de campaña | Matriz termina en 24 meses; no hay captura UI de cierre | PENDING | — |
| Estabilidad visual | Alternancias/soak y ambas capturas | 30+60 min, 119 cambios, 0 errores; picos y PSS CONDITIONAL | PENDING | — |
| Utilidad del piloto World3D | Comparativa 2.5D/World3D | Cambio de vista, estado y fallback cubiertos | PENDING; mantener experimental | — |

**Aprobación:** responsable ____________________  **Fecha:** __________
**Decisión:** PENDING / APROBAR / RECHAZAR
**Observaciones y defectos priorizados:** ________________________________________________

## V16.5D — decisión

El paquete queda preparado para revisión, pero no es una aceptación visual completa: cuatro escenas principales no tienen captura adecuada y otras tres son parciales. Los automatismos demuestran comportamiento y guardan evidencia; no sustituyen el juicio de producto. No marcar PASS humano ni GO de release.

La captura de producción y la de traslado proceden de condiciones iniciales separadas; no deben mezclarse como si fueran una campaña integrada. Los estados de caja, ciudad, seed y ticks están en sus reportes originales.

## Git y siguiente fase

Los artefactos de imagen/datos son locales e ignorados. El acta y los índices se versionan por commit local. Los dos JPG preexistentes y `firebase-debug.log` permanecen sin stage. No hubo push ni merge. V16.6 debe mantener el gate humano en PENDING y emitir gates independientes para gameplay, World3D y distribución/licencias.
