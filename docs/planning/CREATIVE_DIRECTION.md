# CHRONOS ÉON 01 — Dirección creativa, storyboard y estrategia de recursos

> Fase: planificación (Opus). Fuente de verdad de producto físico: [WATCH_BIBLE](../production/WATCH_BIBLE.md). Paleta y luz base: [ART_DIRECTION](../production/ART_DIRECTION.md). Este documento **no** repite esos contratos: los extiende a la experiencia web.
> Estados: `VERIFIED` = inspeccionado en esta sesión; `DOCUMENTED` = sólo declarado por Codex; `PROPOSED` = decisión de este plan.

---

## 1. Auditoría de la producción de Codex (VERIFIED)

### 1.1 Método
Se abrieron visualmente: `hero/origin-desktop`, `hero/final-desktop`, `mobile/origin-portrait`, `product/master-views`, `movement/heart-macro`, `materials/crown-titanium`, `configurator/obsidian-carbon-front`, `engineering/assembly-plate`, `textures/origin-desktop-depth`, `textures/origin-desktop-mask`, `textures/heart-macro-mask` y las hojas de revisión `campaign`, `configurator`, `motion-origin`, `motion-heart`, `motion-layers`. Se parseó el JSON interno del GLB y se ejecutó `ffprobe` sobre los videos. Inventario físico: 138 archivos bajo `public/assets/chronos/` (coincide con el manifiesto).

### 1.2 Qué existe físicamente

| Familia | Archivos | Resolución real | Veredicto |
|---|---|---|---|
| Hero desktop | `origin-desktop`, `origin-silhouette`, `final-desktop` (+compact) | 1920×1080 (silueta 1440×810) | **T1 utilizable.** Composición con aire a la izquierda correcta. |
| Hero mobile | `origin-portrait`, `final-portrait` (+compact) | 900×1200 | **T1 utilizable.** Correa ocupa el tercio superior: el texto no puede ir encima. |
| Mapas del hero | `origin-desktop-depth.png`, `origin-desktop-mask.png` | 1920×1080, alineados píxel a píxel con el poster | **T1.** Habilitan relighting 2.5D por shader. La profundidad muestra facetado leve; suficiente para luz rasante suave, no para parallax fuerte. |
| Macros movimiento | `heart-macro` 1600×1000, `train`, `regulator`, `rear-bridges` 1440×920 | ver columna | **T2.** `heart-macro` presenta *aliasing* en escalera en la sombra de la aguja horaria y en los reflejos del fondo oscuro; el espiral es un set de círculos concéntricos, no una espiral. Usables a tamaño ≤ nativo, nunca a zoom extremo. |
| Macros materiales | `crown-titanium`, `bezel-and-sapphire`, `lances`, `strap-and-lug` 1500×950; `buckle` 1400×900 | ver columna | **T2.** Corona y lanzas son los mejores. `buckle` es geometría muy simple (marco de 8 caras): **no se usa como protagonista**. |
| Configurador | 12 × 900×1080 | caja ≈ 30 % del ancho de la imagen | **T1 para selección, T3 para zoom.** Mismo encuadre en las 12 vistas (VERIFIED en la matriz). Hebilla obsidian y titanium aparece plateada en ambas: inconsistencia menor con la Watch Bible (hebilla "titanio oscuro"). |
| Ingeniería | `layers.webp` 1680×1000, `assembly-plate.webp` 1740×1310, `c01-diagram.svg` | — | `layers` **T1**. `assembly-plate` tiene **texto rasterizado** (títulos y etiquetas): no usar como fuente de información; las etiquetas irán en DOM. SVG con `<title>/<desc>` y texto propio: usable inline. |
| Videos | origin, heart, craft, layers, final (MP4 H.264 + WebM VP9), origin-mobile y final-mobile (MP4 540×720) | **1152×648**, 24 fps, 2,5–3,5 s, sin audio, heart ≈ 4,8 Mb/s | **T2.** Resolución insuficiente para pantalla completa ≥ 1440 px en pantallas densas (≈ 2,5× de ampliación en DPR 2). Sin keyframes densos: **no aptos para scrubbing**. |
| Secuencias | origin 15, heart 12, craft 11, layers 20, final 14 frames | 960×540 | **T2.** Pocas imágenes por segundo de scroll. Sólo `layers` (20) es apta para scrub, con interpolación por fundido entre frames contiguos. |
| Modelo 3D | `product/eon-01.glb` 5,19 MiB, 204.744 triángulos, 6 nodos (`case`, `strap`, `movement`, `dial`, `hands`, `crystal`), `KHR_materials_variants` (6 variantes), transmisión + IOR | **0 texturas, 0 imágenes, 0 animaciones** (VERIFIED: JSON del GLB) | **T3 / pendiente de gate.** Materiales PBR por factor plano; en tiempo real se verá más plano que los renders. Los mapas `titanium-normal/roughness` y `rubber-*` existen como PNG sueltos pero **no están asignados ni hay UVs verificadas**. |
| Ambiente | `studio-light.hdr` 512×256 | — | Resolución baja: útil para reflejos difusos, no para reflejos nítidos. |
| Máscara macro | `heart-macro-mask.png` | 1600×1000 | **Defecto: imagen completamente blanca** (VERIFIED). No sirve como máscara. |
| Marca | `chronos-wordmark.svg`, `chronos-emblem.svg` | vector | **T1.** Aptos para DrawSVG si sus trazos son paths (verificar en F4-05). |

