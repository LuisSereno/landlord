# WP4.15-V17.3 — procedencia de recursos UI públicos

**Fecha:** 2026-12-13. **Estado:** BLOCKED para distribución; el guard ahora detecta el bloqueo.

## Inventario y derechos

| Recurso público | SHA-256 runtime | Fuente y hash de fuente | Uso | Derecho acreditado |
|---|---|---|---|---|
| `landlord-sections/section-board.webp` | `f8d1ad93bd4d9dfa12f74ea3a9a1989701df0194441ed33878fe9280877b275b` | `Landlord_UI_Personajes_Interactivos.zip/Landlord_UI/sources/landlord-art-board.png`, `9bdcfb78ac5c65810dfaec26ce2d47f3f19878240dd46b22e289e2b417e13e66` | Presentación; no hay referencia directa en `apps/web/src` | NO: `not_stated` |
| `landlord-characters/plantilla-personajes.webp` | `87baddcc564ac133afd26281b46a5ae1f984bede8af4444ac1706ddb1ec00296` | `Plantilla de personajes de Landlord.png`, `cfe08ae90951a4de9197f50537fce31f8e13b92347975c8b22abfb9e59974155` | Cuatro retratos legacy en `character-portraits.tsx` | NO: `not_stated` |

Los hashes de los originales se comprobaron contra el ZIP y el PNG local. El README del ZIP llama al material “concepto”; el manifest interno dice que las ilustraciones se generaron para el encargo y pide revisar uso comercial según condiciones de la plataforma generadora. No identifica autor, plataforma, condiciones concretas ni prueba de permiso de redistribución. No basta para cambiar `license` a `original`, MIT o CC0. El PNG de personajes tampoco trae cadena de derechos acreditada. No se asigna copyright propio por haber transformado PNG a WebP.

## Corrección demostrada

El guard anterior sólo recorría tres bundles `runtime-assets*.json`; pasaba aunque Vite incluyera los dos WebP públicos. `scripts/check-third-party-license.mjs` ahora inspecciona cada directorio plano de `apps/web/public/assets/ui/` con un manifest, verifica cobertura de archivos, SHA-256, licencia permitida, atribución cuando aplica y evidencia de derechos para `user_supplied`. Detecta los dos casos `not_stated` y termina con código 1. También reveló un hash runtime incorrecto en el manifest de `landlord-sections`; se corrigió contra el archivo físico, sin alterar imagen ni fuente.

`landlord-illustrated/v1/` usa un `provenance.json` propio y estructura anidada. El guard verifica ahora sus 61 rutas y hashes, y detecta que el manifiesto **no declara licencia ni evidencia de derechos de redistribución**. El README del kit lo describe como arte generado para la entrega, pero advierte que deben consultarse las condiciones de uso aplicables; su informe de integración también señala que no trae archivo de licencia separado. Se amplía el bloqueo de derechos a este kit runtime. El alcance del guard y del gate legal sigue separado de cualquier aprobación jurídica.

**Bloqueo adicional de alcance:** `apps/web/public/` contiene 2.078 archivos y ocupa 989 MiB; el build actual `apps/web/dist/` ocupa 1.009 MiB. Vite copió también rutas de evidencia y QA (`dist/assets/evidence/`, `dist/qa-character-scale/`). No está demostrado que todas deban distribuirse ni que todas estén cubiertas por procedencia/licencia. El guard nuevo cierra el hueco concreto de los dos manifiestos UI; una auditoría de todo `dist/` y una decisión de exclusión de material QA siguen pendientes antes de Gate C PASS.

## Verificación y decisión

- `pnpm art:licenses:check`: **FAIL esperado** con seis errores de derechos (licencia y evidencia para cada WebP y para el kit ilustrado); los tres bundles generados y los 61 hashes del kit no arrojan error. El fallo ahora es visible en automatización.
- `pnpm exec eslint scripts/check-third-party-license.mjs`: PASS antes del ajuste final; repetir al cierre.
- Hashes de las dos fuentes y de los dos WebP: comprobados; el manifest de secciones se alinea al WebP real.

**Pendiente:** aportar autorización verificable de modificación y redistribución para ambos atlas y para el kit ilustrado, con obligaciones de atribución, o aprobar sustitución/exclusión visual. No se eliminan retratos de la UI sin alternativa revisada. Gate C permanece BLOCKED y no se autoriza release.

**Declaración del responsable en este hilo (2026-12-13):** indica que revisó previamente todas las licencias y pide confiar en esa revisión. La declaración se conserva como contexto de autorización, pero no identifica licencia, autor, términos de plataforma ni evidencia por recurso; por tanto no permite sustituir `not_stated` ni hacer pasar el guard automáticamente. El paso operativo es enlazar esa revisión a los tres manifiestos con términos y atribuciones concretos, o dejar constancia de la exclusión de los recursos afectados del paquete público.
