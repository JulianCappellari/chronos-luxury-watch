# Implementation backlog — CHRONOS web

Orden por dependencias. Los riesgos más altos (hero, gates 3D, transiciones) van primero, después del esqueleto estático que sirve de fallback universal.
Cada tarea termina con: código + pruebas indicadas en verde + entrada en `.ai-memory/history/TASK_LOG.md` + estado en la tabla de progreso de abajo.
Convenciones: `AC` = criterios de aceptación; `DoD` = definición de terminado; rutas relativas a la raíz.

## Tablero de progreso (Sonnet actualiza la columna Estado: TODO / IN_PROGRESS / DONE / BLOCKED)

| Fase | Tareas | Estado |
|---|---|---|
| 0 Bootstrap | F0-00 … F0-06 | DONE (git init authorized; TS 6.0.3 OK) |
| 1 Design system + arquitectura | F1-01 … F1-07 | DONE |
| 2 Hero + gates | F2-01 … F2-06 | DONE (G-HERO GO; G-3D NO-GO) |
| 3 Motor narrativo | F3-01 … F3-04 | DONE |
| 4 Mecanismo y macro | F4-01 … F4-05 | DONE |
| 5 Configurador | F5-01 … F5-04 | DONE (F5-03 visor 3D BLOCKED por G-3D) |
| 6 Responsive + a11y | F6-01 … F6-03 | DONE (lector de pantalla NOT_RUN) |
| 7 Performance | F7-01 … F7-04 | DONE (F7-04 Lenis no necesario; LCP/INP/GPU NOT_RUN) |
| 8 Tests + QA visual | F8-01 … F8-04 | DONE |
| 9 Correcciones + entrega | F9-01 … F9-03 | DONE salvo datos del autor (A-02) y despliegue |

**Prioridad de riesgo:** los dos spikes con gate (F2-01 shader, F2-05 visor 3D) dependen sólo de F0 y F1-04; **se ejecutan inmediatamente después de F1-04**, antes de F1-05..F1-07, para conocer cuanto antes si los momentos de mayor riesgo son viables. El resto de FASE 2 (F2-02..F2-04, F2-06) espera a F1-07.

```mermaid
flowchart LR
  F0[F0 Bootstrap] --> F14[F1-01..F1-04] --> G1[F2-01 gate shader] & G3[F2-05 gate 3D]
  F14 --> F15[F1-05..F1-06] --> F17[F1-07 Esqueleto estático]
  G1 & F17 --> F2[F2-02..F2-06 Hero]
  F2 --> F3[F3 Motor narrativo]
  F3 --> F4[F4 Escenas]
  F17 --> F5[F5 Configurador]
  F2 -. G-3D .-> F53[F5-03 Visor 3D]
  F4 & F5 --> F6[F6 Responsive/a11y] --> F7[F7 Performance] --> F8[F8 QA] --> F9[F9 Entrega]
```

---

## FASE 0 — Bootstrap y estructura

### F0-00 · Autorización de Git (no bloqueante)
- **Objetivo:** pedir al usuario autorización para `git init` + `.gitignore` (ADR-18).
- **AC:** respuesta registrada en `.ai-memory`. Si no autoriza, continuar sin Git.
- **DoD:** decisión anotada.

### F0-01 · Scaffold Next.js sin plantillas visuales
- **Archivos:** `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.gitignore`, `README.md` (esqueleto).
- **Dependencias:** F0-00 respondida o en espera.
- **Instrucciones:** crear manualmente (no `create-next-app` con plantilla de ejemplo, para no arrastrar estilos ni assets). Instalar las versiones exactas de TECH_ARCHITECTURE §2.3 excepto three/R3F/drei. `next.config.ts`: `output: 'export'`, `images: { unoptimized: true }`, `trailingSlash: false`, `reactStrictMode: true`. Scripts: `dev`, `build`, `typecheck`, `lint`, `test`, `e2e`, `budgets`, `predev`/`prebuild` → manifiesto.
- **No tocar:** `public/assets/chronos/**`, `production/**`, `docs/production/**`.
- **AC:** `npm run build` genera `out/index.html`; `public/assets/chronos` intacto (comparar conteo 138 y hashes de 5 archivos al azar contra el manifiesto).
- **Pruebas:** build; script de verificación de integridad de assets (ver F0-04).
- **Riesgos:** versiones con peer conflicts → registrar y resolver con la versión compatible más cercana; nunca `--force`.
- **DoD:** build verde + versiones instaladas registradas en `.ai-memory/PROJECT_CONTEXT.md`.