### 1.3 Respuestas explícitas
- **¿Existe modelo 3D maestro?** Sí, como malla compartida en `production/chronos/model.py` (fuente) y `eon-01.glb` (exportación estática). La fuente es reproducible con Python/NumPy/.NET; no hay Blender.
- **¿Qué soporta zoom extremo?** Nada. Ningún raster supera 1920 px de ancho y los macros muestran aproximaciones del renderer al ampliar. **Regla del plan (ADR-16): en reposo, la ampliación = píxeles de dispositivo mostrados / píxeles nativos no supera 1,5× en stills macro, 1,6× en stills abiertos y 1,6× en video; las transiciones activas (iris, barridos) están exentas.** En pantallas DPR2 esto limita el ancho CSS de los macros (p. ej., lámina de 1500 px → máx. 1125 CSS px).
- **¿Continuidad suficiente?** Sí en geometría, hora (10:08), corona, abertura y paleta (VERIFIED entre hero, configurador y macros). La continuidad *de cámara* entre clips no existe: cada clip es un plano independiente; la continuidad la debe construir la web (sección 4).
- **Provisionales:** `buckle`, `heart-macro-mask`, `assembly-plate` como fuente textual, el GLB para inspección en vivo.
- **Limitaciones de herramientas de Codex** (DOCUMENTED + VERIFIED en su QA): renderer CPU propio con sombras y reflejos aproximados, sin Blender, sin `gltf-transform`/`gltfpack`, Chromium headless falló en su entorno.

### 1.4 Clasificación de fidelidad y consecuencia para el diseño
La biblioteca es **CGI de estudio estilizado, coherente y original**, no macrofotografía fotorrealista. Si la web la presenta como si fuera fotografía Apple a pantalla completa, el resultado delatará las aproximaciones (rúbrica S7). Por eso la dirección artística:
1. **Nunca amplía** un raster por encima de la regla anterior; las tomas abiertas viven dentro de composiciones con aire, no recortadas al máximo.
2. **Pone la calidad cinematográfica en la luz, el ritmo y la continuidad** (lo que la web sí controla), no en el zoom.
3. **Deja un contrato de reemplazo**: todos los recursos se resuelven por manifiesto; si Codex entrega versiones mejores, entran sin tocar código (ver §7).

---

## 2. Benchmark: qué hace cinematográfica una experiencia de producto

Principios, no copias. Ninguna afirmación de esta tabla describe el código de un sitio concreto.

| Principio de dirección | Técnica de implementación | Recurso necesario | Complejidad | Costo de rendimiento | Resultado esperado |
|---|---|---|---|---|---|
| El producto es el único protagonista de cada plano | Composición asimétrica con reserva de aire medida; una sola idea por pantalla | Posters con focal conocido (manifiesto) | Baja | Nulo | Lectura inmediata del objeto |
| La luz cuenta la historia | Relighting 2.5D sobre poster con mapa de profundidad; barridos de luz en DOM | Poster + depth + mask alineados | Media-alta (shader) | 1 contexto WebGL2, 1 draw call | El reloj "aparece" por la luz, no por un fade |
| Continuidad espacial entre escenas | Un elemento compartido cruza el corte (la línea de luz; el zafiro como portal) | Coordenadas del dial en el poster | Media | Transform/clip-path, GPU barata | Sin cortes en negro entre capítulos |
| El usuario controla el tiempo | Scrub ligado al scroll sólo donde la transformación *es* el contenido (despiece); el resto se dispara y se puede repetir | Secuencia de frames ordenada | Media | Canvas 2D, decode de 20 imágenes | Sensación de manipular la pieza |
| Ritmo: tensión y reposo | Alternar planos pinneados con tramos de lectura libre; variar escala (abierto → macro → técnico → abierto) | Mezcla de video, stills y SVG | Baja | — | Sin monotonía (S12) |
| Tipografía como cámara | Titulares que entran sincronizados con la luz (SplitText por líneas), escala extrema contra cuerpo pequeño | Fuente display autoalojada | Media | Reflow controlado tras carga de fuente | Jerarquía editorial, no de plantilla |
| Lo técnico es bello | Líneas que se dibujan (DrawSVG) conectando piezas reales con nombres reales | SVG propio + frames del despiece | Media | Barato | Explicación sin infografía genérica |
| Accesible sin perder la obra | Cada escena tiene un equivalente estático completo | Posters por escena | Baja | Reduce costo | Reduced-motion es una edición, no un error |

### 2.1 Errores que este plan prohíbe (y cómo se evitan)

| Error | Prevención concreta |
|---|---|
| Hero estático con fade-in | El hero se revela por luz (shader) o por el clip de revelado; ningún fade de opacidad global como evento principal. |
| Secciones repetitivas | Cada capítulo tiene cámara, escala y mecánica distintas (tabla §4.1). |
| Exceso de tarjetas | Prohibidas las grillas de tarjetas. Los macros son láminas a sangre que se revelan una a una. |
| Animaciones desconectadas | Un solo motor DOM (GSAP) y un registro de escenas con orden de refresh (TECH_ARCHITECTURE §5). |
| Geometría procedural simplificada | No se generan relojes ni piezas en código. El 3D en vivo sólo entra si pasa el gate visual (ADR-07). |
| Macro de baja fidelidad | Regla de ampliación máxima + exclusión de `buckle` como protagonista. |
| Neón genérico | Paleta cerrada (obsidiana, grafito, titanio, champagne, marfil, rubí). Sin glow de color saturado; la única "emisión" es luz blanca cálida. |
| Transiciones sin continuidad | Cada salida de capítulo define el elemento que hereda la entrada siguiente. |
| Acumulación de librerías | Stack cerrado (ADR-03..ADR-09). Las bibliotecas de la guía no adoptadas tienen motivo escrito. |
| Calidad declarada sin inspección | Gate visual con capturas y fotogramas (ACCEPTANCE_CRITERIA §4). |

---

## 3. Dirección artística definitiva — concepto «MERIDIAN»

### 3.1 Concepto
**Una sola franja de luz recorre la película; donde toca, el tiempo se vuelve visible.**

Un reloj se lee por reflejos: las agujas y los índices sólo existen cuando la luz los encuentra. La fotografía de alta relojería es, literalmente, esculpir con una franja de luz sobre metal. Codex ya construyó sus renders con una key rectangular que se desplaza (−78° → −47° en el revelado). La web convierte esa franja en **el personaje que conecta los seis capítulos**: el *meridiano*.

