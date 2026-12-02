# Acceptance criteria y estrategia de verificación — CHRONOS web

## 0. Vocabulario de estados (obligatorio)
- **PASS:** la verificación se ejecutó y comprobó la condición relevante, con evidencia (comando, test, captura o medición) enlazada.
- **FAIL:** se ejecutó y la condición no se cumple.
- **BLOCKED:** no se puede ejecutar por un impedimento externo (herramienta no instalable sin permiso, asset ausente, gate NO-GO).
- **NOT_RUN:** no se ejecutó todavía o no hay instrumento; siempre con motivo.
Prohibido convertir NOT_RUN en PASS por ausencia de herramienta. Un build verde no es PASS visual.

**Regla anti-tests vacíos:** cada test debe fallar si la condición no se cumple. Antes de dar por buena una prueba nueva de E2E crítica, Sonnet la ejecuta una vez contra una condición rota a propósito (p. ej., quitar el `alt`, romper la URL del poster) y comprueba que falla; anota esa verificación en el task log.

## 1. Trazabilidad RF → verificación

| RF | Verificación automática | Verificación manual/visual | Evidencia |
|---|---|---|---|
| RF-01 Ignición | E2E `hero.spec`: LCP element = poster (PerformanceObserver); con WebGL2 existe `canvas[data-scene=meridian]` y tras 3 s `uReveal=1` (hook dev); sin WebGL2 (`--disable-3d-apis`) se reproduce `video[data-asset="video/origin.mp4"]` y no hay errores de consola; mobile 390 usa `origin-mobile.mp4`; reduced → ni canvas ni video, poster iluminado visible; "Skip intro" por teclado completa (`aria-hidden` del titular = false). | Fotogramas G-HERO; rúbrica S1–S3, D2, D5 | `docs/visual-review/g-hero/`, `hero.spec` |
| RF-02 Navegación | E2E `navigation.spec`: por cada enlace del índice, el `h2` del capítulo queda dentro del viewport; `aria-current` en el enlace correcto; `goBack()` vuelve; recarga con `#precision` posiciona en el capítulo 4. | Orden de foco lógico | spec |
| RF-03 Heart | E2E: al llegar, `video.paused === false` una vez; al scrollear fuera, `paused === true`; botón Play/Pause cambia `aria-pressed`; ruta del video abortada → poster visible + botón deshabilitado con texto. | D4, D5 | spec + capturas |
| RF-04 Craft | E2E: los 4 botones del índice llevan a su lámina (la imagen de la lámina visible ≥ 90 %). | Fotogramas 0/50/100 % por lámina; D6 | capturas |
| RF-05 Despiece | E2E: botón "Next layer" ×5 lleva a la etapa 6 y el scroll coincide con la etapa (±2 % del tramo); teclado →/← en el canvas; frames abortados → `layers.webp` + lista; lista ordenada con 6 `li` y nombres. | Fotogramas por etapa; D6 | spec + capturas |
| RF-06 Configurador | Unit reducer + URL (todas las combinaciones, inválidos); E2E: 12 combinaciones muestran `img[src$="{case}-{strap}-{view}.webp"]` y `alt` correcto; URL actualizada; carga con `?case=champagne&strap=umber&view=back` restaura; Reset deshabilitado en default; Copy link con permiso concedido escribe la URL (leer clipboard en Chromium) y con permiso denegado muestra campo de texto. | Teclado, touch, foco | specs |
| RF-07 3D | (si GO) E2E: botón abre `dialog[open]`; se solicita `eon-01.glb` sólo tras el clic; Escape cierra y foco vuelve al botón; GLB abortado → mensaje + imagen. Sin WebGL2 → botón ausente y texto explicativo. | Gate G-3D | spec + `g-3d/` |
| RF-08 Motion | E2E: toggle a Reduced → `ScrollTrigger.getAll().filter(t => t.pin).length === 0` (hook dev) y videos sin autoplay; recarga conserva preferencia; `localStorage` con valor basura → ignorado. | — | spec |
| RF-09 Cierre | E2E: CTA es `a[href]` no vacío y enfocable; wordmark con nombre accesible. | Fotogramas línea→wordmark | spec + capturas |
| RF-10 Resiliencia | E2E `media-failures.spec`: `page.route('**/*.{mp4,webm}', abort)`, idem frames y GLB → ningún capítulo con área vacía (cada `figure` tiene `img` visible o mensaje), cero errores no manejados. | — | spec |
| RF-11 Sin JS | E2E con `javaScriptEnabled: false`: 6 `h2`, una imagen visible por capítulo, configurador muestra la combinación por defecto y el texto "Interactive configurator requires JavaScript". | — | spec |

