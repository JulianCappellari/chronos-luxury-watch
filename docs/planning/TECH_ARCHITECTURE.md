# CHRONOS ÉON 01 — Arquitectura técnica

> Estado: PROPOSED. Versiones consultadas en el registro npm el 2026-12-01 con `npm view` (VERIFIED como "publicada", **no** como "compatible en este repo": la compatibilidad se verifica en F0-02). No se instaló nada.

## 1. Entorno verificado (2026-12-01)

| Herramienta | Versión | Evidencia |
|---|---|---|
| Node.js | 24.21.0 | `node --version` |
| npm | 11.16.0 | `npm --version` |
| pnpm | no instalado | — (usar npm) |
| Git | 2.45.2 | `git --version`; **el proyecto no es un repositorio Git** |
| Python | 3.12.4 | (pipeline de Codex) |
| FFmpeg/FFprobe | 9.0.2 | `ffmpeg -version` |
| Navegadores Playwright en caché | chromium-1248, chromium-1255, chromium_headless_shell-1255, ffmpeg-1013 | `~/AppData/Local/ms-playwright` |

## 2. Evaluación de tecnologías (incluye la guía de 61 herramientas del usuario)

La guía "Guía Maestra de Librerías UX/UI y Animaciones 2026" (47 páginas) se evaluó a través de su extracción textual incluida en `premium-ux-ui/references/tool-catalog.md` y `complete-uxui-source.md` (misma edición y número de páginas; el PDF no pudo renderizarse localmente por falta de poppler). Se aplicó su checklist de 10 puntos. **Adoptar una herramienta de la guía no es obligatorio; cada adopción o rechazo tiene motivo.**

### 2.1 Adoptadas

| Herramienta (n.º guía) | Versión | Problema que resuelve | Por qué no algo más simple | Integración | Riesgo | Fallback | Costo | Cómo se comprueba su aporte |
|---|---|---|---|---|---|---|---|---|
| Next.js (—) | 16.4.6 | HTML estático prerenderizado (poster LCP y contenido sin JS), fuentes locales con métricas de fallback, code splitting por `dynamic()` | Vite SPA no entrega HTML de contenido sin plugin SSG; Astro sería válido pero el usuario pidió Next/React y `vercel-react-best-practices` | App Router, `output: 'export'`, una ruta | Scripts inline del runtime complican CSP (mitigado por hashes, §10) | — | Runtime ≈ 90–110 KB gz (medir en F0-06) | Test sin JS (RF-11) + LCP medido |
| React | 19.3.1 | Componentes, estado del configurador | — | — | — | — | — | — |
| TypeScript | **6.0.3** (pin) | Tipos de dominio y manifiesto | TS 7.0.2 (`latest`, compilador nativo) tiene riesgo de incompatibilidad con la API que usa el chequeo de tipos de Next | `tsc --noEmit` en CI | Si 6.0.3 falla con Next 16.4.6, probar 5.9.3 | 5.9.3 | 0 | `npm run typecheck` |
| Tailwind CSS (17) | 4.3.5 + `@tailwindcss/postcss` 4.3.5 | Tokens (`@theme`) y layout responsive consistentes | CSS Modules puro también sirve; Tailwind acelera a Sonnet y la guía lo recomienda | `@theme` con tokens de CREATIVE_DIRECTION §3 | Clases arbitrarias sin sistema | — | ≈ 10–20 KB CSS gz | Revisión de que no hay colores fuera de tokens (lint de búsqueda) |
| clsx (31) | 2.1.1 | Clases condicionales | Concatenación manual frágil | `cn()` local | — | — | < 1 KB | — |
| GSAP core + ScrollTrigger (01, 02) | 3.15.1 | Timelines coreografiadas y escenas pinneadas con scrub | CSS scroll-driven no tiene soporte completo en Safari/Firefox para todo el set (pin, callbacks, snap a etapas) | `src/motion/gsap.ts` registra plugins una vez; `useGSAP` | Pinning excesivo, refresh | Reduced = sin pin | ≈ 45 KB gz (estimado, medir) | Fotogramas por transición |
| @gsap/react (—) | 2.1.2 | Contexto y cleanup automático en React | `useEffect` manual propenso a fugas | `useGSAP({ scope })` | — | — | < 2 KB | Test de desmontaje sin ScrollTriggers residuales |
| GSAP SplitText (47) | incluido en gsap 3.15.1 | Revelado por líneas sincronizado con la luz | CSS no divide líneas reales tras el reflow | Sólo titulares de capítulo (6), `autoSplit`/revert al resize, `aria` intacto | Reflow tras carga de fuente | Texto estático | ≈ 5 KB | Captura de líneas en 375 y 1440 |
| GSAP DrawSVG (50) | incluido | Líneas guía del despiece, diagrama C01, wordmark | `stroke-dashoffset` manual requiere medir paths y no es robusto a `vector-effect` | Sólo en capítulos 4 y 6 | Paths no aptos (rellenos) | SVG estático visible | ≈ 3 KB | Fotogramas |
| Three.js (10) + R3F + Drei (11) | three 0.187.0, @react-three/fiber 9.8.2 (peer React ≥19 <19.4 ✔), @react-three/drei 10.7.9 | Inspección 3D libre del producto (lo único que un render no puede hacer) | Visor nativo `<model-viewer>` agrega otra pila y no comparte React | **Chunk lazy** cargado sólo al pulsar "Inspect in 3D", **condicionado al gate G-3D** | GLB sin texturas → aspecto plano (R-03) | Imagen de la combinación | ≈ 200–260 KB gz on-demand + GLB 5,2 MB | Gate G-3D con capturas comparadas |
| Fontsource (38) | @fontsource/instrument-serif 5.3.0, @fontsource-variable/inter 5.3.0 | Fuentes autoalojadas sin terceros | Google Fonts en runtime viola RNF-05 | Archivos woff2 referenciados por `next/font/local` | Pesos excesivos | Pila de sistema con métricas | ≈ 60–90 KB (2 familias, subsets) | Lighthouse/inspección de red |
| FFmpeg (60) | 9.0.2 (local) | Sólo verificación (`ffprobe`) de medios | — | Scripts de QA | — | — | — | — |
| Vitest (—) | 5.1.2 (peer Vite ^6.4/7/8) | Unit e integración de dominio | Jest más lento y configuración ESM extra | `vitest` + `@vitejs/plugin-react` 6.3.0 + jsdom | Peer de Vite | — | dev | Cobertura de dominio |
| Testing Library | @testing-library/react 16.3.3 | Configurador accesible | — | — | — | — | dev | — |
| Playwright (—) | @playwright/test 1.65.2 | E2E, viewports, reduced-motion, sin JS, aborto de medios, capturas de fotogramas | — | `playwright.config.ts` con proyectos por viewport | La versión puede exigir un Chromium distinto del cacheado → **pedir permiso antes de `npx playwright install`** | — | dev | Suite E2E |
| @axe-core/playwright | 4.14.1 | Barrido automático a11y por capítulo | — | — | No sustituye revisión manual | — | dev | Reporte |
| WebGL2 + GLSL propio (—) | API del navegador | Shader de ignición sobre poster+profundidad | OGL/Three para un quad de pantalla completa es peso innecesario | `src/webgl/meridian/` (~4–6 KB) | Pérdida de contexto, GPU débil | Video o poster | 1 contexto, 1 draw call | Gate G-HERO |
| Canvas 2D (—) | API | Scrub del despiece con interpolación | Video scrub no es fiable sin keyframes densos | `FrameSequenceCanvas` | Decodificación | Imagen + stepper | Bajo | Fotogramas + FPS medido |
| SVG (—) | — | Diagrama, wordmark, índice horario | — | Inline | — | — | — | — |

