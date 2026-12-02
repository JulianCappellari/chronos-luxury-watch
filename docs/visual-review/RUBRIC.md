# Revisión visual — rúbrica S1–S12 / D1–D10 y autocrítica Q1–Q10

> Método: build de producción servido con `scripts/serve-out.mjs`, capturas con Playwright/Chromium (software GL, sin GPU), **imágenes abiertas e inspeccionadas** por quien implementó. No hubo revisión externa ni dispositivos físicos.
> Estados por criterio: **cumple / defecto / NOT_RUN**. Sin puntuaciones.
> Rondas de corrección realizadas: 3 (ver §4). Bloqueantes abiertos: **0**.

## 1. Evidencia usada

| Qué | Dónde |
|---|---|
| Estática por capítulo, desktop 1440 y mobile 390, edición reduced/estática | `docs/visual-review/f1-07/{desktop-1440,mobile-390}/` |
| Fotogramas de movimiento 0/25/50/75/100 % de cada escena sticky, desktop 1440 y mobile 390 (DPR2) | `docs/visual-review/motion/{desktop,mobile}/` (`node scripts/capture-motion.mjs`) |
| Gate G-HERO (t = 0 / 0,6 / 1,1 / 1,7 / 2,4 s; DPR1 y DPR2) | `docs/visual-review/g-hero/`, `g-hero-v2/` |
| Gate G-3D (spike fuera del proyecto) | `docs/visual-review/g-3d/` |
| Matriz de viewports 375/390/768/1024/1440/1920/2560 | `docs/visual-review/f6-01/` (`node scripts/matrix.mjs`) |

## 2. Estática

| # | Estado | Observación / referencia |
|---|---|---|
| S1 Protagonista | cumple | El reloj domina el hero en 375 y 1440 (`f1-07/*/the-origin.png`, `f6-01/*-hero.png`). |
| S2 Composición | cumple | Hero asimétrico (reloj en el tercio derecho), heart con columna de texto + marco, craft con plano a sangre bajo el titular. Sin grillas de tarjetas. |
| S3 Jerarquía | cumple | Reloj → titular display → frase → control. Un titular por pantalla. |
| S4 Tipografía | cumple | Instrument Serif a escala extrema contra Inter pequeño; líneas de 34–62 caracteres. |
| S5 Color y contraste | cumple | Paleta cerrada; pares de tokens verificados por `contrast.test.ts` (≥ 4,5 texto, ≥ 3 foco). Contraste sobre fotogramas reales de imagen: **NOT_RUN numérico** (sólo inspección visual; ver D5). |
| S6 Alineación | cumple | Márgenes `--margin` coherentes entre capítulos. |
| S7 Calidad de recursos | **defecto (abierto, motivo externo)** | Los macros muestran aproximaciones del renderer de Codex (aliasing en sombras, espiral concéntrica en `heart-macro`, `CHRONOS` de la esfera borroso al ampliar). Ampliación en reposo limitada por ADR-16 (`--macro-max`); `buckle` no se usa. Mejora sólo con CX-01…CX-04. |
| S8 Integración | cumple | Misma luz/paleta: todo el material es de Codex; UI sólo tipografía y líneas. |
| S9 Identidad | cumple con reservas | La línea meridiana (franja del shader, barrido de craft, cierre del finale), el índice con doble marca y la paleta son reconocibles aun tapando el wordmark. La línea horizontal entre capítulos se dibuja en 2→3 y 4→5. |
| S10 Coherencia con el producto | cumple | La metáfora nace de la lectura del reloj por la luz; no necesita leyenda. |
| S11 Legibilidad tipográfica | **defecto (calidad, abierto)** | Cuerpo ≥ 16 px, pero rótulos funcionales (índice, tags del despiece, botones de estación) están en 11–13 px con tracking amplio. Son etiquetas, no lectura continua, pero rozan el mínimo de 14 px. Pendiente de decisión de diseño. |
| S12 Variedad y ritmo | cumple | abierto→portal→macro→láminas→técnico→interactivo→abierto cálido (`motion/*`). |

## 3. Dinámica

