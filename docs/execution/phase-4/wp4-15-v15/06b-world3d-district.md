# WP4.15-V15.6B — Barrio piloto World3D

Fecha: 2026-12-13
Estado: **PASS técnico como representación proxy del barrio observado; fidelidad artística pendiente**

## Adaptación de la proyección

El piloto usa `World3DDistrictScene` de Phaser 4.3 y el modelo construido por
`projectWorld3DPilot(ViewProjectionV3)`. En el Chromium de prueba, el barrio es
`ciudad_del_umbral_barrio_v1`, seed 1. Se representan las celdas reales publicadas para:

- calles, usando las celdas topológicas `x:y` de la proyección;
- solares y límites, con una losa por celda catastral exacta, coloreada según disposición/propiedad;
- espacios públicos, superpuestos en las celdas publicadas;
- edificios y obras, con volumen por cada celda de huella, altura por plantas/progreso y tinte por
  tipología/estado.

La escena observada contiene **3.891 mallas y 2 draw calls**. Todas son primitivas proxy reutilizadas
por la caché geométrica de Phaser; no se incorporaron modelos ni paquetes de arte. Esta forma no
representa fachadas aprobadas, carriles o materiales finales. La forma cuboidal y el número de
primitivas impiden considerar este resultado una promoción visual.

La cámara usa proyección ortográfica con órbita por arrastre, desplazamiento con Mayús/arrastre y
zoom de rueda. Para seleccionar, `Camera3D.getRay` intersecta el plano del suelo; la celda obtenida
se resuelve contra el mapa de huellas/celdas y devuelve el ID proyectado. La prueba headed seleccionó
`parcel_00000001` y el edificio `building_90003001` desde World3D. No se inventan IDs ni se emiten
comandos desde el renderer.

## Evidencia

- `artifacts/qa-playtest/wp4-15-v15/06-pilot/district-2-5d.png`
- `artifacts/qa-playtest/wp4-15-v15/06-pilot/world3d-district.png`
- SHA-256 de las capturas: 2.5D `d3c6247c5fc4c7cac912d845cb8d3e1e0e64e86a60672903793c088882cae3e0`,
  World3D `8fc4204fa90baab322329293665e67e5fe728840ce3c0ace9db96f654bf282bb`.
- Informe del smoke: `artifacts/qa-playtest/wp4-15-v15/06-pilot/world3d-district-smoke.json`, SHA-256
  `f362b142c165f49771d48c10e0a8ad643f00fedc5fb987eb921d8f2d5a0e6b75`.

Las capturas usan la misma seed y el mismo barrio; el panel contextual tapa una franja del mapa en
ambas. La cámara no comparte azimut/zoom entre representaciones y por ello las capturas prueban
cobertura del mismo estado, no equivalencia pixel a pixel.

## Límites

La selección usa intersección con el suelo y pertenencia a celdas, no raycast de caras de cada malla.
Si una celda admite más de una entidad superpuesta, la precedencia de la proyección determina cuál
se selecciona. La cobertura de edificios usa la huella y no su mesh Blender. La lectura humana de
escala, materiales y coherencia de fachadas sigue pendiente; V.d no se cierra con estas capturas.
