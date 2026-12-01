# Landlord · Art Direction Kit v1 — recursos de interfaz utilizables

**Versión:** 2026-12-01  
**Propósito:** corregir la falta de identidad gráfica del HUD actual y suministrar recursos independientes y transparentes, en lugar de una única lámina ilustrativa.

## Qué incluye

- **45 SVG ilustrados originales** de 64×64 `viewBox`, con fondo transparente y rutas vectoriales. Todos llevan título interno, sin fuentes, referencias externas ni imágenes embebidas.
- **90 PNG transparentes** exportados de los SVG (64×64 y 128×128).
- **8 personajes low-poly PNG RGBA**, cada uno en cuerpo entero y retrato, disponibles como archivos independientes. Roles: promotora, jefa de obra, arquitecto, inquilina, alcalde, banquera, capo mafioso y ladrón.
- **Demo HTML interactiva:** `demo/index.html` — muestra navegación, panel contextual, selector ilustrado 3×3, control día/noche y capas de mapa con estados simulados. Abrir la carpeta completa en un navegador o servirla localmente. **No se conecta a Phaser ni a la simulación.**
- Capturas de la demo a 1366×768 y 1920×1080 y láminas de catálogo en `previews/`.
- `manifest.json`: catálogo nominal, categorías y rutas. `integration/`: ejemplo React, tokens CSS y encargo del agente.

## Dirección artística

El arte de personajes es **low-poly amable**, con siluetas compactas y materiales mates, próximo al vocabulario geométrico de los paquetes low-poly que se utilizan en Landlord. No se han redistribuido activos de Kenney. Iconografía colorida de tinta gruesa y volumen mínimo, en marfil, latón, terracota, pizarra, verde y azul.

Las capturas actuales muestran un HUD mejor decorado, pero poco jerarquizado: la barra superior es densa, las miniaturas son pequeñas y el selector de distritos parece una lista administrativa. Propuesta: emblemas en navegación y encabezados, grandes retratos contextuales y mapa libre de tarjetas permanentes.

### Jerarquía visual recomendada

| Destino | Recurso | Tamaño | Comportamiento |
|---|---|---:|---|
| Botón principal de navegación | SVG ilustrado | 32–40 px | Muestra estado activo; texto permanece visible en escritorio |
| Cabecera de inspector | SVG ilustrado | 48–64 px | Una ilustración por tipo de panel |
| Recurso en HUD | PNG/SVG | 18–24 px | Etiqueta accesible y valor real de `ViewProjection` |
| Acción de alta prioridad | Icono SVG | 24–28 px | Un único CTA primario por panel |
| Retrato contextual | PNG RGBA | 120–180 px | Sólo con contextualización real, jamás cubre un control |
| Otros estados | `UiIcon` semántico existente | 14–20 px | No sustituir iconografía lineal de lectura densa |

## Integración inicial (propuesta, no ejecutada)

1. Copiar `assets/icons/svg/` a `apps/web/public/assets/ui/landlord-illustrated/v1/icons/svg/`.
2. Copiar `assets/characters/` a `apps/web/public/assets/ui/landlord-illustrated/v1/characters/`.
3. Opcional: copiar los PNG de exportación si existen consumidores que exigen bitmap, manteniendo rutas equivalentes a `assets/icons/png64` y `png128`.
4. Adoptar `integration/IllustratedAssets.tsx` y `integration/design-tokens.css` **como propuesta**, revisando nomenclaturas y arquitectura antes de incluirlos.
5. No tocar el motor de simulación ni el estado de entidades para mostrar retratos decorativos.
6. Pasar por las pruebas existentes de paridad de iconos, React, Playwright y render Phaser.

**Atención:** la rama `develop` consultada contiene un registro único en `apps/web/src/ui/icons.tsx`; ese registro también serializa SVG para Phaser. No sustituirlo de golpe por `<img>` decorativos. Añadir una capa `IllustratedIcon` específica para navegación, selectores y tarjetas, preservando `UiIcon` pequeño, sus etiquetas y sus pruebas de paridad (`icon-parity.test.tsx`). El agente debe verificar la rama de trabajo real antes de cambiar nada.

## Personajes y funcionalidad

El retrato no crea una entidad nueva. Una `jefa_obra` ilustrada puede explicar una obra proyectada; el `alcalde` puede acompañar un panel de gobierno; un `capo_mafioso` puede representar una interacción existente con un rival, sin introducir capacidades criminales que todavía no existan. Todas las acciones siguen perteneciendo a los comandos y proyecciones reales.

## Verificación realizada

- 45 SVG parseados como XML sin error; cada SVG renderizado como PNG en dos resoluciones.
- Los iconos conservan alfa cero en sus esquinas. Los personajes son PNG RGBA con fondos transparentes; el fondo de la demostración procede de una captura facilitada por el usuario.
- Demostración abierta en Chromium a 1366×768 y 1920×1080, sin desbordamiento horizontal ni errores JS durante las interacciones ejercitadas.
- Navegación, modo día/noche, plegado de 3×3, cierre del inspector y re-apertura verificados en demostración. **No se ejecutaron tests del repositorio Landlord**.

## Procedencia y límites

- SVG: geometría original creada para esta entrega, sin archivos o logos de otros juegos.
- Personajes: imagen generada para esta entrega y recortada en PNG RGBA; son imágenes 2D prerenderizadas, **no modelos 3D ni rigs de Blender**.
- Fondo de `demo/map-*`: recorte de una captura de Landlord aportada por el usuario, utilizado exclusivamente para evaluación de composición. No debe incorporarse como textura de mapa ni sustituir el render de Phaser.
- Los datos de caja, progreso, distrito, inventario y actores de la demo son **ilustrativos** y no reflejan el estado real de una partida.
- Las referencias estéticas low-poly no confieren por sí solas licencias CC0 o MIT a los activos de esta entrega; consultar las condiciones de uso aplicables y registrar la procedencia.