| # | Estado | Observación / referencia |
|---|---|---|
| D1 Continuidad | cumple con reservas | Hero→heart: iris de zafiro + reencuadre del macro (`motion/desktop/the-origin-050/100.png`), sin cortes. 2→3 y 4→5: línea meridiana horizontal dibujada por scroll (`MeridianLine`). Craft→precision sigue siendo un cambio de fondo grafito sin elemento compartido. |
| D2 Calidad del movimiento | cumple | Eases por token (`expo.out` titular, `power2.inOut` barrido); scrub suavizado 0,5–0,6; estaciones con transición CSS. |
| D3 Interacción | cumple | Skip intro, botones de estación/lámina/capa (sincronizados con scroll), teclado ←/→ en el despiece. |
| D4 Cámara | cumple | Iris (entrada al mecanismo) y contra-zoom del macro tienen objetivo narrativo. |
| D5 Legibilidad durante la animación | cumple (visual) | Titular legible en todos los fotogramas del hero; titular de craft sobre banda propia (ronda 2). Medición de contraste numérica sobre imagen: NOT_RUN. |
| D6 Superposiciones | cumple con una nota | Etiquetas del despiece sin pisar piezas en las 6 etapas (`motion/desktop/beyond-precision-*.png`); la etiqueta de la etapa 1 queda cerca del borde inferior del canvas. |
| D7 Estabilidad de layout | cumple (medido) | CLS 0,002 desktop / 0,015 mobile en carga + recorrido completo, mediana de 3 corridas (antes de pasar de pins a `position: sticky` era 7,9). Test `CLS stays <= 0.05`. |
| D8 Tamaños de pantalla | cumple | Sin desbordes en 7 viewports (test) y recomposición mobile real (`motion/mobile/`). |
| D9 Reduced motion | cumple | Edición estática completa revisada (`f1-07/*`), axe y test E2E. |
| D10 Rendimiento en movimiento | NOT_RUN en GPU real | En software GL (sin GPU) p95 de cuadro 16,8 ms, 0–2 cuadros > 50 ms en el recorrido (`scripts/measure-perf.mjs`); no es evidencia de GPU ni de dispositivos. |

## 4. Rondas de corrección

1. **Ronda 1 (estática):** `.overline` de Tailwind dibujaba una línea sobre los rótulos → renombrado a `.eyebrow`; etiqueta del video final; conteo del paso del despiece.
2. **Ronda 2 (movimiento):** titular de craft pisaba el plano → plano reservado bajo el titular; guías del despiece seguían a la pieza equivocada tras su etapa → anclas con deriva (`anchorAt`); franja del shader cruzaba la caja demasiado rápido → rango y ancho ajustados + rastro; finale mobile con texto sobre el reloj → bloque superior.
3. **Ronda 3 (calidad):** CLS 7,9 por pins de GSAP → escenas con `position: sticky`; transferencia inicial mobile 820 → 301 KB (fuentes sin italic/ext, imagen del configurador diferida, gzip en el servidor de prueba).

## 5. Autocrítica

| Q | Respuesta con evidencia |
|---|---|
| Q1 Protagonista en la primera pantalla | Sí: el reloj (`f6-01/*-hero.png`). |
| Q2 Composición con intención | Sí: asimetría con aire a la izquierda, bloque superior en mobile para no tapar la esfera. |
| Q3 ¿Plantilla genérica? | No: sin tarjetas, sin gradientes de moda; narrativa por escenas con mecánicas distintas. |
| Q4 Recurso principal comunica el producto | Sí: los renders de Codex son el producto; la web no añade metáforas ajenas. |
| Q5 ¿Algo necesita explicación? | El diagrama C01 usa números 01–05 con leyenda en el DOM; es la única convención aprendida. |
| Q6 Justificación del WebGL | Un único contexto en el hero (luz sobre el render con su profundidad real); el 3D del visor se descartó por el gate G-3D. |
| Q7 Animaciones narrativas | Ignición, iris, barrido, despiece y cierre cuentan algo; el resto (estaciones) es funcional. |
| Q8 Acabado vs. modo (Showcase) | Parcial: el nivel está limitado por la fidelidad de los recursos (S7). |
| Q9 Defectos visibles | Los listados arriba (S7, S11, D1); no hay superposiciones bloqueantes en las capturas. |
| Q10 Estándar pedido | Cinematográfico con recursos de Codex: logrado en hero, iris, despiece y finale; limitado en macros por origen. |

## 6. Estado del gate visual
`blockers_open = 0`. Abiertos de calidad: **S7** (recursos, externo), **S11** (rótulos pequeños), **D1** (craft→precision sin elemento compartido). No ejecutado: contraste numérico sobre imagen, FPS en GPU real, dispositivos físicos, lector de pantalla.
