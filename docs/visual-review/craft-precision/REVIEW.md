# CHRONOS ÉON 01 · Tercera iteración: Craft → Precision

3 de diciembre de 2026. Base de comparación: el árbol local previo a esta iteración (HEAD `5ee3b3c` más los cambios sin commitear del Director's Cut), exportado a una carpeta aparte y servido en paralelo. Entrega local, sin desplegar.

[Comparativa desktop](comparison-craft-precision-desktop.webp) · [Comparativa móvil](comparison-craft-precision-mobile.webp) · [Clip de scroll real, base e iteración 3 lado a lado](scroll-comparison.mp4) · [Clip base](base-scroll.webm) · [Clip nuevo](new-scroll.webm) · [Hojas de contacto](_sheet-new-desktop.png) · [Precision a 320/390/1440](_sheet-new-ui-mobile.png) · [Macro de Heart](macro/_real-size-crop.png)

## 1. Craft → Precision

**Antes.** La última lámina de Craft (correa y asa) salía deslizándose y dejaba un panel grafito vacío; Precision entraba desde abajo con el reloj cerrado en otro encuadre, otra escala y otro fondo.

**Ahora.** El rasgo común es la unión de la correa con las asas en las 12, la misma que cierra Craft y la que abre Precision. Con el estudio local y la malla del mismo ÉON 01 se renderizó un **retroceso de cámara real** de 16 fotogramas: el primero usa la cámara de `materials/strap-and-lug`, el último la cámara del fotograma 00 de `layers`. A medida que la cámara se aleja se ve la caja completa, el cristal y el dial, y al final la correa se disuelve en la misma pose sin correa con la que arranca Precision.

- **Encuadre y escala.** El recuadro del plano se interpola hasta coincidir con el visor de Precision; se mide en el DOM, no se duplica en CSS. La prueba E2E verifica que ambos rectángulos coinciden a ≤ 3 px al terminar el tramo.
- **Dirección.** El corte seco se sustituye por un pasaje continuo: la cámara se aleja a lo largo del eje de las asas y el texto de Craft se retira mientras el fondo pasa de obsidiana a grafito.
- **Traspaso.** Precision se solapa con el último 100 svh de Craft y permanece oculto hasta que su propia fijación empieza (`data-live`, calculado desde la geometría del documento). El encabezado sigue diciendo *Crafted to perfection* hasta ese momento.
- **Scroll.** Craft pasa de 2,8 a 3,6 alturas de scroll en desktop y de 2,4 a 3,1 en móvil; las cuatro láminas conservan su longitud.
- **Estática.** Con movimiento reducido o sin JavaScript se muestra una figura con el último fotograma del retroceso (`sequences/bridge/15.webp`), un pie explicativo y las seis capas de Precision. Con ahorro de datos no se pide ningún fotograma del puente.
- **Móvil.** El mismo recorrido; el recuadro pasa del plano 4:3 al visor 16:9 de Precision (ver comparativa móvil).

Producción: `python production/chronos/bridge.py` (16 fotogramas WebP de 960 × 540, ~0,5 MiB en total, cargados al pasar la segunda lámina con tres descargas en paralelo y baja prioridad). El inventario pasa de 172 a **188** archivos con hash verificado.

## 2. Jerarquía de Precision

| | Antes | Ahora |
| --- | --- | --- |
| Capas | Lista de texto sin interacción; la explicación estaba bajo el visor | Seis botones. La capa activa lleva su explicación junto al nombre, con borde de acento y `aria-current="step"` |
| Móvil | Lista oculta; solo «Previous / Next» | Raíl de seis objetivos de 44 px (01–06), leyenda con nombre y texto, «Previous / Next» |
| Teclado | Flechas en el visor | Además, foco móvil sobre las seis capas: flechas, Inicio y Fin |
| Tamaños | Etiquetas de 12 px | Mínimo 14 px en etiquetas, rótulo del visor y controles |
| Desborde | «Next layer» invadía el visor a 1440 px | Columna de controles de ≥ 320 px y etiquetas cortas (el nombre accesible sigue siendo «Next layer») |

Comprobado con Playwright a 320, 390 y 1440 px: alcanzar las seis capas con puntero o toque, foco visible, ningún desbordamiento horizontal, todos los controles dentro de la ventana. Objetivo táctil mínimo medido: 62 × 44 px (móvil), 126 × 40 px (desktop con puntero fino).

## 3. Plano macro: Heart

El close-up con más límites de CGI era el de los engranajes de Heart: reflejos escalonados sobre el suelo oscuro y dientes con borde dentado. Causa: el volumen de sombra del estudio (152 unidades sobre una trama de 1040 px) es demasiado grueso para un plano con lente 3,05.

Se probaron cuatro variantes con el mismo encuadre (`production/chronos/macro_study.py`): base, supersampling 2×, 2× con trama de sombra de 64 unidades y 2× con 48. La variante **d (2× y 48 unidades)** da reflejos continuos y dientes limpios sin perder sombras: la diferencia respecto a la base se concentra en los bordes. Se integró solo tras comparar a tamaño real (1296 × 810 en pantalla de 1440), ver [recorte 1:1](macro/_real-size-crop.png). `movement/heart-macro.webp` pasa de 157,1 a 157,5 KiB. El volumen de sombra es opt-in (`CHRONOS_SHADOW_VOLUME`); el valor por defecto del estudio no cambia.

No se tocaron las texturas de profundidad y máscara de este plano ni el vídeo de Heart; el póster ahora es algo más nítido que el primer fotograma del clip.

## Verificación

| Comprobación | Resultado |
| --- | --- |
| `npm run typecheck`, `npm run lint` | sin errores |
| `npm test` | 74 pruebas unitarias |
| `npm run build`, `npm run budgets`, `npm run csp` | JS de primera carga 167,2 KiB gzip (límite 170; +2,8 KiB), CSS 9,0 KiB, HTML 10,9 KiB; CSP sin violaciones con shader |
| `node scripts/gen-asset-manifest.mjs --verify-hashes` | 188 hashes coinciden |
| Playwright (Chromium, desktop y móvil) | 72 aprobadas, 26 omitidas por plataforma; 2 fallos bajo carga de tres workers (saltar intro del hero y el tiempo límite de axe) que pasan solos; fallo esperado de rAF en reposo |

Pruebas nuevas en `tests/e2e/craft-precision.spec.ts`: retroceso activo y traspaso con rectángulos coincidentes, vuelta atrás, enlaces a capítulos, seis capas por puntero/toque/teclado, ajuste a 320/390/1440, ahorro de datos y movimiento reducido.

## Límites

- Los clips y las capturas son de Chromium con GL por software: no sirven para FPS ni INP. Falta GPU real, Safari/Firefox y lector de pantalla.
- El plano de la correa y la caja a gran escala conserva la geometría simplificada del modelo; el retroceso la oculta con movimiento, no la corrige.
- Los callbacks de ScrollTrigger en reposo (la prueba de animation frames en reposo) siguen fallando como antes: no se investigaron ni se modificaron.
- El eje de despiece no se dibuja como línea propia: la continuidad se apoya en la cámara y en el encuadre, no en una línea vectorial.