### 2.2 Evaluadas y no adoptadas

| Herramienta | Motivo del rechazo | Condición para reconsiderar |
|---|---|---|
| Motion (03) 14.14.0 | Duplicaría a GSAP en el DOM; las transiciones del configurador se resuelven con CSS/GSAP | Si aparece UI con layout animations complejas (no previsto) |
| Lenis (07) 1.3.30 | `scrub` numérico de ScrollTrigger suaviza el progreso sin secuestrar el scroll; Lenis agrega riesgo en anclas, teclado y `position: sticky` | Si en QA la rueda del mouse produce saltos visibles en el despiece (D10) → experimento aislado F7-04 con criterio de retiro |
| Anime.js (04), React Spring (05), Animate.css (30) | Motores redundantes con GSAP | — |
| CSS scroll-driven animations (06) | Se usa CSS para micro-estados; no para escenas (soporte desigual y sin pin) | Cuando el soporte sea universal |
| View Transitions (06) | Página única; no hay navegación entre rutas | Si se agregan rutas |
| Barba.js (08), Swup (09) | Incompatibles con el router de Next / innecesarios | — |
| OGL (12) | El shader cabe en WebGL2 puro | Si se agregan >2 efectos shader |
| PixiJS (13) | Sin necesidad 2D GPU | — |
| Spline (14), Unicorn Studio (15) | Servicios externos, embeds pesados, branding/plan; contradicen el modelo propio de Codex | — |
| Theatre.js (16) | GSAP cubre la coreografía; editor innecesario | — |
| shadcn/ui (18), Radix (19), React Aria (20), Animate UI (25) | La UI interactiva es: radios, botones, un `<dialog>` y un toggle. Los elementos nativos cumplen accesibilidad con menos peso | Si se agregan menús/selects complejos |
| React Bits (21), Magic UI (22), Aceternity (23), Motion Primitives (24), 21st.dev | Efectos genéricos reconocibles (beams, glow, bento) que contradicen la dirección artística y la regla de originalidad | Nunca como base; sólo como referencia de patrón si se reescribe |
| Codrops, Osmo | Fuentes de inspiración/tutoriales, no dependencias | Consulta de técnicas, sin copiar código ni assets |
| Rive (26), Lottie (27), SVGator (57) | No hay necesidad de state machines vectoriales; requieren editor/cuenta | — |
| Embla (28), Swiper (29) | No hay carruseles (decisión de diseño) | — |
| React Postprocessing (52) | El visor 3D no necesita bloom/DoF; costo de GPU | Si G-3D pasa y la comparación con/sin mejora S7 mediblemente |
| VFX-JS (53), Curtains.js (54) | Distorsiones de imagen sin relación con el producto | — |
| glTF Transform (55) | Útil para el GLB, pero **modificar el GLB = modificar un recurso de Codex** | Pedido CX-07 lo resuelve en origen |
| gltfjsx (56) | El modelo se carga con `useGLTF` y se recorre por nombre de nodo; no hace falta generar código | — |
| Sharp (61) | Los assets ya están optimizados por Codex; no se generan derivados en esta fase | Si llegan CX-01 sin variantes |
| Blender (58), Figma (59) | No instalados / sin acceso verificado | — |
| Howler (39) | Sin audio | V1 futuro |
| Kits (40–46), iconos (33, 36, 37), SweetAlert2 (34), react-intersection-observer (35), Cloudinary (46) | Fuera de necesidad; `IntersectionObserver` nativo basta; sin CDN de medios | — |