**Prueba de pertinencia.** La metáfora nace del objeto (lectura por luz), del oficio (fotografía de estudio de relojes) y del propio material producido (la key móvil de los renders). No serviría igual para una zapatilla ni para un SaaS.

### 3.2 Identidad visual
- **Línea meridiana**: trazo de 1 px (DPR-aware) de marfil a champagne con halo blanco cálido de 24–48 px, opacidad ≤ 0,35. Aparece en: revelado (barrido de luz), corte de láminas macro (borde del barrido), subrayado final del wordmark.
- **Iris de zafiro**: el círculo del zafiro frontal funciona como portal de la cámara hacia el mecanismo (capítulo 2).
- **Hora fija 10:08** como marca: el índice de capítulo se representa con 12 marcas horarias; el capítulo activo se marca con el doble índice de las 12 (rima con la esfera).
- Emblema de tres órbitas y wordmark de Codex sin modificar.

### 3.3 Sistema cromático (tokens; hex de ART_DIRECTION)

| Token | Hex | Uso | Contraste verificado contra `obsidian` (cálculo WCAG) |
|---|---|---|---|
| `--c-obsidian` | `#080A0D` | Fondo general, negro de contacto | — |
| `--c-graphite` | `#191D23` | Fondo de capítulos técnicos (4) y configurador | — |
| `--c-gunmetal` | `#353C45` | Líneas de grilla, separadores, bordes inactivos | 1,9:1 (no usar para texto) |
| `--c-titanium` | `#969FA8` | Texto secundario, metadatos | ≈ 7,4:1 |
| `--c-champagne` | `#C9A574` | Acento: estado seleccionado, líneas técnicas, índice activo | ≈ 8,9:1 |
| `--c-ivory` | `#EEE8DA` | Titulares y cuerpo | ≈ 16:1 |
| `--c-ruby` | `#773444` | Sólo micro-acento (rubíes del calibre en el diagrama); nunca texto | 2,1:1 (decorativo) |

Los valores de contraste son PROPOSED (cálculo aproximado); F1-01 los verifica con script y los registra. Regla: **champagne es escaso** (≤ 5 % de la superficie por pantalla); es lo que señala "aquí hay algo vivo".

Temperatura por capítulo: 1 frío-neutro → 2 frío azulado (grafito) → 3 neutro con luz rasante → 4 grafito técnico → 5 neutro de estudio → 6 cálido (el poster final ya tiene fondo más cálido, VERIFIED).

### 3.4 Tipografía
- **Display**: Instrument Serif (Regular + Italic), autoalojada vía `@fontsource/instrument-serif` 5.3.0. Titulares de capítulo en escala extrema: `clamp(3.25rem, 7.2vw + 1rem, 10.5rem)`, interlineado 0,92, tracking −0,02em.
- **Texto y datos**: Inter variable (`@fontsource-variable/inter` 5.3.0), 400/500/600, `font-feature-settings: "tnum", "ss01"` en especificaciones.
- **Sin monoespaciado decorativo** (rúbrica S11). Overlines en Inter 500, 0,75rem × tracking 0,18em en mayúsculas, color titanium, sólo como rótulo de capítulo ("02 — THE HEART OF TIME").
- Escala (rem): 0.75 · 0.875 · 1 · 1.125 · 1.375 · 1.75 · 2.5 · 3.5 · display. Cuerpo mínimo 1rem (16 px); línea 60–68 caracteres.
- Subsets: latin + latin-ext (É de ÉON). `font-display: swap` con métricas de respaldo ajustadas (`next/font/local` + `adjustFontFallback`).

### 3.5 Escala, jerarquía y composición
- Grilla de 12 columnas, contenedor máximo 1440 px, márgenes `clamp(20px, 5vw, 96px)`, gutter 24 px (desktop) / 16 px (mobile).
- Jerarquía fija por pantalla: **1) reloj, 2) titular, 3) una frase, 4) controles**. Nunca dos titulares visibles a la vez.
- Desktop: el reloj ocupa el tercio derecho (focal 70,2 % × 53,5 % del poster, DOCUMENTED + VERIFIED visualmente) y el texto vive en las columnas 1–5.
- Mobile: el reloj ocupa la mitad inferior; el texto en bloque sólido superior (la correa del poster vertical ocupa esa zona, VERIFIED).

### 3.6 Iluminación y materiales en la web
- La web **no inventa luz** sobre los renders salvo en el hero, donde el shader usa la profundidad real del render. En otros capítulos la luz se expresa con la línea meridiana (DOM) y con el contenido ya iluminado de los clips.
- Materiales: el titanio, el champagne y el caucho se muestran sólo en recursos de Codex. Ninguna textura CSS imita metal.

### 3.7 Relación texto–producto
El texto nunca se superpone al reloj. Si una composición lo obliga (mobile, capítulo 2), el texto va sobre un fondo sólido o degradado opaco ≥ 85 % que garantiza AA, y la caja de texto se ubica en la zona sin producto según el focal del manifiesto.

### 3.8 Estados interactivos
- Foco: anillo de 2 px champagne + offset 3 px sobre obsidiana (contraste del indicador ≥ 3:1 contra adyacentes, WCAG 2.4.13 de referencia).
- Hover (sólo `pointer: fine`): la línea inferior del control se dibuja de izquierda a derecha (240 ms, `power2.out`) — es la línea meridiana en miniatura.
- Seleccionado: índice doble champagne (dos trazos verticales, rima con el 12 doble) + `aria-checked`.
- Deshabilitado: titanium al 50 %, sin hover.
- Cargando: la imagen anterior permanece; un hilo meridiano recorre el borde inferior del visor (indeterminado, 1,2 s loop, se detiene con reduced-motion).
- Error: mensaje en texto ivory sobre grafito con acción "Reintentar"; nunca un recuadro rojo.

