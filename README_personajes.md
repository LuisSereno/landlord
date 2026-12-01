# Landlord — recursos gráficos UI (concepto)

Este paquete reúne personajes, iconos ilustrados, expresiones y una demo HTML local con controles clicables.

## Uso

- Abrir `demo.html` en un navegador: no requiere dependencias ni conexión de red.
- `characters/`: retratos y personajes; los dos PNG `inquilina` y `gestor_inmobiliario` tienen transparencia de silueta real.
- `characters/expressions/`: expresiones extraídas de la lámina de UI.
- `menu/`: ocho ilustraciones para botones de secciones.
- `quick-actions/`: símbolos auxiliares para barras de herramientas.
- `banners/`: ilustraciones complementarias.
- `manifest.json`: relación de imágenes y usos propuestos.
- `sources/`: láminas originales de alta resolución que permiten recortar más variantes.

## Integración sugerida React + Phaser

1. Añadir assets revisados a `apps/web/public/assets/ui/landlord-characters/` (o la ruta que dicte el manifest del repositorio).
2. Crear un registro `UiCharacter` con `id`, `image`, `label`, `contextAction` y, opcionalmente, `mood`.
3. Mostrar un retrato junto a un mensaje o panel contextual; elegir acciones de los comandos ya implementados.
4. Cada tarjeta usa un `<button type="button">` con `aria-label`, `onClick`, foco visible y cierre `Escape` del inspector/modal.
5. Mantener el personaje como presentación pura; no crear automáticamente `Agent`/`Crew`/`Person` en la simulación.
6. Verificar a 1366x768 y 1920x1080, día y noche, y comprobar que la selección del mapa no quede bloqueada.

## Alcance y limitaciones

El HTML es una prueba de interacción de interfaz; **no** está conectado al estado, a los eventos ni a los comandos del juego real. Los textos de ejemplo NO confirman mecánicas adicionales.
Los recortes de los tableros están listos para prototipado, pero algunos incluyen fondos y letras ilustradas; para producción, preferir iconos sin texto incrustado y etiquetas HTML traducibles. Revisar legibilidad y encuadres con la UI real.

## Componente React de ejemplo

`react-example/UiCharacterDock.tsx` y `react-example/UiCharacterDock.css` permiten convertir los retratos en botones con foco de teclado, `aria-pressed` y callback `onOpenPanel(action, character)`. El componente es deliberadamente **agnóstico del motor**: hay que conectar las acciones a los controladores reales de Landlord antes de publicarlo.
