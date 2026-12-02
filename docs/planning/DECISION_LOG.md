# Decision log — CHRONOS web (planificación Opus, 2026-12-01)

Formato ADR. Estados: `ACCEPTED`, `REVERSIBLE` (supuesto con condición de reversión), `GATED` (depende de un spike con criterio GO/NO-GO), `BLOCKED`.

---

### ADR-01 · Modo de experiencia y pipeline — ACCEPTED
- **Contexto:** pedido explícito "cinematográfica", "Apple", "3D", "portfolio".
- **Alternativas:** Premium Experience (landing editorial); Creative Showcase pipeline A (prerender-first); pipeline B (3D en vivo protagonista).
- **Elección:** Creative Showcase, **pipeline A** con dos intervenciones WebGL justificadas (shader de ignición; visor 3D condicional).
- **Justificación:** los recursos producidos son prerenders y secuencias; el GLB no tiene texturas (VERIFIED) y como protagonista daría acabado de demo.
- **Consecuencias:** la calidad depende de luz, ritmo y continuidad construidos en la web.
- **Riesgos:** percepción de "menos 3D" → compensado por el shader y el visor opcional.
- **Revisión:** si Codex entrega CX-07 y pasa G-3D con calidad ≥ renders, evaluar escenas 3D adicionales.

### ADR-02 · Next.js 16 App Router con `output: 'export'` — ACCEPTED
- **Alternativas:** Vite+React SPA; Astro con islas React; Next con servidor.
- **Elección:** Next.js 16.4.6, export estático, una ruta.
- **Justificación:** HTML prerenderizado (LCP y contenido sin JS), `next/font/local` con métricas de fallback, `dynamic()` para el chunk 3D, alineado con el pedido y con `vercel-react-best-practices`. Astro sería igual de válido técnicamente pero alejado del stack pedido.
- **Consecuencias:** sin optimización de `next/image` en export → los assets ya optimizados se sirven con `<picture>/<img>` y `srcset` manual.
- **Riesgos:** scripts inline del runtime vs CSP → hashes generados (ADR-14).
- **Revisión:** si hiciera falta backend (formulario real), pasar a hosting con servidor.

### ADR-03 · TypeScript 6.0.3 fijado — REVERSIBLE
- **Contexto:** `latest` = 7.0.2 (compilador nativo); compatibilidad con el type-check de Next no verificada.
- **Alternativas:** 7.0.2; 6.0.3; 5.9.3.
- **Elección:** 6.0.3.
- **Revisión:** F0-02 ejecuta `next build` + `tsc --noEmit`; si falla, 5.9.3. Probar 7.x en una rama posterior.

### ADR-04 · Estilos con Tailwind 4 + tokens `@theme`; sin librería de componentes — ACCEPTED
- **Alternativas:** CSS Modules; shadcn/Radix/React Aria.
- **Justificación:** la interfaz interactiva se reduce a radios, botones, `<dialog>` y toggle; los elementos nativos son accesibles. Tailwind da velocidad con tokens únicos.
- **Riesgo:** clases arbitrarias → regla: colores, tipos y espacios sólo desde tokens.

### ADR-05 · GSAP como único motor DOM (ScrollTrigger, SplitText, DrawSVG) — ACCEPTED
- **Alternativas:** Motion; CSS scroll-driven; Anime.js.
- **Justificación:** pins, scrubs y timelines sincronizadas con uniforms WebGL; licencia estándar sin cargo (VERIFIED en npm).
- **Consecuencias:** Motion **no** se instala (evita conflictos de propiedad).
- **Revisión:** si GSAP cambia licencia o el bundle excede presupuesto.

### ADR-06 · Sin Lenis en la base — REVERSIBLE
- **Justificación:** `scrub` numérico suaviza el progreso sin alterar el scroll nativo; menos riesgos en anclas, teclado, sticky y touch.
- **Revisión:** experimento F7-04 si D10 detecta saltos con rueda en el despiece; criterio de retiro: cualquier regresión de teclado/anclas o INP.

### ADR-07 · Visor 3D en vivo sólo bajo gate G-3D — GATED
- **Contexto:** GLB 5,19 MiB, 204.744 triángulos, sin texturas ni UVs verificadas, 6 variantes `KHR_materials_variants` (VERIFIED). Three no aplica variantes automáticamente.
- **Alternativas:** 3D protagonista; 3D opcional; sin 3D.
- **Elección:** opcional en el configurador ("Inspect in 3D"), lazy, sólo si el spike F2-05 da GO.
- **Criterio GO:** en 1440×900, comparado lado a lado con `configurator/*-front.webp`: (a) materiales distinguibles (titanio vs champagne vs obsidian) sin aspecto plástico, (b) zafiro con transmisión correcta (no opaco ni invisible), (c) sin z-fighting ni caras invertidas visibles, (d) ≥ 50 fps en desktop de referencia, (e) variantes correctas en las 6 combinaciones. NO-GO si falla (a), (b) o (c).
- **Consecuencias NO-GO:** se desinstalan three/R3F/drei; RF-07 queda `BLOCKED` con referencia a CX-07.
- **Revisión:** llegada de CX-07.