### 3.9 Elementos icónicos (firma)
1. **Ignición meridiana** (hero): la luz descubre el reloj.
2. **Iris de zafiro** (transición 1→2): la cámara entra por el cristal.
3. **Revelado por barrido** (capítulo 3): cada macro se "revela" bajo la línea de luz, como un escáner de estudio.
4. **Tiempo desarmado** (capítulo 4): el despiece bajo el control del scroll, con líneas que se dibujan hacia cada pieza.
5. **Cierre del meridiano** (capítulo 6): la línea vuelve, cruza la pantalla y se convierte en el subrayado del wordmark.

**Momentos extraordinarios obligatorios: 1, 2 y 4** (mecánicas diferentes: shader relighting, portal por clip-path, scrub de frames con dibujo vectorial). 3 y 5 son refuerzos.

---

## 4. Storyboard cinematográfico completo

### 4.1 Mapa de ritmo

| # | Capítulo | Mecánica principal | Escala | Pin | Duración de scroll (desktop / mobile) | Motor |
|---|---|---|---|---|---|---|
| 1 | THE ORIGIN | Ignición por shader al cargar + luz que sigue al puntero | Plano abierto | No (hero de 100svh) | — | WebGL2 propio + GSAP |
| 1→2 | Transición | Iris de zafiro | Abierto → macro | Sí | 120vh / 90vh | GSAP ScrollTrigger (clip-path) |
| 2 | THE HEART OF TIME | Clip de calibre + lectura en 3 estaciones | Macro | Sí (lectura) | 180vh / 140vh | Video + GSAP |
| 3 | CRAFTED TO PERFECTION | Láminas reveladas por barrido meridiano | Macro de material | Sí | 4 × 70vh / 4 × 60vh | GSAP (clip-path) + video |
| 4 | BEYOND PRECISION | Despiece en scrub + líneas dibujadas + diagrama C01 | Técnico | Sí | 260vh / 200vh | Canvas 2D + GSAP DrawSVG |
| 5 | MAKE TIME YOURS | Configurador | Estudio | No | libre | React + CSS (+ 3D opcional) |
| 6 | THE FINAL MOMENT | Clip de reverso + cierre meridiano + wordmark | Abierto, cálido | Breve | 100vh / 100vh | Video + GSAP DrawSVG |

Alternancia: abierto → portal → macro → macro material → técnico → interactivo libre → abierto. No hay dos capítulos contiguos con la misma escala y mecánica (S12, D1).

### 4.2 Capítulo 1 — THE ORIGIN

- **Objetivo emocional:** silencio y expectativa; el objeto "nace" de la oscuridad.
- **Objetivo comercial:** identificación inmediata de marca y producto (CHRONOS ÉON 01) en < 3 s; establecer el nivel de oficio del autor.
- **Asset protagonista:** `hero/origin-silhouette.webp` (estado oscuro) + `hero/origin-desktop.webp` (estado iluminado) + `textures/origin-desktop-depth.png` + `origin-desktop-mask.png`. Mobile: `mobile/origin-portrait.webp` + `video/origin-mobile.mp4`.
- **Textos:** overline "CHRONOS — ÉON 01"; titular "Time, revealed by light." (2 líneas); frase "A hand-wound mechanical calibre, built around the light that reads it."; indicador de scroll "Scroll to enter the mechanism" (texto, no flecha animada infinita). Copy final en `src/content/copy.ts` (supuesto A-01: inglés).
- **Cámara y encuadre:** cámara fija; el movimiento es de la luz. Reloj a la derecha (focal 70,2 % / 53,5 %), `object-fit: cover` con `object-position` igual al focal; en 1440×900 el reloj nunca queda a menos de 48 px del borde derecho (criterio verificable).
- **Estados:**
  - Inicial (t=0): silueta oscura (`origin-silhouette`), titular invisible (`clip-path` por línea), header invisible.
  - Intermedio (t≈1,1 s): la franja de luz cruza la caja de izquierda a derecha; los píxeles tocados pasan del estado silueta al estado iluminado según `lightBand(depthNormal)`; la primera línea del titular aparece cuando la franja pasa el 40 %.
  - Final (t≈2,4 s): poster iluminado completo (mezcla = 1), titular completo, header visible. Idle: la luz sigue al puntero con ±6° de deriva y amortiguación 0,08 (sólo `pointer: fine`).
