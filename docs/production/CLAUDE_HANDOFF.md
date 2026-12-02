# Handoff para Claude Code

La entrega contiene los medios de la campaña de CHRONOS ÉON 01. Leé primero [WATCH_BIBLE.md](WATCH_BIBLE.md), [ART_DIRECTION.md](ART_DIRECTION.md) y [STORYBOARD.md](STORYBOARD.md). Los recursos públicos están bajo `/assets/chronos/`. Consultá [ASSET_MANIFEST.json](ASSET_MANIFEST.json) para rutas, alternativas, puntos focales y pesos exactos.

## Integración por capítulo

| Capítulo | Recurso primero | Mejora condicional |
|---|---|---|
| 01 · The Origin | `hero/origin-desktop.webp`, `mobile/origin-portrait.webp` y sus fuentes compactas | `video/origin.mp4` o `origin.webm`, `origin-mobile.mp4` en vertical. Silueta durante la entrada, poster cuando el medio no está listo. |
| 02 · The Heart of Time | `movement/heart-macro.webp`, con los detalles `train`, `regulator` y `rear-bridges` | `video/heart.mp4` o WebM. Reproducir bajo demanda, con controles si se repite. |
| 03 · Crafted to Perfection | Capas de detalle en `materials/` | `video/craft.mp4` o WebM para la corona y el bisel. Navegación explícita de macros. |
| 04 · Beyond Precision | `engineering/assembly-plate.webp` y `engineering/c01-diagram.svg` | `video/layers.mp4` o WebM, o secuencia para cambiar de etapa. Mantener el listado de piezas como texto accesible. |
| 05 · Make Time Yours | `configurator/{caja}-{correa}-{vista}.webp` | GLB opcional después de abrir «Inspeccionar en 3D». |
| 06 · The Final Moment | `hero/final-desktop.webp` / `mobile/final-portrait.webp` | `video/final.mp4` o WebM, `final-mobile.mp4` en vertical. |

## Comportamiento

- **Composición desktop.** Preservá 16:9 para las tomas abiertas. Reservá aproximadamente el 42 % izquierdo del hero para título. Focal de apertura al 70,2 % horizontal y 53,5 % vertical. El cierre repite el desplazamiento a la derecha.
- **Composición mobile.** Usá las tomas 3:4, con la esfera en el tercio inferior central. La correa ocupa parte del área superior en ambas piezas. Ubicá el copy en un bloque adyacente o sobre un fondo sólido. Evitá extender a pantalla completa con un recorte que tape asas o corona.
- **Carga inicial.** Usá sólo el poster responsive al cargar el hero. Pesos respectivos de 84,1 y 68,7 KiB en resolución completa. Las versiones compactas rondan 20–22 KiB. Reservá la proporción antes de cargar la imagen y diferí el resto de las escenas. Elegí una variante de codec por clip.
- **Movimiento.** El poster satisface el estado inicial, fallo de red, falta de autoplay y movimiento reducido. En esos casos mantené el texto y los controles manuales de inspección. Pausá video fuera de viewport. Para el despiece, el primer fotograma es el ensamblado y el último la apertura. Ofrecé pasos explícitos y usá la columna `timeSeconds` del manifiesto para sincronizar al video.
- **Interacción y texto.** Foco visible, botones con nombre accesible y estado seleccionado. La descripción de la imagen incluye la vista y el acabado. Los símbolos de color acompañan el nombre escrito. Alt sugerido de apertura «CHRONOS ÉON 01, caja de titanio oscuro y esfera parcialmente abierta, visto en tres cuartos». Alt sugerido de cierre «Reverso del CHRONOS ÉON 01, con fondo transparente y puentes del calibre C01 visibles».
- **Capítulo técnico.** Explicá el carácter conceptual de la arquitectura. El calibre C01 ilustra la cadena barrilete, tren, escape y volante. El despiece muestra capas. La especificación para fabricación, exactitud de marcha y cinemática de escape quedan fuera de la evidencia.

## Configurador

Combinación inicial `obsidian-carbon-front`. Caja `obsidian` (titanio oscuro), `titanium` (natural), `champagne` (acabado cálido). Correa `carbon` o `umber`, ambas del mismo caucho moldeado. Vista `front` o `back`. Precargá sólo la combinación inicial y, si el dispositivo lo permite, la vista alternativa de esa selección. Las doce imágenes tienen la misma resolución. Las opciones cambian el material, con la esfera grafito y la geometría fija.

`product/eon-01.glb` usa metros, eje +Y hacia las 12 y esfera hacia +Z. Los seis nodos editables son `case`, `strap`, `movement`, `dial`, `hands` y `crystal`. Los nombres del combinador coinciden con `KHR_materials_variants`. Si el cargador no aplica esa extensión, usá las imágenes para cambios de acabado o asigná explícitamente los materiales según el JSON interno del GLB. El vidrio usa transmisión e IOR. `textures/studio-light.hdr` es una opción de ambiente lineal para el visor. El GLB es estático, con 204.744 triángulos, 44 primitivas y 5,19 MiB. Cargalo sólo al solicitar el visor. El fallback es la imagen de la combinación seleccionada. Validá las extensiones en el cargador elegido.

## Fuentes y reproducción local

Las fuentes ejecutables están en [production/chronos](../../production/chronos/). `model.py` define geometría y materiales. `Studio.cs` define la luz, sombras, reflejos, cámara y óptica aproximada. `media.py` contiene los encuadres y la coreografía. Para regenerar desde la raíz con Python, NumPy, Pillow, .NET 8 y FFmpeg/FFprobe:

```powershell
$env:PYTHONDONTWRITEBYTECODE='1'
python production/chronos/media.py all
python production/chronos/export_glb.py
python production/chronos/editorial.py
python production/chronos/verify.py
```

`python production/chronos/media.py motion layers` vuelve a generar sólo el despiece en movimiento. Los intermedios de render se escriben en el directorio temporal del sistema. El comando de verificación reescribe el inventario medido. No hace falta instalar dependencias al consumir los medios exportados.

## Evidencia y límites

Las capturas y la rúbrica están en [VISUAL_QA.md](VISUAL_QA.md). La validación ejecutada decodificó todos los fotogramas de cada archivo, leyó el GLB de forma estructural y comprobó dimensiones, recuentos, geometría fuente y alternativas. La verificación de un cargador GLB, el aspecto de los SVG en navegador y las pruebas de la futura interfaz siguen pendientes. Los renders son CGI con reflejos y sombras aproximados. El build web, teclado, `prefers-reduced-motion` y Web Vitals corresponden a la integración.