### 2.3 Lista exacta de dependencias a instalar (FASE 0)
```
dependencies:    next@16.4.6 react@19.3.1 react-dom@19.3.1 gsap@3.15.1 @gsap/react@2.1.2 clsx@2.1.1
                 @fontsource/instrument-serif@5.3.0 @fontsource-variable/inter@5.3.0
                 three@0.187.0 @react-three/fiber@9.8.2 @react-three/drei@10.7.9   (instalar en F2-05, sólo para el spike G-3D)
devDependencies: typescript@6.0.3 @types/react @types/react-dom @types/node @types/three
                 tailwindcss@4.3.5 @tailwindcss/postcss@4.3.5
                 eslint@10.16.0 eslint-config-next@16.4.6
                 vitest@5.1.2 @vitejs/plugin-react@6.3.0 jsdom @testing-library/react@16.3.3 @testing-library/user-event
                 @playwright/test@1.65.2 @axe-core/playwright@4.14.1
```
Versiones exactas (sin `^`) y `package-lock.json` versionado. Las `@types/*` se fijan a la versión que resuelva npm en F0-01 y se registran. Si `three`/R3F no superan G-3D, **se desinstalan** (no quedan dependencias muertas).

## 3. Estructura de directorios

```
chronos-luxury-watch/
├─ docs/ (production/ de Codex: solo lectura; planning/: este plan; visual-review/: capturas QA)
├─ production/                      (Codex, solo lectura)
├─ public/assets/chronos/           (Codex, solo lectura)
├─ scripts/
│  ├─ gen-asset-manifest.mjs        lee docs/production/ASSET_MANIFEST.json → src/lib/assets/manifest.generated.ts
│  ├─ check-budgets.mjs             mide out/ (JS inicial gz, CSS, HTML) contra budgets.json
│  ├─ csp-hashes.mjs                calcula sha256 de scripts inline en out/*.html → out/_headers
│  └─ capture-motion.mjs            (Playwright) capturas 0/50/100 % por escena → docs/visual-review/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx                 <html lang>, fuentes, metadata, ExperienceProvider
│  │  ├─ page.tsx                   compone los 6 capítulos (Server Component)
│  │  ├─ globals.css                @import tailwind, @theme tokens, estilos base, reduced-motion
│  │  └─ icon.svg / opengraph-image.png (estático derivado de assets existentes, sin modificar originales)
│  ├─ content/
│  │  ├─ copy.ts                    todo el texto visible (A-01)
│  │  ├─ product.ts                 datos de ÉON 01 (Watch Bible)
│  │  ├─ variants.ts                cajas, correas, vistas
│  │  ├─ chapters.ts                registro de capítulos (id, ancla, orden, assets, distancias de pin)
│  │  ├─ geometry.ts                coordenadas medidas (zafiro, puntos de etiquetas por etapa)
│  │  └─ site.ts                    autor, contactUrl (placeholders)
│  ├─ lib/
│  │  ├─ assets/manifest.generated.ts, assets.ts (resolve, srcset, sequence frames)
│  │  ├─ capabilities.ts            detección: reducedMotion, saveData, webgl2, pointerFine, deviceMemory, viewport tier
│  │  ├─ config-url.ts              parse/serialize del configurador
│  │  ├─ projection.ts              coordenadas imagen→viewport con object-fit/position
│  │  └─ telemetry.ts               solo console.debug en dev + eventos de error en window (sin red)
│  ├─ motion/
│  │  ├─ gsap.ts                    registro único de plugins (client-only)
│  │  ├─ tokens.ts                  duraciones, eases, distancias
│  │  ├─ conditions.ts              queries de gsap.matchMedia
│  │  └─ useScene.ts                hook estándar de escena (scope, matchMedia, cleanup, refresh)
│  ├─ providers/ExperienceProvider.tsx   capacidades + preferencia de motion + estado de capítulo activo
│  ├─ components/
│  │  ├─ shell/ Header, ChapterIndex, ChapterDialog (mobile), MotionToggle, SkipLinks, Footer
│  │  ├─ media/ ResponsivePoster, CinematicVideo, VideoControls, FrameSequenceCanvas, MediaError
│  │  └─ ui/ Overline, ChapterTitle (SplitText), MeridianLine, Button, SegmentedControl, LiveRegion
│  ├─ webgl/meridian/ MeridianCanvas.tsx, renderer.ts, shaders.ts, textures.ts
│  ├─ scenes/
│  │  ├─ origin/ OriginScene.tsx, origin.timeline.ts
│  │  ├─ iris/ IrisTransition.tsx
│  │  ├─ heart/ HeartScene.tsx
│  │  ├─ craft/ CraftScene.tsx
│  │  ├─ precision/ PrecisionScene.tsx, C01Diagram.tsx (SVG leído en build)
│  │  ├─ configurator/ ConfiguratorScene.tsx, useConfigurator.ts, configurator.reducer.ts
│  │  └─ finale/ FinaleScene.tsx
│  └─ viewer3d/ (chunk lazy; solo si G-3D=GO) Viewer3D.tsx, Watch.tsx, variants.ts
├─ tests/ unit/, e2e/, fixtures/
├─ budgets.json
├─ next.config.ts  playwright.config.ts  vitest.config.ts  eslint.config.mjs  postcss.config.mjs  tsconfig.json
└─ README.md
```