- **Transformaciones:** uniform `uSweep` 0→1 (posición de la franja), `uReveal` 0→1 (mezcla final), `uPointer` (vec2, amortiguado). Titular: líneas `yPercent 110→0`, `clip-path inset(0 0 100% 0)→inset(0)`.
- **Easing / timing:** `uSweep` 1,6 s `power2.inOut` desde 0,35 s; titular stagger 0,12 s `expo.out` 1,1 s; `uReveal` 0,6 s `power1.out` al terminar el barrido; header 0,48 s `power3.out` a los 2,0 s.
- **Scroll behavior:** no pinneado. Al scrollear el primer 30 % del hero, el titular sube con parallax 0,85× y el shader pasa a render-on-demand detenido.
- **Interacciones:** puntero mueve la luz (desktop); en touch no hay seguimiento (sin gyro). Botón "Skip intro" (visible tras 400 ms, foco accesible) completa la timeline al instante.
- **Entrada:** carga de página. El HTML estático contiene **el poster iluminado** (`origin-desktop`, que además es la textura `uLit` del shader: una sola descarga) como capa base y candidato LCP; un script inline mínimo en `<head>` agrega la clase `js-motion` a `<html>` si hay JS y no hay `prefers-reduced-motion`/toggle reducido; sólo con esa clase se superpone la silueta oscura (`origin-silhouette`, 28 KB) antes de la primera pintura. Así, sin JS o con reduced motion se ve el reloj iluminado, nunca una pantalla oscura. El shader toma el control cuando sus 4 texturas están decodificadas (máx. 1,2 s; si excede, la silueta se retira con un fundido de 0,4 s al poster iluminado y se registra `hero:shader-timeout`).
- **Salida:** el dial se convierte en el iris (ver 4.3).
- **Mobile:** sin shader (no existe depth para el poster vertical). Poster `origin-portrait` con `srcset` (`-compact` 540w / completo 900w, el navegador elige 900w en DPR ≥ 2 para respetar ADR-16) como LCP; al estar decodificado, se reproduce `origin-mobile.mp4` una vez (muted, playsinline) y queda en su último frame; titular sobre bloque sólido superior (obsidiana 92 %) en la mitad superior, reloj en la inferior.
- **Reduced motion:** poster iluminado estático, titular visible, sin video, sin shader.
- **Fallback estático / sin JS:** `<picture>` con `origin-desktop` / `origin-portrait` + titular en HTML. Sin WebGL2 (desktop, motion completo): `video/origin.mp4`/`webm` una vez con poster `origin-silhouette`.
- **Riesgos:** facetado de la profundidad visible en la luz (mitigación: suavizado gaussiano de 2 pasos del normal en shader y amplitud de luz ≤ 0,6); contexto WebGL perdido (handler restaura poster); textura de 1920×1080 ×4 = memoria GPU ≈ 33 MB (aceptable; liberar al salir del capítulo 2).
- **Aceptación visual:** fotogramas t=0 / t=1,1 / t=2,4 s sin banding visible en el fondo, sin halo alrededor de la máscara, titular legible en todos los fotogramas en que es visible (contraste ≥ 4,5:1 medido sobre el fondo real), reloj completo dentro del viewport en 1440 y 1920.

### 4.3 Transición 1→2 — Iris de zafiro

- **Objetivo:** que el usuario sienta que entra *dentro* del reloj sin corte.
- **Composición:** la sección del capítulo 2 se monta debajo con el `heart-macro` (poster) / `heart.mp4` a sangre. Sobre ella, una capa con el poster del hero recortada **fuera** de un círculo (`clip-path: circle()` invertido mediante `mask`) cuyo centro y radio coinciden con el zafiro en el poster.
- **Geometría:** el centro y radio del zafiro en `origin-desktop` (en coordenadas 1920×1080) se fijan en `src/content/geometry.ts` como `SAPPHIRE_ORIGIN_DESKTOP = { cx, cy, r }`. **Valores a medir en F3-02** sobre el poster (estimación visual: cx≈1360, cy≈600, r≈330; NO usar sin medir). Se convierten a coordenadas de viewport respetando `object-fit: cover` y `object-position` (función pura testeada).
- **Estados:** inicial = poster completo, iris de radio 0 (macro invisible); medio (50 %) = iris del tamaño del zafiro, el macro aparece "dentro" del cristal; final (100 %) = iris cubre el viewport (`r = hypot(vw, vh)`), el poster escala 1→1,35 alrededor del centro del zafiro mientras el macro escala 1,25→1 (contra-zoom = sensación de cámara que atraviesa).
- **Scroll:** pin 120vh, `scrub: 0.6`, `ease: none` en la timeline; curva de radio con `power2.in` por tramo.
- **Mobile:** mismo mecanismo con `SAPPHIRE_ORIGIN_PORTRAIT` (a medir sobre `origin-portrait`), pin 90vh. Al iniciar el iris, la capa superior es el still `origin-portrait` (no el video): F3-02 verifica que el último frame de `origin-mobile.mp4` coincide con ese poster; si difiere, fundido de 200 ms del video al poster antes del iris.
- **Reduced motion:** sin pin; corte directo con un separador de 1 px meridiano.
- **Riesgo:** desalineación del círculo con el zafiro a ciertas proporciones de viewport → test unitario de la función de proyección para 6 viewports + verificación visual del fotograma 50 %.
- **Aceptación:** en el fotograma 50 %, el borde del iris queda dentro de ±1,5 % del ancho del viewport respecto del bisel del zafiro.

### 4.4 Capítulo 2 — THE HEART OF TIME

- **Objetivo emocional:** fascinación por el mecanismo vivo. **Comercial:** demostrar que hay "algo dentro" (diferencial de producto: abertura asimétrica).
- **Asset protagonista:** `video/heart.mp4|webm` (poster `movement/heart-macro`), estaciones `movement/regulator`, `train`, `rear-bridges`.
- **Textos:** overline "02 — THE HEART OF TIME"; titular "Every second is a negotiation."; tres estaciones con 1 frase cada una: *Balance* ("The balance oscillates beneath a cold bridge at 6:30."), *Train* ("Wheels turn in opposite directions, handing energy forward."), *Back* ("Through the caseback, the barrel and bridges of calibre C01."). Nota fija: "C01 is a conceptual calibre. Kinematics are illustrative." (requisito de honestidad de la Watch Bible).
- **Cámara:** heredada del iris (macro a sangre) → las estaciones son fundidos cruzados de stills del mismo sistema, cada una con un leve `scale 1.06→1` (Ken Burns contenido, 1 eje).
- **Estados:** inicial = clip en primer frame (poster) al completarse el iris; intermedio = clip reproduciéndose una vez (2,67 s) mientras el titular entra; final = estación 3 (`rear-bridges`) anticipa el reverso del capítulo 6.
- **Scroll:** pin 180vh. 0–25 %: titular + reproducción del clip (disparo, no scrub); 25–100 %: tres estaciones, cada una ocupa un tercio del tramo, con `autoAlpha` cruzado 0,4 del tramo y texto con `y 24→0`.
- **Interacciones:** botón de video (Play/Pausa/Repetir) visible y operable por teclado; las estaciones también tienen navegación por botones "1 · 2 · 3" que hacen `scrollTo` a su posición.
- **Easing:** `power2.out` entradas, `power1.inOut` cruzados.
- **Entrada:** iris. **Salida:** la última estación se oscurece hacia grafito y aparece la línea meridiana horizontal que inicia el capítulo 3.
- **Mobile:** video a ancho completo en 16:9 dentro de un marco (no a sangre vertical: evita ampliar 1152 px a 3× de alto); estaciones como bloques apilados con imagen 16:10 y texto debajo; pin reducido a 140vh sólo para el clip.
- **Reduced motion:** poster `heart-macro` + botón "Play the movement" + las tres estaciones como figura+texto en flujo normal.
- **Fallback:** error de video → poster permanece, el botón cambia a "Video unavailable" deshabilitado con texto alternativo.
- **Riesgos:** aliasing de `heart-macro` y blandura del video 1152 px en pantallas grandes. Decisión: el capítulo se compone a sangre **sólo durante el iris** (exento de ADR-16) y al terminar se reencuadra a un marco `width: min(72vw, nativo × 1,6 / DPR)` (video 1152 px en DPR2 → máx. 921 CSS px) sobre obsidiana con viñeta suave. Criterio verificable por el test de escala.
- **Aceptación:** sin aliasing perceptible en captura 1440×900 DPR2 a 100 % (inspección manual), clip reproduce una vez y se pausa fuera de viewport, controles accesibles.