### F0-02 · Verificación de TypeScript y toolchain
- **Objetivo:** confirmar ADR-03.
- **AC:** `tsc --noEmit` y `next build` verdes con TS 6.0.3; si fallan por incompatibilidad, probar 5.9.3 y actualizar ADR-03.
- **DoD:** versión final anotada en DECISION_LOG.

### F0-03 · Servidor estático para pruebas
- **Archivos:** `scripts/serve-out.mjs`.
- **Instrucciones:** `node:http`, sirve `out/`, MIME para `.webp .webm .mp4 .glb .hdr .woff2 .svg`, soporte `Range` (videos), puerto por env.
- **AC:** `curl -I` a un MP4 con `Range: bytes=0-1` responde 206.
- **Pruebas:** test unitario del parser de Range.

### F0-04 · Manifiesto tipado e integridad de assets
- **Archivos:** `scripts/gen-asset-manifest.mjs`, `src/lib/assets/manifest.generated.ts` (gitignored o versionado; decidir: **versionado** para revisiones), `src/lib/assets/assets.ts`, `tests/unit/assets.test.ts`.
- **Instrucciones:** leer `docs/production/ASSET_MANIFEST.json` (estructura VERIFIED: `files[]` con `path`, `url`, `format`, `bytes`, `sha256`, `width`, `height`, `focalPoint`, `fallback`, `integration`, y `timeSeconds` en frames). Generar `Asset` (TECH_ARCHITECTURE §4). Funciones: `asset(key)`, `sequence(id)` (ordenada por nombre, con `timeSeconds`), `videoSource(id)`, `configuratorImage(config)`.
- **AC:** test verifica 138 entradas, que cada `fallback` existe, que las 12 imágenes del configurador existen para todas las combinaciones y que las 5 secuencias tienen 15/12/11/20/14 frames. Un script opcional `--verify-hashes` compara sha256 de disco con el manifiesto.
- **Riesgo:** caracteres no ASCII en el JSON (UTF-8) → leer como UTF-8 explícito.

### F0-05 · Arnés de pruebas
- **Archivos:** `vitest.config.ts`, `playwright.config.ts`, `tests/e2e/smoke.spec.ts`.
- **Instrucciones:** Playwright `webServer` = build + `serve-out`. Proyectos de viewport (TECH_ARCHITECTURE §12). Si Playwright 1.65.2 pide un Chromium no cacheado, **detenerse y pedir permiso** para `npx playwright install chromium`.
- **AC:** smoke: la página carga, `<h1>` visible, cero errores de consola.

### F0-06 · Presupuestos
- **Archivos:** `budgets.json`, `scripts/check-budgets.mjs`.
- **Instrucciones:** medir gz de JS referenciado por `out/index.html` (first load) y CSS. Comparar con TECH_ARCHITECTURE §9. Registrar la **línea base** del runtime de Next vacío.
- **AC:** script falla (exit 1) si se excede; línea base registrada en `.ai-memory`.

---

## FASE 1 — Design system y arquitectura

### F1-01 · Tokens
- **Archivos:** `src/app/globals.css` (`@theme`), `src/motion/tokens.ts`, `scripts/check-contrast.mjs`, `tests/unit/contrast.test.ts`.
- **Instrucciones:** colores, tipos, espacios, radios (0 y 2 px: el lenguaje es de líneas, casi sin redondeos), z-index, sombras (ninguna salvo halo meridiano), duraciones/eases (CREATIVE_DIRECTION §3).
- **AC:** test calcula contraste WCAG de pares texto/fondo usados y exige ≥ 4,5 (texto) y ≥ 3 (UI/foco).

### F1-02 · Fuentes
- **Archivos:** `src/app/fonts.ts`, `layout.tsx`.
- **Instrucciones:** `next/font/local` apuntando a los woff2 de `node_modules/@fontsource/instrument-serif/files/*latin*-400-normal.woff2` (+ italic) y `@fontsource-variable/inter/files/*latin*-wght-normal.woff2` (latin + latin-ext). `display: 'swap'`, `adjustFontFallback`. Preload sólo Instrument Serif Regular latin.
- **AC:** sin solicitudes a dominios externos; CLS por fuente ≤ 0,01 en E2E.

