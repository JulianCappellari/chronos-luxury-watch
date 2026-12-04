# CHRONOS ÉON 01 · Revisión del Director’s Cut

3 de diciembre de 2026. La comparación visual usa la base `5ee3b3c93026756dc766fddb29540c8ec8028f2b` y el export local del Director’s Cut. El punto de recuperación es ese commit y el ZIP creado antes de las ediciones, verificado con SHA-256 `528F698BB313542B49123CE13DAF77CC16E0DFE055D90F7989CB292B8580126F`.

[Diagnóstico y dirección artística](../../planning/DIRECTORS_CUT.md) · [Comparativa desktop](comparison-desktop.webp) · [Comparativa móvil](comparison-mobile.webp) · [Estados clave](sequence-states.webp) · [Capítulos y fallbacks](fallbacks-and-chapters.webp) · [Recorrido grabado en Chromium](motion.mp4)

Las comparativas observan 1440 × 900 y 390 × 844. La grabación de 11,44 s muestra la apertura, el iris controlado por scroll y la inspección frontal y trasera. Se acortó una pausa entre acciones. Los tiempos del vídeo no son una medición de FPS ni del tiempo de respuesta del configurador.

## Qué cambió en pantalla

| Momento | Base | Director’s Cut |
| --- | --- | --- |
| **Ignition** | El destello alrededor de 1,1 s era la imagen más fuerte. El encuadre de las dos exposiciones duplicaba partes de las agujas y la caja durante el barrido. | Dos exposiciones registradas sobre la misma cámara. El meridiano atraviesa la esfera y deja ver los índices y las ruedas en 2,16 s. Tras la apertura, la luz responde al puntero en desktop. El título y el enlace al calibre se leen desde el primer estado. El encuadre vertical conserva la corona. |
| **Through the sapphire** | El iris conectaba dos composiciones con un macro estático que saltaba de escala. | La apertura sigue la proyección del cristal. Un dolly de 18 renders aproxima la cámara al tren y cambia su orientación conforme avanza el scroll. El interior abre al decodificar una imagen. Móvil conserva el iris con un macro estático y movimiento reducido usa los capítulos sin fijación. |
| **Atelier** | El configurador mostraba el cuerpo entero y resolvía las 12 combinaciones. | Una segunda toma muestra caja, acabado y unión de correa para cada combinación. `Inspect finish` respeta el material y la vista, confirma qué imagen se está mostrando y deja regresar al cuerpo entero. Se conserva la selección, el enlace compartible, el teclado y el tacto. |

El recorrido conserva el mismo ÉON 01, la escala editorial, la línea meridiana, el índice, las láminas, el diagrama y el cierre. El configurador sigue una estructura reconocible de catálogo. Su toma de detalle y el paso de la esfera al tren aportan los gestos específicos de CHRONOS. Craft respira entre el recorrido del calibre y el despiece, aunque el corte Craft → Precision sigue siendo seco. El movimiento de luz ayuda a leer el volumen. Las pequeñas entradas de lámina siguen siendo ambientación.

## Producción y tecnología

Se produjeron **34 recursos originales** con la geometría compartida del ÉON 01. La exposición oscura registrada, los dos pósteres verticales, el clip móvil H.264 de 3,5 s a 24 fps y los 18 fotogramas de 1152 × 648 complementan los 12 planos de inspección. El manifiesto contiene 172 archivos y conserva los recursos de la base. Los nuevos encuadres y acabados se reproducen mediante [el script de producción](../../../production/chronos/directors_cut.py) y se verifican con [el inventario de recursos](../../production/ASSET_MANIFEST.md).

Next y React conservan el export estático. GSAP y ScrollTrigger organizan los tiempos y el scroll, WebGL2 ilumina el mismo encuadre en desktop, Canvas 2D compone la secuencia bajo demanda, CSS arma los planos y SVG conserva el diagrama. Para la variante móvil se usaron FFmpeg y una pista de vídeo local. Motion y Lenis duplicarían la orquestación actual. Three.js, React Three Fiber, Drei y Spline requieren una nueva aprobación de G-3D por fidelidad y GPU. Rive, las bibliotecas de componentes y los catálogos de efectos quedaron fuera porque el trabajo dependía del modelo, los encuadres y su integración. Los referentes de técnicas como Codrops y Osmo son útiles para evaluar recursos gráficos, con el lenguaje visual definido por CHRONOS. `package.json` y el lockfile se mantienen.