### ADR-08 · Shader WebGL2 propio para la ignición — GATED
- **Alternativas:** video de revelado; Three/OGL; CSS (máscara + gradiente).
- **Elección:** WebGL2 sin librería; gate G-HERO (F2-01).
- **Justificación:** existen depth y mask alineados (VERIFIED); permite luz interactiva real sobre el render, imposible con video.
- **NO-GO:** desktop usa `video/origin.mp4` como revelado; el momento extraordinario 1 pasa a ser "video + titulares sincronizados" y se registra la pérdida.

### ADR-09 · Secuencia `layers` en canvas con interpolación para el despiece — ACCEPTED
- **Alternativas:** scrub de video (sin keyframes densos); 3D en vivo; stepper estático.
- **Justificación:** el despiece *es* el contenido; el usuario debe controlarlo. 20 frames × 960×540 = 360 KB (VERIFIED).
- **Revisión:** CX-04 (60 frames) se integra cambiando la clave del manifiesto.

### ADR-10 · Videos disparados (no scrub) con controles — ACCEPTED
- **Justificación:** Codex lo recomienda ("no ligar el desplazamiento de toda la página a la reproducción", DOCUMENTED) y los clips 1152×648 no tienen GOP apto para seek preciso.

### ADR-11 · Sin precios ni flujo de compra; CTA al autor — REVERSIBLE (A-02, A-03)
- **Justificación:** el objetivo comercial real es captar clientes del autor; precios ficticios inducen comercio falso.

### ADR-12 · Persistencia del configurador en la URL — ACCEPTED
- **Alternativas:** `localStorage`; estado volátil.
- **Justificación:** compartible, sin estado fantasma, testeable.

### ADR-13 · Copy en inglés — REVERSIBLE (A-01)

### ADR-14 · CSP con hashes generados post-build — ACCEPTED
- **Alternativas:** `'unsafe-inline'` en scripts; nonces (imposibles en estático).
- **Riesgo:** hashes desactualizados si el build cambia → el script corre en cada `build`.

### ADR-15 · No modificar recursos de Codex; pedido CX-01..08 — ACCEPTED
- **Justificación:** restricción del usuario y trazabilidad. Mejoras de fidelidad entran por manifiesto.

### ADR-16 · Regla de ampliación de rasters — ACCEPTED
- **Contexto:** ningún raster supera 1920 px; los macros muestran aproximaciones del renderer al ampliar (VERIFIED).
- **Alternativas:** sin límite (a sangre siempre); límite 1,0× (imposible en DPR2 sin miniaturizar todo); límite graduado.
- **Regla:** ampliación = `clientWidth × devicePixelRatio / naturalWidth` (o `videoWidth`), medida **en reposo**: stills macro (`data-scale-policy="macro"`) ≤ 1,5; stills abiertos (`open`) ≤ 1,6; video (`video`) ≤ 1,6. Elementos en transición activa (iris, barridos) exentos. Implementación CSS: `width: min(<composición>, calc(<nativo>px * <límite> / var(--dpr)))` con `--dpr` fijado por media queries de resolución.
- **Verificación:** test E2E `layout.spec` en 1440 DPR1, 1440 DPR2 y 390 DPR3.
- **Revisión:** al integrar CX-01..CX-03 los límites se recalculan solos por `naturalWidth`.

### ADR-17 · Iris de zafiro circular con coordenadas medidas — REVERSIBLE
- **Contexto:** no existe máscara de abertura (CX-05).
- **Elección:** círculo del zafiro medido sobre el poster (F3-02).
- **Revisión:** con CX-05, reemplazar por `mask-image` con la forma de la abertura.

### ADR-18 · Repositorio Git — BLOCKED (requiere autorización del usuario)
- **Contexto:** el directorio no es repositorio Git; las reglas del proyecto prohíben `git init` sin permiso.
- **Recomendación:** que el usuario autorice `git init` antes de FASE 0 para checkpoints por fase. Sin Git, Sonnet trabaja igual y registra cambios en `.ai-memory`.

---

## Decisiones de implementación (Sonnet, 2026-12-01)