### F1-03 · Capacidades y preferencia de movimiento
- **Archivos:** `src/lib/capabilities.ts`, `src/providers/ExperienceProvider.tsx`, `src/components/shell/MotionToggle.tsx`, tests.
- **AC:** detección de `prefers-reduced-motion` (con listener de cambio), `navigator.connection.saveData`, WebGL2 (creando y liberando un contexto de prueba con `WEBGL_lose_context`), `pointer: fine`, `deviceMemory`; toggle persistido en `localStorage` con validación; SSR seguro (valores por defecto conservadores: reduced=false, webgl2=false hasta hidratar).
- **Pruebas:** unit con mocks de `matchMedia`; E2E `emulateMedia({ reducedMotion: 'reduce' })`.

### F1-04 · Infraestructura GSAP
- **Archivos:** `src/motion/gsap.ts`, `src/motion/conditions.ts`, `src/motion/useScene.ts`, `tests/unit/useScene.test.tsx`.
- **Instrucciones:** registrar `ScrollTrigger`, `SplitText`, `DrawSVGPlugin`, `useGSAP` una sola vez en cliente (`'use client'`, guard de `window`). Verificar importando desde `gsap/ScrollTrigger`, `gsap/SplitText`, `gsap/DrawSVGPlugin` que los plugins están en el paquete 3.15.1 (si alguno faltara: BLOCKED + alternativa CSS documentada). `useScene` según TECH_ARCHITECTURE §5.2.
- **AC:** test monta/desmonta un componente con una escena y verifica `ScrollTrigger.getAll().length === 0` tras desmontar.

### F1-05 · Primitivas de medios
- **Archivos:** `src/components/media/ResponsivePoster.tsx`, `CinematicVideo.tsx`, `VideoControls.tsx`, `FrameSequenceCanvas.tsx`, `MediaError.tsx`, tests.
- **Instrucciones:**
  - `ResponsivePoster`: `<picture>` con fuentes desktop/mobile (+compact vía `srcset` y `sizes`), `width/height` explícitos, `object-position` desde `focalPoint`, `data-scale-policy="macro|open"`.
  - `CinematicVideo`: máquina de estados `MediaState`; `preload="none"`; `play()` una vez al entrar (si no reduced y no saveData); pausa fuera de viewport; controles accesibles (Play/Pause/Replay, `aria-pressed`); error → poster + mensaje; selección de una sola codificación con `canPlayType`.
  - `FrameSequenceCanvas`: props `frames: Asset[]`, `progress: number (0..1)`; carga + `decode()` de todos los frames antes de habilitar; dibujo con interpolación por fundido; DPR ≤ 2; `ResizeObserver`; fallback a poster.
- **AC:** tests de la máquina de estados del video (play rechazado, error, ended); test del mapeo progreso→(i, alpha) incluyendo extremos 0 y 1.

### F1-06 · Shell
- **Archivos:** `src/components/shell/*`, `src/components/ui/*`, `src/content/copy.ts`, `site.ts`, `chapters.ts`, `product.ts`, `variants.ts`.
- **Instrucciones:** header fijo (wordmark SVG con `alt="CHRONOS"`), índice horario de 6 marcas (lista de enlaces con `aria-current="true"` en el activo, nombre visible en desktop), botón "Chapters" + `<dialog>` en mobile, skip links, footer con créditos "Original CGI. Conceptual calibre." y CTA (placeholder A-02).
- **AC:** navegación por teclado completa; `<dialog>` cierra con Escape y devuelve el foco.

### F1-07 · Esqueleto estático completo (vertical slice sin motion) ★
- **Objetivo:** los 6 capítulos con posters, textos, controles de video y el despiece como imagen + lista, **sin GSAP ni WebGL**. Esta versión **es** la base de reduced-motion y sin-JS.
- **Archivos:** `src/scenes/*/…Scene.tsx` en su forma estática, `page.tsx`.
- **AC:** E2E con JS deshabilitado muestra los 6 capítulos y sus imágenes; con `reducedMotion: 'reduce'` también; axe sin violaciones serias/críticas; capturas 375 y 1440 de cada capítulo en `docs/visual-review/f1-07/` revisadas (abrirlas).
- **DoD:** primer reporte de rúbrica estática S1–S12 (puede tener defectos abiertos con motivo).

---

## FASE 2 — Hero cinematográfico y gates de riesgo