`project-architect` organizó el trabajo como Creative Showcase. `product-engineering` encuadró el alcance. `premium-ux-ui`, `frontend-design`, `creative-motion` y `visual-production` guiaron composición, ritmo y producción. `quality-security`, `accessibility`, `vercel-react-best-practices` y `playwright-best-practices` se aplicaron a verificación, fallbacks y costo. `project-memory-bridge` y `smart-context-efficiency` dieron continuidad al trabajo.

## Gates artísticos A–E

| Momento | A · Composición | B · Cinematografía | C · Fidelidad | D · Interacción | E · Calidad técnica |
| --- | --- | --- | --- | --- | --- |
| Ignition | Esfera dominante, título en un campo de lectura estable. | La franja descubre sectores del dial y culmina en iluminación completa. | Agujas y contorno registrados. Persisten bordes y materialidad de CGI estilizado. | Puntero en desktop, salto de intro por teclado y enlace al calibre. | Póster legible sin script o con ahorro de datos. Clip probado al perder WebGL2. |
| Through the sapphire | La apertura coincide con el plano del cristal. | Al 8 %, 52 % y 94 % cambia la perspectiva y se identifica el mismo tren. | La cobertura y los reflejos del borde preservan su relación con la caja. Los engranajes se ven simplificados a gran escala. | Avanzar o retroceder con scroll. Alternativa estática para preferencias reducidas. | La secuencia se pide con intención de scroll en desktop, tiene límite de píxeles y se libera al salir. Móvil usa un macro. |
| Atelier | El encuadre cercano pone caja y acabado en primer plano. | El cambio de tamaño permite pasar de la silueta a la unión de la correa. | Las dos tomas corresponden al mismo acabado y vista. | Teclado, tacto, estados de carga/error, reintento y cierre de inspección. | Carga por demanda, estado anterior visible al cambiar, media y anuncio comprobados. |

## Rúbrica visual

| Criterio | Resultado observado |
| --- | --- |
| S1 Protagonista | Cumple. La esfera domina las portadas desktop y móvil. |
| S2 Composición | Cumple. Texto y reloj separan campos en desktop y se apilan en móvil. |
| S3 Jerarquía | Cumple. Titular, bajada y enlace tienen orden estable desde la primera captura. |
| S4 Tipografía | Cumple. Serif de campaña y sans funcional se distinguen en el hero y el catálogo. |
| S5 Color y contraste | Cumple en controles, fondos y estados inspeccionados. Queda sin verificar el contraste numérico sobre todos los fotogramas. |
| S6 Alineación | Cumple. El configurador mantiene su eje y la navegación de Precision cabe a 320 px. |
| S7 Recursos | Defecto de calidad. Engranajes y metal conservan simplificación y escalonado visibles al ampliar el macro. |
| S8 Integración | Cumple. Las exposiciones registradas y la secuencia con la misma geometría sostienen el pasaje. |
| S9 Identidad | Cumple. La luz meridiana y la apertura al tren nacen de la esfera propia. |
| S10 Coherencia | Cumple. El producto aparece en portada y la vista cercana muestra diferencias de material y orientación. |
| S11 Legibilidad | Defecto de calidad. Algunas microetiquetas de índice y despiece conservan tamaños de 11–13 px. |
| S12 Variedad y ritmo | Cumple. Revelado, viaje, pausa técnica e inspección varían escala y forma de lectura. |
| D1 Continuidad | El pasaje al calibre cumple. Queda el corte seco Craft → Precision. |
| D2 Movimiento | Cumple. Barrido con aceleración y frenado, pausa para la lectura y paso óptico ligado al scroll. |
| D3 Interacción | Cumple. Los controles actualizan la toma y anuncian carga, error y estado. |
| D4 Cámara | Cumple. El cambio de perspectiva conduce al tren. Ver los estados al 52 % y al 94 %. |
| D5 Lectura en movimiento | Cumple en capturas y recorrido. El texto se retira cuando el interior se convierte en protagonista. |
| D6 Superposiciones | Cumple en los escenarios inspeccionados, incluida la botonera de 320 px. |
| D7 Layout | Cumple. El recorrido Chromium se mantuvo dentro de CLS ≤ 0,05. |
| D8 Viewports | Cumple. Se comprobó el recorte vertical y la ausencia de desborde en la matriz. |
| D9 Preferencias | Cumple. Edición estática con las seis secciones y configurador. Ahorro de datos hizo cero pedidos a las secuencias de Sapphire y Layers. |
| D10 Rendimiento en movimiento | NOT_RUN en GPU física. El vídeo grabado permite revisar tiempos y continuidad. La medición de carga no equivale a FPS de campo. |