### 4.5 Capítulo 3 — CRAFTED TO PERFECTION

- **Objetivo emocional:** tacto, precisión táctil. **Comercial:** valor percibido por acabados.
- **Assets:** lámina 1 = `video/craft.mp4|webm` (poster `materials/crown-titanium`); lámina 2 = `materials/bezel-and-sapphire`; lámina 3 = `materials/lances`; lámina 4 = `materials/strap-and-lug`. `buckle` excluida.
- **Textos (una línea por lámina + dato):** Crown ("24 flutes, an engraved emblem, a seated collar." · 6 mm), Bezel ("A stepped bezel, ring-brushed, mirror-chamfered." · 38 mm), Hands ("Lance hands with a longitudinal ridge and ivory channel."), Strap ("Moulded rubber, longitudinal ribs, micro-grain." · 22→18 mm). Datos de la Watch Bible.
- **Cámara:** cada lámina es un plano fijo a sangre (16:10 en desktop); el movimiento es el barrido.
- **Mecánica (firma 3):** pin con 4 tramos. En cada tramo, la lámina siguiente se revela con `clip-path: inset(0 0 calc(100% - p) 0)` desde arriba hacia abajo, y el borde del recorte lleva la **línea meridiana** (elemento DOM posicionado en `top: p`). Detrás de la línea, la lámina anterior se oscurece al 40 %. El texto de la lámina entra cuando la línea pasa el 60 %.
- **Timing:** cada tramo 70vh, `scrub: 0.5`; texto `power3.out` 0,48 s (disparado por callback, no scrub, para legibilidad D5).
- **Interacciones:** índice de 4 marcas a la izquierda (botones) para saltar a una lámina.
- **Entrada:** la línea meridiana horizontal del final del capítulo 2. **Salida:** la última lámina se reduce a un marco y el fondo pasa a grafito: entra el capítulo técnico.
- **Mobile:** láminas 4:3 recortadas por focal (requiere `focalPoint` del manifiesto; los macros tienen focal por defecto 0,5/0,5 — **verificar en F4-02** que el detalle relevante queda dentro del recorte 4:3; si no, usar 16:10 completo con bandas).
- **Reduced motion:** las 4 láminas en flujo vertical, cada una con su texto; video con botón.
- **Riesgos:** `clip-path` animado sobre imágenes grandes → usar `will-change: clip-path` sólo durante el pin; medir FPS.
- **Aceptación:** fotogramas 0/50/100 % de cada tramo sin texto superpuesto a la línea, sin salto de layout.

### 4.6 Capítulo 4 — BEYOND PRECISION

- **Objetivo emocional:** comprensión y asombro técnico. **Comercial:** credibilidad de ingeniería (sin mentir: calibre conceptual).
- **Assets:** `sequences/layers/00–19.webp` (frames del despiece, con `timeSeconds` en el manifiesto), `engineering/layers.webp` (poster/fallback), `engineering/c01-diagram.svg`, `video/layers.mp4` (sólo fallback sin canvas).
- **Textos:** overline "04 — BEYOND PRECISION"; titular "Six layers. One axis."; lista ordenada accesible de piezas: 01 Front sapphire, 02 Hands, 03 Dial, 04 Calibre C01, 05 Case, 06 Caseback sapphire (nombres de `assembly-plate`, VERIFIED). Bloque C01: "Barrel → train → escapement → balance" con aviso de concepto.
- **Cámara:** la del render (travel corto + apertura sobre eje Z). La web controla el tiempo.
- **Mecánica (firma 4):** canvas 2D a 16:9 dentro de la columna 3–12; scroll pinneado 260vh mapea progreso → índice fraccional `f ∈ [0, 19]`; se dibuja `frame[floor(f)]` y encima `frame[ceil(f)]` con `globalAlpha = f − floor(f)` (interpolación por fundido). A cada etapa (6 posiciones de pieza, índices de frame a definir en F4-03 leyendo `timeSeconds`) se activa la etiqueta DOM correspondiente con su línea guía SVG dibujada por DrawSVG desde la etiqueta hacia el punto de la pieza (coordenadas por etapa en `geometry.ts`, medidas sobre los frames).
- **Segundo tiempo:** tras el despiece, el diagrama C01 (SVG inline) dibuja sus trazos (`drawSVG: 0 → 100%`, 1,2 s, stagger por grupo) al entrar en viewport; disparo único, sin scrub.
- **Easing:** scrub lineal (el render ya trae aceleración y reposo, DOCUMENTED en SHOT_LIST); etiquetas `power2.out` 0,32 s.
- **Interacciones:** stepper "Previous layer / Next layer" (botones) y teclas ←/→ cuando el canvas tiene foco; ambos hacen `scrollTo` a la etapa (scroll y estado nunca divergen).
- **Entrada:** marco del último macro → fondo grafito. **Salida:** el pin termina con el despiece abierto (frame 19) y da paso al diagrama C01; el capítulo 5 muestra el reloj ensamblado en estudio. El corte se marca con overline, cambio de fondo grafito→obsidiana y la línea meridiana horizontal; no se reproduce la reensambladura.
- **Mobile:** canvas a ancho completo (960×540 encaja a 1× en 375–430 px CSS con DPR ≤ 2,5); etiquetas pasan a una leyenda debajo del canvas con la etapa activa (no flotantes); pin 200vh.
- **Reduced motion:** sin canvas: `engineering/layers.webp` + lista de piezas + stepper que cambia entre 6 frames estáticos (crossfade instantáneo).
- **Fallback:** canvas no soportado o frames fallidos → `layers.webp` + lista.
- **Precarga:** los 20 frames (360 KB totales, VERIFIED) se descargan cuando el capítulo 3 entra en viewport, con `decode()` antes de habilitar el scrub; mientras tanto, poster.
- **Riesgos:** desalineación de etiquetas en resize → coordenadas relativas al canvas, recalculadas en `ScrollTrigger.refresh`.
- **Aceptación:** fotogramas en 0/50/100 % y en cada etapa; ninguna etiqueta tapa una pieza ni se pisa con otra (D6); stepper sincronizado con scroll.