```mermaid
flowchart TD
  subgraph Build
    M[docs/production/ASSET_MANIFEST.json] -->|gen-asset-manifest| G[manifest.generated.ts]
    SVG[c01-diagram.svg] -->|fs read en Server Component| P4
  end
  subgraph Runtime
    L[layout.tsx] --> EP[ExperienceProvider<br/>capabilities + motion pref]
    EP --> PG[page.tsx]
    PG --> P1[OriginScene] & IR[IrisTransition] & P2[HeartScene] & P3[CraftScene] & P4[PrecisionScene] & P5[ConfiguratorScene] & P6[FinaleScene]
    P1 --> MC[MeridianCanvas WebGL2]
    P5 -.lazy, gate G-3D.-> V3[Viewer3D R3F]
    P1 & IR & P2 & P3 & P4 & P6 --> US[useScene → GSAP/ScrollTrigger]
    G --> AS[assets.ts] --> P1 & P2 & P3 & P4 & P5 & P6
  end
```

## 4. Contratos TypeScript

```ts
// src/content/product.ts
export interface Product {
  id: 'eon-01'; brand: 'CHRONOS'; collection: 'ÉON 01';
  tagline: string;                 // "Time Redefined."
  specs: { caseDiameterMm: 41; lugToLugMm: 48; thicknessMm: 12.7; strapWidthMm: [22, 18];
           calibre: { name: 'C01'; winding: 'manual'; conceptual: true } };
  campaignTime: '10:08';
}

// src/content/variants.ts
export type CaseId = 'obsidian' | 'titanium' | 'champagne';
export type StrapId = 'carbon' | 'umber';
export type ViewId = 'front' | 'back';
export interface MaterialOption<Id extends string> {
  id: Id; label: string; description: string;
  swatch: { hex: string; label: string };   // el color siempre acompaña al nombre
}
export interface Variant {                  // combinación caja×correa
  caseId: CaseId; strapId: StrapId;
  gltfVariant: `${CaseId}-${StrapId}`;     // nombre KHR_materials_variants (VERIFIED)
  views: Record<ViewId, AssetKey | null>;   // null ⇒ vista no disponible (hoy nunca)
}
export interface Configuration { caseId: CaseId; strapId: StrapId; view: ViewId }
export const DEFAULT_CONFIGURATION: Configuration = { caseId: 'obsidian', strapId: 'carbon', view: 'front' };

// src/lib/assets/assets.ts
export type AssetKey = string & { __brand: 'AssetKey' };   // ruta relativa del manifiesto
export type AssetKind = 'image' | 'video' | 'sequence-frame' | 'model' | 'texture' | 'vector' | 'environment';
export interface Asset {
  key: AssetKey; url: string; kind: AssetKind; format: string; bytes: number;
  width?: number; height?: number; durationS?: number; fps?: number;
  focalPoint: [number, number]; fallback?: AssetKey; alt?: string;
  timeSeconds?: number;                     // frames de secuencia
}
export interface SequenceAsset { id: 'origin' | 'heart' | 'craft' | 'layers' | 'final'; frames: Asset[]; width: 960; height: 540 }
export interface VideoSource { mp4: Asset; webm?: Asset; poster: Asset; mobile?: { mp4: Asset; poster: Asset } }

// src/content/chapters.ts
export type ChapterId = 'origin' | 'heart' | 'craft' | 'precision' | 'configurator' | 'finale';
export interface Chapter {
  id: ChapterId; index: 1 | 2 | 3 | 4 | 5 | 6; anchor: string;      // '#the-origin'…
  overline: string; title: string; summary: string;
  tone: 'obsidian' | 'graphite' | 'warm';
  hero: AssetKey; reducedMotionPoster: AssetKey;
  scene: SceneSpec;
}
export interface SceneSpec {
  mechanism: 'ignition' | 'iris' | 'triggered-video' | 'wipe-plates' | 'frame-scrub' | 'interactive' | 'finale';
  pin: null | { desktopVh: number; mobileVh: number };
  scrub: number | false;                    // segundos de suavizado
  refreshPriority: number;                  // mayor = se calcula antes (orden visual descendente)
}

// src/motion/tokens.ts
export interface MotionTokens {
  duration: { instant: 0.12; quick: 0.24; base: 0.48; slow: 0.9; cinematic: 1.6 };
  ease: { enter: 'power3.out'; exit: 'power2.in'; move: 'power2.inOut'; title: 'expo.out'; linear: 'none' };
  stagger: { lines: 0.12; items: 0.06 };
  scrub: { default: 0.6; plates: 0.5 };
  distance: { rise: 24; parallax: 0.15 };
}
export interface AnimationSpec {           // declaración por elemento para tablas de motion/test
  target: string; property: string; from: unknown; to: unknown;
  trigger: 'load' | 'enter' | 'scrub' | 'interaction';
  durationToken?: keyof MotionTokens['duration']; ease?: keyof MotionTokens['ease'];
  kind: 'decorative' | 'functional' | 'narrative' | 'cinematic';
  reducedMotion: 'remove' | 'instant' | 'static-alternative';
}

// src/lib/capabilities.ts
export interface Capabilities {
  reducedMotion: boolean;           // OS OR toggle
  motionSource: 'system' | 'user';
  saveData: boolean; webgl2: boolean; pointerFine: boolean;
  deviceMemoryGb: number | null; tier: 'mobile' | 'tablet' | 'desktop' | 'wide';
  canInspect3D: boolean;            // webgl2 && !saveData && (deviceMemory ?? 4) >= 4 && G3D_ENABLED
}

// interacciones
export type SceneEvent =
  | { type: 'chapter:enter'; id: ChapterId } | { type: 'chapter:leave'; id: ChapterId }
  | { type: 'media:error'; asset: AssetKey } | { type: 'hero:shader-timeout' } | { type: 'webgl:context-lost'; where: 'hero' | 'viewer' };
export type ConfiguratorAction =
  | { type: 'select-case'; caseId: CaseId } | { type: 'select-strap'; strapId: StrapId }
  | { type: 'select-view'; view: ViewId } | { type: 'reset' } | { type: 'hydrate-from-url'; params: URLSearchParams };
export type MediaState = 'idle' | 'loading' | 'ready' | 'playing' | 'paused' | 'ended' | 'error';
```