## Verificación técnica

- Build estático, presupuesto y CSP por hashes comprobados con el shader activo. La primera carga usa **164,4 KiB de JS gzip** (límite 170), **8,6 KiB de CSS** y **10,6 KiB de HTML**. TypeScript, ESLint, 74 pruebas unitarias y hashes de 172 recursos verificados.
- La corrida final de Chromium desktop y móvil cerró con **61 casos contabilizados como aprobados**, incluido el fallo esperado de callbacks de animación en reposo de GSAP/ScrollTrigger. Se omitieron 23 casos por plataforma y hubo cero fallos inesperados. Se ejercitaron los 12 estados, restauración por URL, copia, teclado y tacto, fallo inicial y reintento, shaders caídos, vídeo abortado, preferencias y capítulos sin JavaScript.
- Axe no registró incidencias en las capturas inspeccionadas del configurador en desktop, móvil y reduced. Se comprobaron foco visible, controles, ausencia de desborde a 320 px y lectura de la portada con almacenamiento restringido. Al bloquear los dos módulos de animación identificados en el export, el título siguió visible y no se registraron excepciones sin capturar.
- En la comparación de los dos builds, la mediana del LCP móvil pasó de **8,08 s a 0,87 s** y la transferencia hasta `load`, de **1.163.946 a 351.621 bytes** (−70 %). Se ejecutaron tres sesiones por build en Chromium con caché vacía, 390 × 844, CPU 4×, latencia 150 ms y 1,6 Mbps de bajada. Los LCP fueron 8.076 / 924 / 8.424 ms en la base y 812 / 872 / 900 ms en el Director’s Cut. Chromium eligió la bajada o el logotipo en la base y el titular en la nueva edición. La variación de la base y el cambio de elemento son parte del resultado de laboratorio. Los datos están en [EXECUTION_EVIDENCE.json](../../EXECUTION_EVIDENCE.json).

Las correcciones durante el recorrido incluyeron el recorte de la corona, la resolución del macro interior, dos anuncios de estado simultáneos y el reintento cuando un fallo de imagen ocurría antes de que React adjuntara los handlers. La traza también mostró el vídeo de Heart esperando mientras las imágenes de Sapphire llenaban la cola. Se limitó la secuencia a tres descargas de baja prioridad en paralelo, con cancelación al salir. Una prueba retiene esas tres respuestas y verifica que Heart inicia su clip.

## Límites y siguientes verificaciones

- Validar Safari, Firefox, hardware móvil, FPS, INP y lector de pantalla. La película grabada corresponde a Chromium local.
- Refinar el acabado de CGI con geometría de engranajes más detallada y materiales calibrados a macro. Revisar S11 y diseñar una continuidad propia para Craft → Precision.
- Resolver el ticker de ScrollTrigger en reposo y ofrecer un índice móvil operativo sin JavaScript. El contenido con anclas sigue disponible.
- Revisar G-3D si hay geometría y material de zafiro suficientes para un visor. Completar datos del autor para habilitar el CTA final. La entrega permanece local.