### F2-01 · Spike + gate G-HERO (shader de ignición)
- **Archivos:** `src/webgl/meridian/{renderer.ts,shaders.ts,textures.ts,MeridianCanvas.tsx}`, página de laboratorio `src/app/lab/hero/page.tsx` (sólo con `CHRONOS_LAB=1`, igual que F2-05; permite ejecutar el gate antes de que exista el esqueleto F1-07), `tests/e2e/hero-gate.spec.ts`. Al integrarse en F2-03, el componente se monta en `OriginScene` y la página de laboratorio puede quedarse (excluida del build normal).
- **Instrucciones:** TECH_ARCHITECTURE §6 al pie de la letra. Exponer `window.__chronosHero = { setSweep, setReveal }` **sólo** en `NODE_ENV !== 'production'` para capturas deterministas.
- **AC (gate):** capturas en t = 0 / 0,6 / 1,1 / 1,7 / 2,4 s (vía `setSweep`) a 1440×900 DPR1 y DPR2 guardadas en `docs/visual-review/g-hero/`; criterios ACCEPTANCE_CRITERIA §4.2. Resultado GO/NO-GO registrado en DECISION_LOG (ADR-08).
- **Riesgos:** facetado de profundidad; costura en el borde de máscara.

### F2-02 · Composición del hero (desktop y mobile)
- **Archivos:** `src/scenes/origin/OriginScene.tsx`.
- **AC:** 1440×900: reloj completo, ≥ 48 px al borde derecho; texto en columnas 1–5; 375/390: titular en bloque sólido superior sin tapar asas ni corona; sin CLS.

### F2-03 · Timeline de ignición + puntero + skip
- **Archivos:** `src/scenes/origin/origin.timeline.ts`, `ChapterTitle.tsx` (SplitText).
- **Instrucciones:** tiempos y eases de CREATIVE_DIRECTION §4.2. SplitText por líneas con `mask: 'lines'`, revert al resize; esperar `document.fonts.ready`. Puntero amortiguado sólo `pointer: fine`. "Skip intro" → `tl.progress(1)`.
- **AC:** fotogramas inicio/medio/fin; titular legible en el fotograma medio; skip operable con teclado; sin RAF tras 500 ms de reposo.

### F2-04 · Fallbacks del hero
- **AC:** sin WebGL2 (Playwright Chromium con `--disable-webgl` / `--disable-3d-apis`) → video `origin` una vez; mobile → `origin-mobile.mp4`; reduced → poster iluminado; contexto perdido (forzado con `WEBGL_lose_context`) → poster sin errores no manejados; timeout de texturas (rutas con latencia simulada) → poster iluminado.

### F2-05 · Spike + gate G-3D (visor)
- **Archivos:** `src/viewer3d/` mínimo + página de laboratorio `src/app/lab/viewer/page.tsx` que sólo se genera cuando `CHRONOS_LAB=1` (en cualquier otro build, la ruta no existe; verificar en `out/`).
- **Instrucciones:** instalar three/R3F/drei (versiones §2.3). Cargar GLB, HDR, aplicar las 6 variantes leyendo `KHR_materials_variants` del JSON del parser.
- **AC (gate):** criterios ADR-07 con capturas lado a lado en `docs/visual-review/g-3d/`. FPS medido con un sampler propio de `requestAnimationFrame` durante 5 s de rotación automática (sin dependencias extra como `r3f-perf`).
- **DoD:** GO → continúa F5-03. NO-GO → desinstalar three/R3F/drei, borrar el lab, RF-07 = BLOCKED (CX-07).

### F2-06 · QA del hero
- **AC:** rúbrica S1–S3, S7, S9 y D2, D5, D7 sobre capturas del hero en 375/390/1440/1920; defectos corregidos o justificados.

---

## FASE 3 — Motor narrativo y transiciones

### F3-01 · Registro de capítulos y política de refresh
- **Archivos:** `src/content/chapters.ts`, `ExperienceProvider` (refresh por fuentes/medios), `src/components/shell/ChapterIndex.tsx`.
- **Instrucciones:** `refreshPriority` descendente por orden visual; navegación por índice con `ScrollTrigger` → `scrollTo` a `trigger.start` del capítulo (no al `offsetTop`, que no considera pins); actualizar hash con `replaceState` al cambiar de capítulo; al cargar con hash, esperar el primer refresh y luego posicionar.
- **AC:** E2E: cada enlace del índice deja visible el titular de su capítulo; back/forward funciona; recarga con hash posiciona correctamente.