### 4.7 Capítulo 5 — MAKE TIME YOURS
Detalle funcional en PRODUCT_SPEC §5 y TECH_ARCHITECTURE §7.
- **Objetivo emocional:** pertenencia. **Comercial:** interacción profunda; demostrar UI de producto real.
- **Assets:** `configurator/{case}-{strap}-{view}.webp` (12), opcional `product/eon-01.glb` + `textures/studio-light.hdr`.
- **Composición desktop:** visor a la izquierda (columnas 1–6) con tamaño fijo máx. 600×720 CSS px en todas las densidades (900×1080 nativos → 1,33× en DPR2, dentro de ADR-16), panel de controles a la derecha (columnas 8–12): Caja (3), Correa (2), Vista (2), resumen, acciones (Copy link, Reset, Inspect in 3D si G-3D = GO).
- **Transición de cambio:** crossfade 280 ms `power1.inOut` entre imagen anterior y nueva **sólo cuando la nueva está decodificada**; cambio de vista front↔back: fundido + `rotateY` simulado de 0→8° de la imagen saliente (sutil, no flip completo: los renders no son un giro continuo).
- **Mobile:** visor sticky arriba (55svh), controles debajo como segmented controls de 48 px.
- **Reduced motion:** cambio instantáneo.
- **Aceptación:** ver ACCEPTANCE_CRITERIA RF-06.

### 4.8 Capítulo 6 — THE FINAL MOMENT

- **Objetivo emocional:** resolución, calma cálida. **Comercial:** recuerdo de marca + llamada a la acción del autor (captación de clientes).
- **Assets:** `video/final.mp4|webm` (poster `hero/final-desktop`), mobile `video/final-mobile.mp4` (poster `mobile/final-portrait`), `product/chronos-wordmark.svg`.
- **Textos:** "CHRONOS — Time Redefined." · "Where engineering becomes art." · CTA del autor: "This is a concept by {AUTHOR_NAME}. Want an experience like this?" → enlace a `SITE.contactUrl` (configurable, sin datos personales en el repo hasta que el usuario los provea).
- **Cámara:** la del clip (reverso con roll de entrada).
- **Estados:** inicial = poster final, pantalla a 100svh; intermedio = clip una vez; final = la línea meridiana entra desde la izquierda a la altura del wordmark (0,9 s `power2.inOut`), el wordmark se dibuja (DrawSVG 1,4 s) y la línea queda como su subrayado.
- **Scroll:** sin scrub; disparo al 60 % de visibilidad; pin breve 100vh para sostener el plano final.
- **Mobile:** clip vertical propio, wordmark centrado en el bloque superior.
- **Reduced motion:** poster final + wordmark estático + CTA.
- **Aceptación:** fotogramas inicio/medio/fin de la secuencia línea→wordmark; CTA visible y enfocado por teclado.

### 4.9 Navegación global
- Header fijo minimal: wordmark (enlace a inicio) a la izquierda; a la derecha, índice de 6 marcas horarias + nombre del capítulo activo (desktop) o botón "Chapters" (mobile, abre `<dialog>` con la lista). Toggle "Motion: Full / Reduced" persistido.
- Skip link "Skip to configurator" además de "Skip to content".

---

## 5. Decisiones de técnica por escena (resumen; justificación en DECISION_LOG)

| Escena | Técnica elegida | Descartadas y por qué |
|---|---|---|
| Ignición (1) | Shader WebGL2 propio sobre poster+depth+mask | 3D en vivo (GLB sin texturas, peor que el render); video solo (no interactivo, 1152 px) |
| Iris (1→2) | DOM: `mask`/`clip-path` circular + escalas, GSAP scrub | Shader (innecesario), video (no hay plano continuo) |
| Corazón (2) | Video disparado + stills | Scrub de video (sin keyframes densos), secuencia heart (12 frames, poco fluida) |
| Materiales (3) | Stills a sangre + barrido `clip-path` + 1 video | Shaders de distorsión (VFX-JS/Curtains): efecto de moda sin relación con el producto |
| Despiece (4) | Canvas 2D con secuencia de 20 frames interpolada + DrawSVG | 3D en vivo con explosión (sin fidelidad), video scrub |
| C01 (4) | SVG inline + DrawSVG | Rive (requiere editor/cuenta, sin necesidad de state machine) |
| Configurador (5) | Imágenes prerenderizadas; 3D opcional bajo gate | 3D como vista principal |
| Final (6) | Video + SVG DrawSVG | — |