## 5. Sistema de escenas y motion

### 5.1 Responsabilidad de cada motor (regla dura: un nodo, un motor)
| Motor | Controla | Nunca controla |
|---|---|---|
| CSS | hover/focus/estados de controles, transiciones de color, el loop del indicador de carga | nada que esté en una timeline GSAP |
| GSAP + ScrollTrigger | entradas de titulares, pins, scrubs, iris, barridos, etiquetas, DrawSVG | estilos de estados de controles |
| WebGL2 propio | píxeles del canvas del hero; recibe uniforms desde GSAP (`gsap.to(uniforms, …)`) | DOM |
| Canvas 2D | píxeles del despiece; recibe progreso desde ScrollTrigger | DOM |
| React | estructura, estado del configurador, montaje/desmontaje | propiedades animadas por GSAP (no se pasan `style` animados por props) |
| R3F (lazy) | su canvas; su propio loop `frameloop="demand"` | nada fuera del diálogo |

### 5.2 Hook estándar `useScene`
```ts
useScene(ref, (ctx: { mm: gsap.MatchMedia; reduced: boolean; tier: Tier }) => {
  // construir timelines dentro de mm.add(conditions, …) ; devolver cleanup opcional
}, { dependencies: [reducedMotion] });
```
- Implementado sobre `useGSAP({ scope: ref, dependencies, revertOnUpdate: true })` + `gsap.matchMedia()` con condiciones `{ desktop: '(min-width: 1024px)', mobile: '(max-width: 1023px)', reduce: '(prefers-reduced-motion: reduce)' }` **más** el toggle del usuario (cuando `reducedMotion` cambia, `revertOnUpdate` revierte y reconstruye).
- Cada escena crea **como máximo un** ScrollTrigger con `pin`. Sin pins anidados. `pinSpacing: true`, `anticipatePin: 1`, `invalidateOnRefresh: true`, `refreshPriority` del registro de capítulos.
- `ScrollTrigger.config({ ignoreMobileResize: true })`; alturas con `svh`.
- Refresh centralizado en `ExperienceProvider`: tras `document.fonts.ready`, tras `loadedmetadata` de cada video montado, tras `decode()` de la secuencia, y en resize con debounce 200 ms (ScrollTrigger ya escucha resize; sólo se agrega el refresh por fuentes/medios).
- Cleanup verificable: test que monta/desmonta la página y comprueba `ScrollTrigger.getAll().length === 0`.

