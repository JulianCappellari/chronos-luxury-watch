# QA visual · CHRONOS ÉON 01

Se revisó la entrega como biblioteca de medios de Creative Showcase. Las capturas corresponden a renders exportados y a muestras decodificadas de los MP4.

## Evidencia inspeccionada

| Área | Evidencia | Estado |
|---|---|---|
| Maestra y continuidad | [Vistas maestras](../../public/assets/chronos/product/master-views.webp) · frente, perfil, reverso, tres cuartos, apertura y corona. | PASS |
| Lectura y materiales | [Campaña](review/campaign.webp) y [moodboard](review/moodboard.webp) · contraste de titanio, champagne, caucho, zafiro y grano. | PASS |
| Configurador | [Matriz de doce vistas](review/configurator.webp) · alineación por cámara, diferencias de material y silueta estable. | PASS |
| Encuadres verticales | [375 y 390 px](review/mobile-375-390.webp) · corona y caja en cuadro. | PASS |
| Ingeniería | [Despiece anotado](../../public/assets/chronos/engineering/assembly-plate.webp) · seis piezas o capas señaladas sobre el render. | PASS |
| Apertura y cierre | [Apertura](review/motion-origin.webp), [cierre](review/motion-final.webp), [apertura móvil](review/motion-origin-mobile.webp), [cierre móvil](review/motion-final-mobile.webp). | PASS |
| Movimiento, materiales y capas | [Calibre](review/motion-heart.webp), [reflejos](review/motion-craft.webp) y [despiece](review/motion-layers.webp). | PASS |
| Integridad y peso | [Resultados medidos](review/checks.json). Se decodificaron los 12 archivos de video completos, con 886 cuadros en total. | PASS |
| GLB estructural | Índices, buffers, vértices, normales, cuantización y seis variantes comprobados. Grosor entre zafiros y 12 posiciones horarias verificados contra la fuente. | PASS |
| SVG | Tres archivos autocontenidos, estructura XML y recursos activos o externos revisados. La captura en Chromium falló al iniciar el proceso. | PASS estructural · NOT_RUN render navegador |
| GLB en visor | Apariencia del vidrio, extensión de variantes y rendimiento en un visor de destino. | NOT_RUN |
| Interfaz | Compatibilidad, teclado, movimiento reducido y Web Vitals dependen de la implementación futura. | NOT_RUN |

## Rúbrica Creative Showcase aplicada a los medios

- **S1–S3, S9–S10.** El reloj domina la escena inicial. La apertura asimétrica, el volante bajo el dial y el perfil de corona se reconocen entre fotos. El aire a izquierda en desktop conserva espacio para la composición editorial.
- **S4–S6, S8, S11.** Las láminas muestran serif editorial, marfil y acentos champagne. El detalle grabado se lee en macro. El lettering y los callouts de láminas requieren equivalente textual a tamaños pequeños. El texto en la futura página queda pendiente de revisión.
- **S7, S12.** Hay geometría compartida, superficies biseladas, transiciones de grano y contraste entre vistas de estudio y macros. El borde de sombra en el macro del tren y los reflejos en el zafiro conservan aproximaciones visibles al ampliar. El despiece ilumina el zafiro para que se distinga del fondo.
- **D1–D2, D4, D8.** Inicio, puntos intermedios y fin disponibles para cada clip. El revelado combina desplazamiento de cámara, luz y exposición. Las hojas mantienen agujas y corona estables durante el giro y muestran movimiento independiente en el tren. Las dos versiones verticales se encuadraron por separado.
- **D3, D5–D7, D9–D10.** Las alternativas estáticas están presentes. Interacción, texto superpuesto, estabilidad de layout y fluidez en navegador requieren la integración.

## Correcciones y alcance de la verificación

1. Primera revisión de la hoja maestra. Se desplazaron tornillos e inscripción del reverso, se redujo el lavado del titanio y se suavizó el muestreo de sombras.
2. Revisión de campaña. Se corrigió la salida de cuadro del zafiro delantero durante el despiece y se separó el zafiro trasero para poder identificarlo. Se regeneraron el clip, poster, secuencia y lámina.
3. Verificación final de 138 recursos. Los 12 archivos de video tienen una única pista de imagen, espacio BT.709 y 24 fps. La prueba de diferencias de luminancia entre cuadros detecta cortes anómalos en los clips, complementada con inspección de muestras. El rango observado de diferencia máxima fue de 0,33 a 4,42 niveles sobre 255 en los proxies analizados. No es una medición de FPS en navegador.

La validación mecánica de fabricación queda fuera de este alcance. La separación de capas es una representación de campaña. Los macros muestran superficies de CGI y no verifican refracción física, tolerancias, ausencia de colisiones o rendimiento cronométrico. La secuencia usa dientes y relaciones de giro ilustrativos. El GLB conserva la malla ensamblada estática.

## Capacidades verificadas

Python 3.12.4, Pillow 13, NumPy, .NET SDK 8.0.204, FFmpeg y FFprobe. Herramientas adoptadas para modelado paramétrico, render CPU local, WebP, H.264, VP9, texturas y exportación. El entorno ofrecía generación de imágenes, pero el ensamblado y los reflejos debían seguir exactamente la misma malla entre tomas. Blender, generador de video, `gltf-transform` y `gltfpack` no se encontraron. La compactación del GLB se hizo mediante deduplicación, índices de 16 bits y normales cuantizadas. El HDRI se creó localmente. No se descargaron recursos visuales ni se contrató un servicio de render.
