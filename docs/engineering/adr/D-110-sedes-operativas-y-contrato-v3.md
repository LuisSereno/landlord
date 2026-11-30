# D-110 — Sedes operativas de organización y contrato v3

Estado: decidido para la integración inicial.

## Contexto

Las cuadrillas necesitan un punto físico de origen y retorno, pero `PlayerIdentity` no es propietario del edificio: la sede pertenece a una `Organization`. El motor ya distingue distrito local, traslado por gateways y movimiento A* dentro del distrito.

## Decisión

- `headquarters` es un edificio económico construible con variantes visuales persistidas `cupola` y `courtyard`, ambas con reglas idénticas.
- La sede requiere dos parcelas contiguas y 16 celdas combinadas, ocupa 4×2 celdas, cuesta 4 500, reserva 4 cemento / 8 ladrillo / 2 acero y requiere 96 unidades de trabajo. Capacidad y renta son cero; mantenimiento e impuestos ordinarios se mantienen.
- Una organización inicial tiene como máximo una sede en obra u operativa. El tipo pertenece a la organización y sus agentes operativos retornan al acceso de servicio al completar una orden. Las transferencias interdistritales siguen el grafo de gateways y preservan el estado de retorno.
- Hasta construirla, el ancla de aparición es el local provisional. Perder o dejar inoperativa la sede restaura ese origen y permite construir una nueva.
- Los colores de organización son datos estables: jugador `#4DB6AC`, rival `#D97757`; azul cívico queda reservado al municipio. Cada edificio muestra una sola identidad de organización.
- Snapshot y protocolo pasan a v3. No se migran partidas v2; el almacenamiento las conserva como incompatibles hasta borrado explícito.
- La IA rival emite `StartConstruction` y pasa por las mismas reglas de propiedad, permisos, materiales, caja y colocación que el jugador.
- Las referencias conceptuales no son assets runtime. Los modelos de composición y sprites finales requieren procedencia aprobada y revisión visual en gameplay antes de promoción.
- La ficha de la sede sirve como centro de control remoto de su organización: resumen de cartera,
  plantilla, mantenimiento, seguros y finanzas de toda la ciudad. La proyección añade
  `economy.organizationOverview` con agregados propios; `economy.buildings` y `economy.parcels`
  siguen limitados al distrito observado para el mapa. No se atribuyen datos privados de otras
  organizaciones al jugador. El resultado mensual mostrado procede del libro de movimientos
  existente; no se presenta como beneficio contable separado de inversiones y financiación.

## Consecuencias

El snapshot conserva `organizationBases`, variante, accesos, presencia en base y estado de retorno. La proyección publica sedes y agentes presentes. El renderer consume la variante persistida. Las partidas v2 quedan fuera del contrato de carga y permanecen disponibles para eliminación explícita.

## Corrección de integración — 2026-11-27

`progressConstruction` ya dejaba `returningToBase` al concluir la obra y el motor calculaba el
camino A*, pero el pool visual se derivaba sólo de las obras activas: al eliminar el sitio se
destruía el avatar durante el regreso. El pool ahora deriva los agentes operativos visibles de la
proyección, aunque no tengan obra, y el estado `moving` permanece hasta llegar al acceso de la
base. La posición sigue en `GameState`, por lo que las acciones hostiles pueden alcanzar al agente
en su ruta. El depth visual de un agente en los bordes +x/+y de una huella se coloca delante de la
fachada, manteniendo la oclusión trasera. Son cambios de presentación y estado derivado, sin
alterar snapshots ni reglas de daño. Evidencia: `crew-presence.test.ts`,
`building-sprites.test.ts`, `panels-routing.test.tsx` y `headquarters.test.ts`.

La retícula residual se debía a que el overlay decidía dibujar el andamio mediante el arquetipo
cacheado, mientras la escena ya mostraba el sprite real de la obra. Ahora el fallback se decide
según la textura efectivamente montada en `site:<id>`. La sonda de QA consultaba por error
`construction:<id>` y también se corrigió. Captura local con una obra y tres agentes inyectados:
variante real visible, sin retícula, tres sprites delante del borde expuesto y sin errores de página.
La captura es una prueba visual sintética; sigue pendiente una partida completa manual.