### 5.3 Timeline maestra (orden de capítulos y transiciones)
```mermaid
sequenceDiagram
  participant U as Usuario
  participant H as Hero (load)
  participant I as Iris (pin 120vh)
  participant HT as Heart (pin 180vh)
  participant C as Craft (pin 4×70vh)
  participant P as Precision (pin 260vh)
  participant CF as Configurator (libre)
  participant F as Finale (pin 100vh)
  U->>H: carga → poster silueta (LCP)
  H->>H: texturas listas → ignición 2,4 s (skip disponible)
  U->>I: scroll → iris abre sobre zafiro (scrub)
  I->>HT: macro a sangre → play clip una vez → 3 estaciones
  HT->>C: línea meridiana horizontal → láminas por barrido
  C->>P: marco → grafito → despiece scrub + etiquetas DrawSVG → C01
  P->>CF: overline + fondo obsidiana → configurador
  CF->>F: scroll → clip reverso → línea → wordmark → CTA
```

### 5.4 Pausa, reanudación y trabajo en reposo
- Videos: `IntersectionObserver` (threshold 0,25) → `pause()` al salir; no se reanudan solos (el usuario decide con el botón) salvo la primera reproducción.
- Shader del hero: render sólo durante la ignición y mientras el puntero se mueve (detenido tras 500 ms sin movimiento); al salir del capítulo 1 → RAF detenido; al pasar el capítulo 2 → texturas liberadas (`deleteTexture`) y `WEBGL_lose_context` invocado; al volver → reconstrucción desde poster (sin ignición repetida).
- Canvas del despiece: dibuja sólo en `onUpdate` del ScrollTrigger.
- `document.visibilitychange` → pausar todo.
- Ningún `requestAnimationFrame` vivo con la página quieta (verificado con un contador en dev + test E2E que mide `performance` long tasks y RAF callbacks en 3 s de reposo).

### 5.5 Reduced motion
`Capabilities.reducedMotion` (OS **o** toggle) activa la rama `reduce` de cada `mm.add`: sin pins, sin scrubs, sin SplitText, sin shader, videos sin autoplay, stepper para el despiece, crossfade instantáneo en el configurador. El contenido (texto, imágenes, controles) es idéntico.

## 6. Shader de ignición (spec para F2-01)

- Canvas absoluto sobre el `<picture>` del poster, mismo `object-fit/position` (la proyección se calcula en el vertex shader con `uImageAspect`, `uViewportAspect`, `uFocal`).
- Texturas: `uDark` = `hero/origin-silhouette.webp` (1440×810), `uLit` = `hero/origin-desktop.webp` (1920×1080), `uDepth` = `textures/origin-desktop-depth.png`, `uMask` = `textures/origin-desktop-mask.png`. Todas 16:9 (VERIFIED): se muestrean con la misma UV.
- Normal aproximada: `n = normalize(vec3((d(x-1)-d(x+1))*k, (d(y-1)-d(y+1))*k, 1))` con muestreo a 2 texels y `k` uniforme (inicial 6.0).
- Franja: `center = mix(-0.25, 1.25, uSweep) + uPointer.x*0.06`; `band = exp(-pow((uv.x + (1.0-depth)*0.08 - center)/uWidth, 2.0))` con `uWidth = 0.12`; dirección de luz que rota de −78° a −47° con `uSweep` (coherente con SHOT_LIST O02).
- Color: `base = mix(dark, lit, clamp(max(uReveal, band*mask*0.9), 0, 1))`; `spec = pow(max(dot(n, H), 0), 32) * band * mask * 0.22` en blanco cálido `vec3(1.0, 0.96, 0.9)`; fuera de la máscara sólo `mix(dark, lit, uReveal)` (evita costura). Gamma: texturas sRGB → trabajar en lineal y convertir al final.
- DPR del canvas `min(devicePixelRatio, 1.75)`; `preserveDrawingBuffer: false`; `antialias: false`.
- Context lost: `preventDefault`, ocultar canvas (poster visible), intentar restaurar una vez.
- Timeout de texturas 1,2 s → no hay ignición por shader; poster iluminado.
- **Gate G-HERO** (F2-01): capturas t=0 / 0,6 / 1,1 / 1,7 / 2,4 s en 1440×900 DPR1 y DPR2; criterios en ACCEPTANCE_CRITERIA §4.2. NO-GO ⇒ hero desktop usa `video/origin.mp4` (ya producido) y el shader se retira.

