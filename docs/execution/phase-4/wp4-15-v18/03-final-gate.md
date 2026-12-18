# WP4.15-V18.5 — cierre del ciclo de estabilización V14–V18

**Fecha:** 2026-12-14. **Decisión:** ciclo técnico de estabilización **CERRADO CON LÍMITES**; **CONDITIONAL GO** para desarrollo interno y **NO GO** para distribución pública. 2.5D continúa como vista predeterminada. World3D sigue siendo piloto experimental; no se promociona.

## Evidencia que sostiene el cierre técnico

| Área | Evidencia actual | Estado |
|---|---|---|
| Retorno a 2.5D | Caché acotada de una imagen del suelo; referencia 1× 3.033 ms de mediana, código final 1× 1.221 ms (−59,7 %) y 4× 1.254 ms. Hash RGBA de 4.096 × 2.048 píxeles idéntico en 7/7 retornos finales; 7/7 aciertos de caché. | PASS en el escenario ensayado |
| Alternancia y velocidad | 1×: seis cambios/125 s; 4×: diez cambios/300 s. Etiqueta del control verificada en cada muestra, ticks coherentes con velocidades distintas, cero errores de página/red. | PASS en el escenario ensayado |
| Ciclo de vida y memoria | V18.1: 60 cambios/30,67 min, GC explícita sin `Phaser.Game`, texturas ni wrappers GL destruidos retenidos; PSS renderer alrededor de 1,27–1,38 GiB tras calentamiento. V18.2: imagen retenida adicional de 32 MiB; PSS corta variable y al minuto cinco a 4× renderer principal ~1,33 GiB. | Favorable con límite de escenario; VRAM no medida |
| Integridad visual | Hash de suelo idéntico entre pintado normal y reutilizado. Ocho capturas actuales de cuatro familias de distrito y par cívico día/noche; inspección técnica sin cortes ni pérdida de HUD. | PASS técnico del suelo; juicio estético humano pendiente |
| Funcionalidad | `smoke:vd-core-loop`: 15 pasos PASS, sin errores; compra, obra, ocupación, guardado/carga, distrito, suelo público y overlays. 64 pruebas focales, typecheck, lint focal, build, arquitectura, referencias runtime y presupuesto binario PASS. | PASS en el alcance ejecutado |

Método, valores individuales y rutas de evidencia local: [V18.1](01-causal-diagnosis.md), [V18.2](02-ground-cache-and-speed.md) y [acta V.d actualizada](../wp4-15-v17/05-visual-acceptance.md). La corrida 1×/4× final no sustituye una sesión larga representativa a 4× ni mide VRAM; la ausencia de fuga creciente sólo se observó en la configuración larga de V18.1. El resto de coste de retorno sigue cerca de 1,2 s y puede resultar perceptible, pero la reducción es medible sin regresión visual del suelo ni fallo funcional observado.

## Condiciones fuera del cierre técnico

- **Derechos de distribución:** `pnpm art:licenses:check` falla en seis puntos de `landlord-characters`, `landlord-sections` y `landlord-illustrated/v1`. La declaración del responsable de haber revisado las licencias autoriza el trabajo interno, pero no aporta términos comerciales/redistributivos específicos en el repositorio. Antes de un paquete público, acreditar cada recurso o excluirlo/sustituirlo. También sigue pendiente decidir la exclusión de material QA copiado desde `public/`.
- **Aceptación visual y de juego:** el responsable no ha emitido juicio V.d. Faltan una panorámica real de los nueve barrios, parque/plaza dedicados y pantalla de fin de campaña; una segunda captura cívica dejó una discrepancia de censo espacial pese a fachadas visibles en el PNG. El mundo temprano se ve poco denso en los encuadres nuevos. No se convierte la inspección técnica en aprobación estética.
- **Competitividad:** se conserva la señal V17 de 3/36 campañas favorables al jugador, condicionada por un guion pasivo que no contrata inquilinos y por la limitada estrategia delegada. No hay defecto de regla demostrado ni cambios de economía autorizados por este ciclo.
- **World3D:** selección y alternancia pasaron sus recorridos previos, pero faltan aceptación humana, calidad de arte y medición representativa de VRAM/pérdida de contexto antes de cualquier promoción.

## Decisión operativa

Se cierra V14–V18 como ciclo de estabilización con los límites anteriores; no se abre otra fase general de hardening. El siguiente trabajo de producto puede orientarse a calidad del juego, arte y experiencia de usuario, con revisión humana de las capturas y una estrategia competitiva jugada. Ninguna de estas conclusiones autoriza publicación pública, activación de World3D por defecto, ajuste de economía, push o merge. La corrección y las actas de este cierre quedan en el árbol de trabajo local.