---

## 6. Variantes y honestidad de recursos
- Las variantes visualizables son exactamente las 12 imágenes (3 cajas × 2 correas × 2 vistas, VERIFIED). No se ofrece ninguna otra opción (grabado, tamaño, esfera alternativa, correa metálica).
- La correa "umber" es caucho de color tierra (DOCUMENTED); nombrarla "Umber rubber", nunca "leather".
- La inconsistencia de hebilla plateada en obsidian se documenta en RISK_REGISTER (R-12); no se corrige en la web.

---

## 6b. UX/UI responsive — diferencias reales de composición

| Aspecto | 375/390 | 768 | 1024 | 1440 | ≥ 1920 / grandes |
|---|---|---|---|---|---|
| Navegación | Wordmark + botón "Chapters" (abre `<dialog>` a pantalla completa con lista horaria) + toggle de motion dentro del diálogo | Igual que mobile | Índice horario visible (6 marcas) sin nombre; nombre en tooltip y `aria-label` | Índice + nombre del capítulo activo + toggle visible | Igual que 1440, contenedor máx. 1440 centrado; fondos a sangre |
| Hero: posición del reloj | Mitad inferior, poster 3:4 (`origin-portrait`) | Poster 3:4 centrado a 70 % del ancho con fondo obsidiana a los lados | Poster 16:9, focal 70 % | Poster 16:9, focal 70 % | Poster 16:9 a sangre; si el ancho físico > 1920×DPR, el poster se limita a `max-width` con degradado a obsidiana en el borde izquierdo (regla ADR-16) |
| Hero: texto | Bloque sólido superior, titular 3,25rem | Bloque superior, titular 4,5rem | Columna izquierda, 5,5rem | Columnas 1–5, 8rem | 10,5rem máx. |
| Revelado | Clip vertical `origin-mobile` | Clip vertical | Shader (si WebGL2) | Shader | Shader |
| Heart | Video 16:9 en marco + estaciones apiladas | Video 16:9 en marco + estaciones en 2 columnas | Video a sangre tras iris, estaciones con pin | Igual + reencuadre 72vw | Igual, marco máx. 1440 px |
| Craft | Láminas 4:3 con recorte por focal, pin 4×60vh | 16:10 | 16:10 a sangre en DPR1; en DPR ≥ 2, lámina `min(100vw, 1500 × 1,5 / DPR)` centrada sobre obsidiana con la línea meridiana a todo el ancho | Igual que 1024 | Igual (la lámina no crece por encima del límite ADR-16) |
| Precision | Canvas ancho completo; leyenda de etapa debajo; stepper fijo inferior | Canvas + leyenda lateral | Canvas columnas 3–12 + etiquetas flotantes | Igual | Canvas máx. 1440 px |
| Configurador | Visor sticky 55svh arriba; controles segmentados 48 px debajo; acciones en barra inferior | Visor 50 % izquierda, controles derecha | Igual que 1440 | Visor columnas 1–6 (máx. 600×720 CSS), panel 8–12 | Igual (no crece: regla ADR-16) |
| Final | Clip vertical `final-mobile`; wordmark centrado arriba | Clip vertical | Clip 16:9 | Clip 16:9 | Poster a sangre con video en marco 1152 |
| Interacción táctil | Tap en controles; sin hover; sin seguimiento de luz; gestos del visor 3D con botones equivalentes | Igual | Puntero si `pointer: fine` | Puntero | Puntero |

**Estados vacíos y errores (todas las resoluciones):** no hay listas que puedan quedar vacías. Los únicos "vacíos" posibles son medios que no cargan: siempre se muestra el poster o, si también falla, un rectángulo grafito con el `alt` como texto visible y el botón "Retry" (configurador) — nunca un hueco.

---

## 7. Brecha de recursos y pedido a Codex (no bloquea la implementación)

La implementación avanza con los recursos actuales (Tier "baseline"). Los siguientes reemplazos elevarían la fidelidad; cada uno entra por manifiesto **sin cambios de código** si respeta el nombre/proporción indicados. Estado: `REQUESTED` (no producido).

| ID | Pedido | Motivo verificable | Contrato de reemplazo |
|---|---|---|---|
| CX-01 | Hero `origin-desktop`, `origin-silhouette`, `final-desktop` a 2880×1620 + depth/mask a la misma resolución | DPR2 en 1440 requiere 2880 px | Mismos encuadres y focal; nuevos archivos `*-2880.webp`; el manifiesto agrega `srcset` |
| CX-02 | Re-render de `heart-macro`, `regulator`, `train` con sombras sin aliasing y espiral real | Escalera en sombra de aguja y reflejos (VERIFIED) | Mismo nombre y tamaño ≥ 1600 px |
| CX-03 | Videos 1920×1080 (H.264 High + AV1/VP9) | 1152 px insuficiente a pantalla completa | Mismos nombres con sufijo `-1080` |
| CX-04 | Secuencia `layers` de 60 frames a 1440×810 | Scrub más fluido | `sequences/layers-60/NN.webp` + `timeSeconds` |
| CX-05 | Máscara del zafiro y de la abertura del dial para `origin-desktop` y `origin-portrait` | Iris con forma de abertura asimétrica (en vez de círculo) | `textures/origin-*-aperture-mask.png` |
| CX-06 | `heart-macro-mask.png` correcta | La actual es blanca | Mismo nombre |
| CX-07 | GLB con UVs + mapas normal/roughness asignados, chaflanes en asas | Requisito para pasar el gate 3D | `product/eon-01-v2.glb` |
| CX-08 | Hebilla obsidian en titanio oscuro | Coherencia con Watch Bible | Mismos nombres del configurador |

Regla para Sonnet: **no modificar** archivos de `public/assets/chronos/` ni de `production/`. Si un pedido llega, se integra por manifiesto en una tarea aparte.
