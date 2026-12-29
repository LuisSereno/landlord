# AGENTS.md

Este repositorio está preparado para trabajo humano y asistido por agentes. Todo cambio debe preservar la IP original, el determinismo de la simulación y la separación entre dominio, proyección y presentación.

## Autoridad y prioridad de fuentes

Cuando exista una contradicción, aplicar este orden:

1. Código, tests, schemas, manifests y el commit exacto que se revisa.
2. Configuración y recursos realmente cargados por la aplicación.
3. `ai-context/CURRENT-STATE.md`, como snapshot operativo del presente.
4. La decisión vigente en `ai-context/DECISIONS.md` y la documentación de dominio correspondiente.
5. Documentación extensa bajo `docs/` y expedientes de ejecución.
6. Snapshots históricos, conversaciones, informes externos y memoria del agente.

El código describe el comportamiento existente, pero una discrepancia documental debe registrarse y corregirse; no se utiliza como excusa para borrar decisiones o riesgos vigentes.

## Carga progresiva de contexto

### L0 — inicio normal de sesión

Leer únicamente:

1. este archivo;
2. `ai-context/CURRENT-STATE.md`.

L0 debe indicar la base verificada, el gate vigente, los bloqueos y el siguiente paquete único.

### L1 — según el trabajo

Consultar `ai-context/INDEX.md` y cargar sólo lo necesario:

- arquitectura: `ARCHITECTURE.md` y la decisión/ADR aplicable;
- producto y dominio: `GAME-DOMAIN.md`, `PLAYER-MODEL.md` y documento de producto;
- arte y presentación: `ART.md`, manifests, ADR y evidencia visual correspondiente;
- huecos y riesgos: `KNOWN-GAPS.md`;
- navegación extensa: `docs/INDEX.md` y el documento canónico del área;
- proceso: `AGENT-WORKFLOW.md` y `CONTEXT-LIFECYCLE.md`.

### L2 — auditoría e historia

Cargar sólo para reconstruir decisiones o verificar evidencia:

- `ai-context/PROJECT-STATE.md`;
- `ai-context/snapshots/`;
- `docs/execution/`;
- actas, capturas, benchmarks y artefactos históricos.

No precargar toda la historia en una tarea ordinaria.

## Reglas de producto e IP

Landlord es una IP original. No es un remake de Constructor, Street Wars ni Mob Rule.

No reutilizar nombres protegidos, personajes, sprites, mapas, música, diálogos, textos, interfaz ni contenido copiado literalmente. Sí pueden estudiarse principios abstractos de promoción inmobiliaria, construcción, inquilinos, recursos, competencia, territorio, crimen, policía y política, siempre expresados mediante identidad, arte, datos y reglas propias.

## Reglas de arquitectura

- La simulación no depende de Phaser, React ni del DOM.
- El render no decide reglas de negocio.
- El estado autoritativo pertenece al motor de simulación.
- El MVP es single-player.
- Misma seed y mismos comandos deben producir el mismo resultado.
- No usar `Math.random` en dominio; emplear PRNG controlado.
- Tiempo de render y tiempo de simulación son distintos.
- Preferir datos configurables a condicionales específicos.
- No introducir Redis, Kubernetes, microservicios o multijugador sin necesidad demostrada.
- La IA generativa nunca modifica directamente el estado: sólo propone datos estructurados que valida el motor.
- No asumir `player == company`.
- Separar `PlayerIdentity`, `Person`, `Organization`, ownership y `ControlContext`.
- Las perspectivas futuras se resuelven mediante roles/capabilities, no mediante flags globales.

## Antes de añadir una funcionalidad

Responder brevemente:

1. ¿Qué problema de jugador resuelve?
2. ¿Pertenece al gate actual?
3. ¿Añade una decisión significativa o micromanagement?
4. ¿Puede ser un sistema reutilizable?
5. ¿Cómo se prueba de forma determinista?
6. ¿Qué datos persisten?
7. ¿Afecta a partidas guardadas o protocolo?
8. ¿Tiene implicaciones de IP o redistribución?
9. ¿Acopla al jugador a una sola organización o perspectiva?
10. ¿Necesita capability, rol o `ControlContext` explícito?

## Objetivo vigente

El ciclo técnico V14–V18 está integrado en `develop` con límites. No se abre otro hardening general ni se promociona World3D. El siguiente trabajo debe atacar gates concretos: derechos de redistribución, aceptación visual y jugable humana, medición representativa de memoria/VRAM, estrategia competitiva jugada y preparación de release. `main` sigue siendo la rama protegida de release y no se actualiza por inferencia.

## Flujo Git y seguridad

- Un paquete, una rama y un objetivo.
- Antes de editar, verificar `git status`, rama, HEAD y ancestro de la base declarada.
- No usar `reset --hard`, `clean -fd`, rebase destructivo ni force-push sobre trabajo ajeno sin autorización explícita.
- No borrar una rama porque su nombre parezca antiguo: demostrar primero que no conserva commits exclusivos.
- Las metodologías de seguridad o `reverse-skill` sólo se usan por orden explícita, con alcance definido y sin atacar producción ni terceros.
- Nunca versionar secretos, credenciales, dumps privados ni datos personales.

## Mantenimiento del contexto

- Mantener `CURRENT-STATE.md` compacto y en presente; límite normal: 80 líneas.
- No convertir `PROJECT-STATE.md` en requisito L0: es historia y evidencia.
- Conservar decisiones anteriores; una decisión nueva las sustituye de forma explícita, no las borra.
- Añadir snapshots fechados para auditorías, integraciones y cambios de gate.
- Actualizar la entrada existente de `KNOWN-GAPS.md` cuando un hueco cambie; evitar duplicados.
- Ejecutar `node scripts/check-ai-context.mjs` tras modificar contexto y antes del handoff.

## Cierre de sesión

Reportar:

- base y HEAD;
- archivos cambiados;
- validaciones ejecutadas y resultados reales;
- acciones no realizadas;
- gates que cambian o permanecen;
- riesgos residuales;
- siguiente paquete único.
