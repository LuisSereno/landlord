# V14.13 — Consistencia de valoración competitiva

**Estado: PASS.** La fase 06 de Gameplay Stability ya corrigió la discrepancia detectada entre
resumen financiero y marcador; V14.13 verifica que el contrato sigue coherente y no vuelve a
implementar la función.

## Política verificada

`calculateOrganizationValuation` es la fuente compartida por proyección financiera y cierre de
campaña. El desglose es:

```text
activos = caja + inventario al precio efectivo + suelo + mejoras terminadas no arruinadas
patrimonio = activos − principal de préstamos activos, morosos o en default
```

- El suelo se cuenta una vez por parcela; las mejoras usan el coste de definición ajustado por
  condición y no duplican el suelo.
- Las ruinas mantienen el valor del terreno y aportan cero como mejora.
- Las obras sin terminar no se valoran como edificios futuros. Materiales reservados y coste de
  inicio no crean patrimonio ficticio.
- Las obligaciones restan el principal pendiente; los préstamos pagados no cuentan como deuda.
- La valoración del rival no se incluye en la proyección previa al cierre. El score comparado se
  calcula/publica al terminar la campaña.
- La función no agrega estado persistente; la igualdad de snapshot se comprueba usando el formato
  existente.

La política y sus límites de patrimonio operativo están desarrollados en
`docs/execution/phase-4/wp-gameplay-stability/06-canonical-valuation.md`.

## Verificación V14.13

Comando ejecutado en esta fase:

```text
pnpm exec vitest run packages/simulation/src/valuation.test.ts packages/simulation/src/projection.test.ts packages/simulation/src/campaign-close.test.ts
```

Resultado: **3 archivos, 23 tests PASS**. Cubre identidad entre resumen y score, privacidad previa
al cierre, inventario a precio efectivo, compra de parcela y obra abierta, condición/ruina, deuda,
round-trip de snapshot y resultados de victoria, derrota y empate.

No se observaron divergencias de valor entre balance y marcador. No hay doble contabilización ni
exposición anticipada de riqueza rival. No se modificó código económico en esta parada.

## Siguiente

V14.14 consolida la matriz de Phaser, World3D, 2.5D, cámara, rendimiento, memoria, lint y simulación;
los seis fallos de simulación documentados en V14.12 impiden declarar GO completo.