## 7. Configurador (implementación)

```mermaid
stateDiagram-v2
  [*] --> Hydrating: mount
  Hydrating --> Ready: parse URL (inválidos→default)
  Ready --> Pending: select-case / select-strap / select-view
  Pending --> Ready: imagen decodificada → swap + replaceState + anuncio
  Pending --> Error: fallo de carga
  Error --> Pending: Retry
  Error --> Ready: 2º fallo → revertir selección + mensaje
  Ready --> Ready: reset / copy link
```
- Reducer puro (`configurator.reducer.ts`) + efecto de carga (`new Image(); img.src; await img.decode()`), con cancelación por `AbortController` lógico (se ignora la respuesta si cambió la selección).
- Controles: `<fieldset>` + `<legend>` + `<input type="radio">` nativos estilizados (flechas nativas), swatch + nombre siempre visibles. Vista: dos radios "Front / Back".
- Imagen: `<img>` con `width=900 height=1080` (sin CLS), `alt` = "CHRONOS ÉON 01, {case label} case with {strap label} strap, {view} view". Precarga: combinación inicial + su vista alternativa (manifiesto), y al hover/focus de una opción, la imagen de esa opción (`fetchpriority="low"`).
- URL: `history.replaceState` (no ensucia el historial); `#make-time-yours` se preserva.
- Región viva `aria-live="polite"` para "Showing champagne case, umber strap, back view", "Link copied", "Configuration reset".
- Visor 3D (si G-3D=GO): `next/dynamic(() => import('@/viewer3d/Viewer3D'), { ssr: false })` dentro de `<dialog>`; `Canvas frameloop="demand" dpr={[1, 1.75]}`; `useGLTF('/assets/chronos/product/eon-01.glb')`; `Environment files="/assets/chronos/textures/studio-light.hdr"`; `OrbitControls enablePan={false} minDistance maxDistance` acotados; botones ⟲ ⟳ + − y teclas ←/→/+/−; variantes aplicadas leyendo `gltf.parser.json.meshes[*].primitives[*].extensions.KHR_materials_variants.mappings` (three no las aplica automáticamente); `dispose` de geometrías/materiales al cerrar; `webglcontextlost` → mensaje.

## 8. Integración de assets y estrategia de carga

- `scripts/gen-asset-manifest.mjs` corre en `predev`/`prebuild`: lee el manifiesto de Codex, genera tipos y un mapa `AssetKey → Asset`, y **falla el build** si una clave usada en `content/*.ts` no existe (validación también como test unitario).
- Prioridades de red:
  1. HTML + CSS + fuentes display (preload sólo Instrument Serif Regular woff2, latin).
  2. Poster LCP: desktop `hero/origin-desktop.webp` (84 KB, iluminado; también es la textura `uLit`); mobile `mobile/origin-portrait.webp` con `srcset` 540w/900w. `fetchpriority="high"`, sin lazy. Con la clase `js-motion` (script inline en `<head>`, hash en CSP) se superpone `hero/origin-silhouette.webp` (28 KB, también `fetchpriority="high"`) antes de la primera pintura. Sin JS o con reduced motion se ve el poster iluminado.
  3. Texturas restantes del shader (depth 95 KB, mask 19 KB) tras `load` del poster, sólo desktop + WebGL2 + motion completo.
  4. Al entrar el capítulo N, precarga de los medios de N+1 (`preload="metadata"` para videos; posters con `loading="lazy"` y `decoding="async"`).
  5. Frames del despiece al entrar el capítulo 3.
  6. GLB/HDR sólo al abrir el visor.
- Videos: `<video muted playsInline preload="none" poster=…>` con `<source type="video/webm">` y `<source type="video/mp4">`; mobile usa `media` + selección por JS del clip vertical (origin/final). Sin `loop`.
- `saveData` o `effectiveType` 2g/3g: no autoplay, sin texturas del shader, posters compactos.

## 9. Presupuestos de rendimiento (objetivos; mediciones = NOT_RUN hasta FASE 7)