## 2. Matriz de pruebas

### 2.1 Unit / integración (Vitest)
- `assets.test`: manifiesto (138, fallbacks, combinaciones, secuencias 15/12/11/20/14).
- `config-url.test`, `configurator.reducer.test`.
- `capabilities.test` (matchMedia mock, saveData, webgl2 mock, storage inválido).
- `projection.test` (imagen→viewport, 6 viewports, cover + object-position).
- `sequence-mapping.test` (progreso→frame+alpha; extremos; 20 frames).
- `useScene.test` (cleanup de ScrollTriggers).
- `contrast.test` (pares de tokens).
- `svg-safety.test` (C01 sin script/handlers/foreignObject/javascript:).
- `copy.test` (no hay strings vacíos; todas las claves de capítulo tienen overline, título y alt).

### 2.2 E2E (Playwright)
Proyectos: `mobile-375`, `mobile-390` (hasTouch), `tablet-768`, `laptop-1024`, `desktop-1440`, `wide-1920`; opcionales `webkit-390`, `firefox-1440` (NOT_RUN si no instalados).
Specs: `smoke`, `hero`, `navigation`, `heart`, `craft`, `precision`, `configurator`, `viewer3d` (condicional), `motion-preference`, `media-failures`, `no-js`, `a11y` (axe por capítulo, estados final y reduced), `layout` (overflow, ADR-16 escala, CLS), `console` (cero `console.error` y `pageerror` en recorrido completo), `idle` (RAF en reposo), `performance` (LCP/CLS/INP con throttling).

### 2.3 Accesibilidad automática
axe con tags `wcag2a, wcag2aa, wcag21aa, wcag22aa`: 0 violaciones `serious`/`critical`. Las `moderate` se revisan y se corrigen o justifican.

## 3. Accesibilidad manual (WCAG 2.2 AA de referencia)

| # | Control | Cómo se verifica | Criterio |
|---|---|---|---|
| A1 | Teclado completo | Recorrer la página sólo con Tab/Shift+Tab/Enter/Espacio/flechas/Escape | Todo control alcanzable; nada atrapa el foco salvo el `<dialog>` abierto |
| A2 | Foco visible | Inspección en cada control sobre cada fondo | Anillo visible ≥ 2 px, contraste ≥ 3:1 (2.4.7, 2.4.13 de referencia) |
| A3 | Foco no oculto | Tab dentro de escenas pinneadas y bajo el header fijo | El elemento enfocado nunca queda tapado por el header (2.4.11); `scroll-padding-top` = altura del header |
| A4 | Alternativa al arrastre | Visor 3D y despiece | Botones equivalentes a cada gesto (2.5.7) |
| A5 | Tamaño de objetivos | Medir controles | ≥ 24×24 CSS px (2.5.8); objetivo de diseño 44×44 en mobile |
| A6 | Semántica | Revisar árbol de accesibilidad | 1 `h1`, `h2` por capítulo, `nav` con `aria-label`, `main`, `footer`, `fieldset/legend` en el configurador |
| A7 | Movimiento | Activar reduced (OS y toggle) | Sin pins, sin autoplay, contenido idéntico (2.3.3 de referencia); nada parpadea > 3 veces/s |
| A8 | Pausar | Videos y cualquier movimiento > 5 s | Control de pausa visible (2.2.2) |
| A9 | Contraste | Medir texto sobre imágenes en sus fotogramas reales | ≥ 4,5:1 cuerpo, ≥ 3:1 titulares grandes |
| A10 | Texto alternativo | Revisar `alt` | Describe vista y acabado; decorativos con `alt=""` |
| A11 | Color no único | Swatches | Siempre nombre visible junto al color (1.4.1) |
| A12 | Zoom 200 % / reflow 320 px | Zoom del navegador | Sin pérdida de contenido ni scroll horizontal (1.4.10) |
| A13 | Lector de pantalla | NVDA o Narrator si disponibles | Anuncios de la región viva del configurador; nombres de botones de video. Si no disponible: NOT_RUN |
| A14 | Idioma | `<html lang>` | Coincide con el copy (A-01) |

## 4. QA visual