### ADR-19 · GSAP cargado en diferido y sin `@gsap/react` — ACCEPTED
- **Contexto:** el runtime vacío de Next ya consume 131,6 KB gz de los 170 KB de presupuesto. GSAP core + ScrollTrigger + SplitText + DrawSVG ≈ 45 KB gz.
- **Elección:** `src/motion/runtime.ts` (sin import de gsap) carga `src/motion/gsap.ts` con `import()` bajo demanda; `useScene` implementa el contexto/`matchMedia`/revert propio. `@gsap/react` se desinstaló (no es posible el hook `useGSAP` con carga diferida).
- **Efecto:** GSAP queda fuera del first-load (medido en F7-01). Contrapartida: las escenas se construyen unos cientos de ms después de la hidratación; el hero usa una clase `hero-ready` con failsafe de 3 s para no dejar texto invisible.

### ADR-20 · Gate G-HERO (shader de ignición) = GO — ACCEPTED
- **Evidencia:** capturas `docs/visual-review/g-hero/` (t = 0 / 0,6 / 1,1 / 1,7 / 2,4 s, DPR1 y DPR2) y `g-hero-v2/`. La franja ilumina la caja con especular derivado de la profundidad, sin costura en el borde de máscara y sin banding visible en el fondo; estado final idéntico al poster iluminado.
- **Ajustes tras la revisión visual (desviaciones menores del §6):** la franja recorre sólo el rango x∈[0,30; 1,05] (con −0,25..1,25 cruzaba la caja en <0,4 s), `uWidth` 0,085 (en vez de 0,12) y se añadió un rastro que se desvanece detrás de la franja para evitar el apagón antes del `uReveal`.
- **Limitación:** medido con SwiftShader (GPU por software); el rendimiento en GPU real queda NOT_RUN.
- **Hook de captura:** `window.__chronosHero.setTime(s)` sólo existe con `?lab=1` en la URL (en vez de página `/lab` con `CHRONOS_LAB=1`, que con `output: export` generaría la ruta siempre). No expone datos ni acciones sensibles.

### ADR-21 · Gate G-3D (visor) = NO-GO — ACCEPTED
- **Spike:** three@0.187.0 instalado **fuera del proyecto** (carpeta temporal), GLB + HDR de Codex, variantes aplicadas a mano desde `KHR_materials_variants` (conteo de mappings aplicados: 8 y 6 en las variantes no por defecto). Capturas en `docs/visual-review/g-3d/`.
- **Criterios ADR-07:** (a) materiales distinguibles: **cumple** (obsidian oscuro, titanio plateado, champagne dorado). (b) zafiro con transmisión: **falla**, la esfera se ve borrosa/lechosa a través del cristal, claramente peor que el render. (c) z-fighting/caras invertidas: sin defectos visibles en estas tomas. (d) ≥ 50 fps: **NOT_RUN** (SwiftShader dio 4 fps, no representativo). (e) variantes correctas: **cumple** visualmente.
- **Resultado:** NO-GO por (b). RF-07 queda **BLOCKED** (pendiente de CX-07: GLB con UVs/mapas y transmisión revisada). `three`, R3F y drei **no se instalaron** en el proyecto. El botón "Inspect in 3D" no existe (`G3D_ENABLED = false`).
- **Revisión:** llegada de CX-07 o GPU real para medir (d).

### ADR-22 · Reencuadre del macro del corazón a 66vw — ACCEPTED
- La final del iris reencuadra el macro (escala 0,66 + traslación a la derecha) en vez de 72vw, para dejar una columna de texto utilizable (≈ 322 px en 1440). El marco cumple ADR-16 (`--macro-max` 1500/1125/750 px según densidad).
- La transición hero→heart termina con el macro enmarcado sobre obsidiana (desktop) o desvanecido a obsidiana (mobile) para evitar la repetición de imagen entre secciones consecutivas.

### ADR-23 · Anclas del despiece con deriva — ACCEPTED
- Las piezas siguen moviéndose tras su etapa; cada etapa guarda ancla en su fotograma y ancla final, y la guía se actualiza con el scroll (escritura directa al DOM). Valores leídos de superposiciones de cuadrícula (`docs/visual-review/f4-03`).

### Otros ajustes
- Clase CSS `.overline` renombrada a `.eyebrow`: Tailwind define `.overline { text-decoration: overline }` y dibujaba una línea sobre el rótulo.
- Diagrama C01: se inlinea una copia procesada en build (sin textos en español ni fondo opaco); el archivo de Codex no se modifica; leyenda en inglés en el DOM.
- Los botones de video usan etiqueta cambiante (Play/Pause/Replay) sin `aria-pressed` para no duplicar la señal.