| Métrica | Objetivo | Instrumento | Si excede |
|---|---|---|---|
| JS inicial (first load, gz) | ≤ 170 KB | `scripts/check-budgets.mjs` sobre `out/` | Diferir GSAP plugins no usados en el hero (`DrawSVG` dinámico); revisar imports |
| CSS (gz) | ≤ 25 KB | idem | Purga de tokens no usados |
| Transferencia above-the-fold (mobile) | ≤ 350 KB | Playwright + `PerformanceResourceTiming` | Posters compactos, fuente única precargada |
| Transferencia total tras recorrido completo desktop (sin 3D) | ≤ 9 MB | idem | Una sola codificación por clip (`canPlayType`), no precargar N+2 |
| Visor 3D (chunk + GLB + HDR) | ≤ 6,2 MB, sólo bajo demanda | idem | Pedido CX-07 (compresión Meshopt) |
| LCP | ≤ 2,5 s (mobile, CPU 4× + red Slow 4G simulada) | Playwright CDP + `PerformanceObserver` | Ver prioridades §8 |
| CLS | ≤ 0,05 | `PerformanceObserver` `layout-shift` | Dimensiones explícitas, `size-adjust` de fuentes |
| INP | ≤ 200 ms (interacciones del configurador y skip intro) | Event Timing API en E2E | Mover trabajo a `requestIdleCallback`, evitar decode síncrono |
| FPS en escenas pinneadas | ≥ 55 fps p50, sin frames > 50 ms en 1440 desktop | CDP `Tracing`/`requestAnimationFrame` sampler en E2E | Reducir `clip-path` a `transform`, DPR canvas |
| Memoria GPU hero | ≤ 40 MB texturas | cálculo (4 × w×h×4) | Bajar `uDark` a 1440 (ya lo es) |
| Trabajo en reposo | 0 RAF callbacks/s tras 3 s quieto | contador E2E | Revisar loops |

## 10. Seguridad y privacidad
- Superficie: sitio estático sin entradas de usuario persistidas en servidor. Entradas del cliente: query string del configurador (validada contra listas cerradas; nunca se inyecta en HTML) y `localStorage` (`chronos:motion` ∈ {full, reduced}; valor inválido se ignora).
- Sin `dangerouslySetInnerHTML` salvo el SVG C01 leído en build desde un archivo propio; se valida en build que no contiene `<script>`, `on*=`, `href="javascript:` ni `<foreignObject>` (test).
- Headers recomendados para el host (F9, sin desplegar): `Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-…' (generados); style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self'; connect-src 'self'; font-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()`. `style-src 'unsafe-inline'` es necesario por estilos inline que escribe GSAP (riesgo bajo, sin datos de usuario).
- Dependencias: lockfile versionado, `npm audit --omit=dev` en F7, revisión de scripts `postinstall` (skill `supply-chain-risk-auditor` disponible); GSAP bajo licencia estándar sin cargo (VERIFIED `npm view gsap license`: "Standard 'no charge' license").
- Enlaces externos `rel="noopener noreferrer"`.

## 11. Gestión de errores
| Fallo | Detección | Respuesta visible | Registro |
|---|---|---|---|
| Video no carga / no reproduce | `error`, `play()` rechazada | Poster + botón deshabilitado "Video unavailable" | `media:error` |
| Autoplay bloqueado | `play()` rechazada con `NotAllowedError` | Poster + botón Play | — |
| Frame de secuencia falla | `decode()` rechazada | Fallback `layers.webp` + stepper estático | `media:error` |
| WebGL2 ausente | `getContext('webgl2')` null | Rama sin shader | — |
| Contexto perdido | `webglcontextlost` | Poster/imagen | `webgl:context-lost` |
| Texturas lentas | timeout 1,2 s | Poster iluminado | `hero:shader-timeout` |
| GLB falla | error de loader | Mensaje + imagen de la combinación | `media:error` |
| Clipboard falla | promesa rechazada | Campo con URL seleccionada | — |
| Error de render React | Error boundary por escena | La escena muestra su versión reduced-motion | `console.error` en dev |

## 12. Testing (infraestructura)
- `npm run typecheck` · `npm run lint` · `npm run test` (Vitest) · `npm run build` (export) · `npm run e2e` (Playwright sobre `out/`, servido por `webServer: node scripts/serve-out.mjs`, un servidor estático mínimo con `node:http` que sirve `out/` con tipos MIME correctos y soporte de `Range` para video; no se agrega `serve` ni otra dependencia).
- Proyectos Playwright: `mobile-375`, `mobile-390`, `tablet-768`, `laptop-1024`, `desktop-1440`, `wide-1920` (Chromium); `webkit-390` y `firefox-1440` sólo si los navegadores están instalados (si no: NOT_RUN, pedir permiso para instalar).
- Detalle de casos en ACCEPTANCE_CRITERIA.
