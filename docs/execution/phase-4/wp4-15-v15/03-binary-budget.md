# WP4.15-V15.3 — Auditoría de PNG fuera de presupuesto

Fecha: 2026-12-12
Estado: **PASS — cuatro excepciones nominales autorizadas y verificadas; límite global intacto**

## Inventario

El límite de D-081 sigue en 1.048.576 bytes por archivo. `pnpm art:binaries:check` falla sólo por estos cuatro PNG:

| Archivo | Bytes | Dimensiones | SHA-256 | Uso/localización |
| --- | ---: | --- | --- | --- |
| `Ficha de personajes de Landlord.png` | 2.064.918 | 1536×1024, RGB8 | `6917c1a705aedb63cc675113767e55ebed2af461f077dfd54a32aa99996c00f6` | Fuente gráfica raíz; no aparece referenciada por código/manifiestos actuales |
| `Plantilla de personajes de Landlord.png` | 2.127.817 | 1536×1024, RGB8 | `cfe08ae90951a4de9197f50537fce31f8e13b92347975c8b22abfb9e59974155` | Fuente `user_supplied`; el manifest de personajes conserva el hash y genera una copia runtime WebP |
| `docs/art/landlord-ui-art-kit-v1/previews/demo-dia-1920x1080.png` | 1.723.865 | 1920×1080, RGB8 | `fd52aad785304a7936a0b1c8600cf14056cf5d128cfbab41b42036e61d4f656d` | Previsualización documental; no es recurso runtime |
| `docs/art/landlord-ui-art-kit-v1/previews/demo-noche-1920x1080.png` | 1.408.148 | 1920×1080, RGB8 | `a02427a7a3f9672a769074ca8812344cd33675c785eb768a5883a52af0fb9d3` | Previsualización documental; no es recurso runtime |

El informe del kit ilustrado confirma que estos cuatro archivos ya estaban versionados y que el kit no aporta una licencia separada. El manifiesto de personajes declara `license: not_stated`; la corrección del presupuesto no cambiaría esa limitación de procedencia.

## Optimización probada

`optipng -o2` sobre copias temporales aplica reescritura PNG sin pérdida. Los cuatro archivos optimizados siguen excediendo el máximo:

| Archivo | Bytes tras `optipng -o2` | Ahorro |
| --- | ---: | ---: |
| Ficha | 1.912.364 | 152.554 (7,39 %) |
| Plantilla | 1.997.618 | 130.199 (6,12 %) |
| Demo día | 1.632.036 | 91.829 (5,33 %) |
| Demo noche | 1.321.105 | 87.043 (6,18 %) |

Las copias de prueba viven en `/tmp/wp415-v15-png/`. Los originales y sus hashes permanecen intactos. La reescritura sin pérdida no puede satisfacer el límite. No se redujeron resolución ni calidad.

## Decisión aplicada

El usuario autorizó el 2026-12-12 añadir excepciones nominales para estos cuatro paths manteniendo el límite de 1 MiB. `docs/art/BINARY-ALLOWLIST.json` registra cada path, el motivo, bytes originales y SHA-256. `maxBinaryBytes` continúa en 1.048.576 bytes. La excepción de `Plantilla de personajes de Landlord.png` sólo resuelve el gate de tamaño; no cambia que su manifiesto declare `license: not_stated`.

## Verificación

- `pnpm art:binaries:check`: PASS tras registrar exactamente estas cuatro nuevas excepciones; el tope sigue siendo 1.048.576 bytes.
- No se modificaron manifiestos, referencias visuales, licencia ni recursos runtime.
- Las excepciones no certifican licencia, calidad artística ni promoción a runtime.