### F3-02 · Iris de zafiro
- **Archivos:** `src/scenes/iris/IrisTransition.tsx`, `src/lib/projection.ts`, `src/content/geometry.ts`, tests.
- **Instrucciones:** **medir** centro y radio del zafiro en `hero/origin-desktop.webp` y `mobile/origin-portrait.webp` (abrir la imagen, ubicar el bisel en píxeles; registrar método). `projection.ts`: imagen→viewport con `object-fit: cover` + `object-position`. Mecánica CREATIVE_DIRECTION §4.3.
- **AC:** tests de proyección en 6 viewports; fotograma 50 % con desvío ≤ 1,5 % del ancho; reduced → corte directo.

### F3-03 · Línea meridiana
- **Archivos:** `src/components/ui/MeridianLine.tsx`.
- **AC:** 1 px físico (`transform: scaleY(1/dpr)` o `0.5px` en DPR2), halo según §3.2, `aria-hidden`.

### F3-04 · Progreso y capítulo activo
- **AC:** el índice refleja el capítulo con el 50 % del viewport; anuncio no intrusivo (sin región viva en cada cambio de capítulo).

---

## FASE 4 — Mecanismo y macro escenas

### F4-01 · Heart
- **Archivos:** `src/scenes/heart/HeartScene.tsx`.
- **AC:** CREATIVE_DIRECTION §4.4; clip una vez; estaciones 1–3 con botones; nota "conceptual"; reencuadre a 72vw en ≥ 1440 tras el iris; E2E de pausa fuera de viewport.

### F4-02 · Craft
- **Archivos:** `src/scenes/craft/CraftScene.tsx`.
- **Instrucciones:** antes de implementar, verificar el recorte 4:3 mobile de las 4 láminas (abrir imágenes) y fijar `object-position` por lámina en `geometry.ts` si el focal 0,5/0,5 recorta el detalle.
- **AC:** fotogramas 0/50/100 % por lámina; texto nunca bajo la línea; índice de 4 saltos.

### F4-03 · Precision: despiece en scrub
- **Archivos:** `src/scenes/precision/PrecisionScene.tsx`, `geometry.ts` (etapas).
- **Instrucciones:** leer `timeSeconds` de los 20 frames; definir 6 etapas (índice de frame donde cada pieza alcanza su separación máxima) inspeccionando los frames; medir el punto de anclaje de cada etiqueta en cada etapa. Stepper y teclado sincronizados con scroll.
- **AC:** fotogramas en las 6 etapas sin superposiciones (D6); FPS medido en 1440; reduced → stepper con 6 imágenes estáticas.

### F4-04 · Diagrama C01
- **Archivos:** `src/scenes/precision/C01Diagram.tsx`, `tests/unit/svg-safety.test.ts`.
- **Instrucciones:** leer el SVG en build (Server Component), validar seguridad, renderizar inline; ocultar con CSS su cabecera de texto duplicada si coincide con el titular del DOM (sin modificar el archivo). DrawSVG sobre grupos `g[stroke]`.
- **AC:** visible y completo sin JS; animación única al entrar.

### F4-05 · Finale
- **Archivos:** `src/scenes/finale/FinaleScene.tsx`.
- **Instrucciones:** comprobar que `chronos-wordmark.svg` usa trazos o rellenos; si son rellenos, DrawSVG no aplica: usar revelado por `clip-path` de izquierda a derecha sincronizado con la línea (decisión registrada).
- **AC:** fotogramas inicio/medio/fin; CTA enfocable; mobile con clip vertical.

---

## FASE 5 — Configurador

### F5-01 · Dominio
- **Archivos:** `src/scenes/configurator/configurator.reducer.ts`, `src/lib/config-url.ts`, tests.
- **AC:** 100 % de ramas del reducer; parseo de URL con valores válidos, inválidos, repetidos, mayúsculas (`?case=Champagne` → inválido → default; decisión: comparación estricta en minúsculas), parámetros extra ignorados.

### F5-02 · UI
- **Archivos:** `ConfiguratorScene.tsx`, `useConfigurator.ts`, `SegmentedControl.tsx`.
- **AC:** PRODUCT_SPEC §5.2 UC-1..UC-6, UC-8; imagen anterior visible hasta decodificar la nueva; región viva; botones Reset/Copy link con estados.