### 4.1 Procedimiento
1. Build de producción servido con `serve-out`.
2. Capturas de estado final por capítulo en 375/390/768/1024/1440/1920 (+2560 para el hero).
3. Fotogramas de cada transición clave (inicio/medio/fin) desktop 1440 y mobile 390: ignición, iris, heart (entrada y estaciones), craft (cada barrido), precision (0/50/100 y 6 etapas), configurador (cambio de caja y de vista), finale (línea→wordmark).
4. **Abrir** cada imagen y anotar defectos con ubicación en `docs/visual-review/RUBRIC.md`.
5. Clasificar: bloqueante / calidad / preferencia / no ejecutado.
6. Corregir (≤ 3 rondas) y recapturar sólo lo afectado.

### 4.2 Criterios específicos por momento extraordinario
| Momento | PASS si… | FAIL si… |
|---|---|---|
| Ignición (G-HERO) | En t=1,1 s la franja es visible sobre el reloj y no sobre el fondo; sin costura en el borde de la máscara; sin banding visible en el fondo a 100 %; el estado final es indistinguible del poster `origin-desktop` (diferencia media de luminancia < 2/255) | Halo/costura, facetado de profundidad perceptible como polígonos, parpadeo |
| Iris | Borde del iris ±1,5 % del bisel en el fotograma 50 %; el macro dentro del iris está en foco y no pixelado | Desalineación, macro ampliado > regla ADR-16 |
| Despiece | Etiquetas sin solaparse con piezas ni entre sí en las 6 etapas; transición entre frames sin saltos perceptibles en scroll lento | Superposición, "doble imagen" fantasma persistente en reposo (la interpolación sólo debe verse en movimiento: en reposo `alpha ∈ {0,1}` al llegar a una etapa) |

### 4.3 Rúbrica (quality-security/visual-quality-rubric.md)
S1–S12 estática y D1–D10 dinámica, cada una con **cumple / defecto / NOT_RUN** y referencia a captura. Sin puntuaciones numéricas. Autocrítica Q1–Q10 con evidencia. Criterio de salida: controles aplicables ejecutados, 0 bloqueantes, problemas abiertos con motivo. `PASS` visual exige capturas y `blockers_open = 0`.

Criterios de referencia para este proyecto:
- **S1** el reloj domina la primera pantalla en 375 y 1440.
- **S7** ningún raster supera la regla ADR-16; `buckle` no aparece como protagonista.
- **S9** prueba: tapar el wordmark → ¿la página sigue siendo reconociblemente CHRONOS por la línea meridiana, el índice horario y la paleta? Debe serlo.
- **S12** la tabla §4.1 de CREATIVE_DIRECTION se cumple en las capturas.
- **D9** la versión reduced se revisa como una edición completa (capturas propias).
- **D10** FPS medidos (no estimados) en escenas pinneadas.

## 5. Performance
Presupuestos y procedimiento en TECH_ARCHITECTURE §9. Registro: instrumento, build, viewport/dispositivo, throttling, corridas (3), mediana. Objetivo ≠ medición: la tabla de resultados sólo se llena con datos medidos.

## 6. Seguridad
| Control | Verificación | Estado inicial |
|---|---|---|
| Query del configurador no se refleja en HTML | Unit + E2E con `?case=<script>` → default, DOM sin el valor | NOT_RUN |
| `localStorage` inválido ignorado | Unit | NOT_RUN |
| SVG inline seguro | Unit `svg-safety` | NOT_RUN |
| CSP sin violaciones | E2E con headers generados | NOT_RUN |
| Sin requests a terceros | E2E: todas las URLs solicitadas son del mismo origen | NOT_RUN |
| Dependencias | `npm audit --omit=dev`; revisión de scripts de instalación | NOT_RUN |
| Secretos | Búsqueda de patrones de claves en el repo antes de entregar | NOT_RUN |
Casos antiabuso de API (IDOR, carreras, etc.): **fuera de alcance** porque no existe API ni almacenamiento de servidor (registrar en `scope_exclusions`).

## 7. Definición de terminado del proyecto
1. RF-01..RF-11 con PASS o, para RF-07, BLOCKED justificado por gate.
2. typecheck, lint, unit, build, E2E: PASS.
3. a11y automática PASS + checklist manual §3 con resultados.
4. Rúbrica visual con 0 bloqueantes.
5. Presupuestos medidos o NOT_RUN justificado.
6. `EXECUTION_EVIDENCE.json` actualizado y validador ejecutado.
7. Handoff en `.ai-memory` actualizado.