### F5-03 · Visor 3D (sólo si G-3D = GO)
- **Archivos:** `src/viewer3d/*`, botón en `ConfiguratorScene`.
- **AC:** UC-7 completo; chunk separado (verificar en `out/`); dispose al cerrar (memoria estable tras 5 aperturas, medida con `performance.memory` en Chromium); foco atrapado en el diálogo y devuelto al cerrar.

### F5-04 · Pruebas del configurador
- **AC:** E2E teclado (Tab/flechas/Espacio), touch (proyecto mobile con `hasTouch`), URL compartida, fallo de imagen (ruta abortada), Clipboard denegado.

---

## FASE 6 — Responsive y accesibilidad

### F6-01 · Matriz de viewports
- **AC:** capturas 375/390/768/1024/1440/1920/2560 de cada capítulo (estado final de cada escena) revisadas; sin overflow horizontal (`document.documentElement.scrollWidth <= innerWidth`); regla ADR-16 verificada.

### F6-02 · Teclado, foco y lector de pantalla
- **AC:** checklist manual ACCEPTANCE_CRITERIA §3 completo, con evidencia (lista de pasos realizados y resultado). Lector de pantalla: si NVDA/Narrator disponibles, recorrido básico; si no, NOT_RUN con motivo.

### F6-03 · Paridad reduced-motion y sin JS
- **AC:** misma información textual en los tres modos (test que compara el texto visible de cada capítulo entre modos).

---

## FASE 7 — Optimización y performance

### F7-01 · Medición de presupuestos
- **AC:** tabla TECH_ARCHITECTURE §9 rellenada con valores medidos (instrumento, viewport, corridas = 3, mediana). Los que no se puedan medir: NOT_RUN con motivo.

### F7-02 · Trabajo en reposo y memoria
- **AC:** 0 callbacks de RAF/s tras 3 s quietos en cada capítulo; texturas del hero liberadas tras el capítulo 2 (verificable con contador interno en dev).

### F7-03 · Seguridad del build
- **Archivos:** `scripts/csp-hashes.mjs`, `out/_headers` (o `vercel.json` según host elegido por el usuario; sin desplegar).
- **AC:** página servida localmente con la CSP generada → cero violaciones en consola; `npm audit --omit=dev` sin vulnerabilidades altas/críticas (o justificadas).

### F7-04 · Experimento Lenis (sólo si D10 falla por rueda)
- **AC:** comparación medida con/sin; retiro si empeora teclado, anclas o INP.

---

## FASE 8 — Tests y QA visual

### F8-01 · Suite E2E completa
- **AC:** todos los casos de ACCEPTANCE_CRITERIA §2 implementados y en verde, o FAIL/BLOCKED/NOT_RUN justificados.

### F8-02 · Captura de fotogramas de movimiento
- **Archivos:** `scripts/capture-motion.mjs`.
- **Instrucciones:** para cada ScrollTrigger con pin, scroll programático a `start`, `start+50%`, `end`, esperar 2 RAF, capturar; para timelines disparadas, `tl.progress(0|0.5|1)` vía hooks de dev. Desktop 1440 y mobile 390.
- **AC:** imágenes en `docs/visual-review/motion/` y **abiertas** para revisión.

### F8-03 · Rúbrica S1–S12 / D1–D10 y autocrítica Q1–Q10
- **Archivos:** `docs/visual-review/RUBRIC.md`.
- **AC:** cada criterio con cumple/defecto/NOT_RUN y enlace a captura; bloqueantes = 0 para PASS; máximo 3 rondas de corrección.

### F8-04 · Evidencia de ejecución
- **Archivos:** `docs/EXECUTION_EVIDENCE.json` (actualizar el de Codex: `has_ui: true`, `creative_showcase: true`, `uses_gsap_plugins: true`, `uses_webgl: true`, `has_narrative_motion: true`), ejecutar `python ~/.claude/skills/project-architect/scripts/validate-project.py --project .`.
- **AC:** validador ejecutado y resultado reportado tal cual.

---

## FASE 9 — Correcciones y entrega

### F9-01 · Rondas de corrección (≤ 3)
- **AC:** cada ronda registra defectos, cambios y capturas antes/después.

### F9-02 · Datos del autor y README
- **AC:** pedir al usuario nombre y URL de contacto para `site.ts` (A-02); README con comandos, arquitectura breve, créditos y límites (CGI, calibre conceptual).

### F9-03 · Handoff y memoria
- **AC:** `.ai-memory` actualizada (handoff, task log, contexto); preparación de despliegue documentada **sin desplegar**.
