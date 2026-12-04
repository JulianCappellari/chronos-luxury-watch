# CHRONOS ÉON 01 — Time Redefined

Experiencia web cinematográfica de una página para **CHRONOS ÉON 01**, un reloj mecánico ficticio. Los recursos son CGI original (172 archivos en `public/assets/chronos/`, incluidos los nuevos renders del Director’s Cut). El calibre C01 es **conceptual**: nada de esta web afirma precisión, reserva de marcha ni funcionamiento real.

Concepto «MERIDIAN»: una franja de luz recorre la película; donde toca, el tiempo se vuelve visible.

## Ejecutar

Requisitos: Node 24 y npm 11 (verificados). Chromium de Playwright en caché para las pruebas E2E.

```powershell
npm install
npm run dev          # desarrollo en http://localhost:3000
npm run build        # export estático en out/
node scripts/serve-out.mjs   # sirve out/ con Range y gzip en http://localhost:4317
```

## Verificación

```powershell
npm run typecheck
npm run lint
npm test             # unitarios (Vitest)
npm run build
npm run budgets      # presupuestos de JS/CSS/HTML gz (falla si se exceden)
npm run csp          # genera out/_headers (CSP por hashes) y verifica 0 violaciones con el shader activo
npm run e2e          # Playwright: desktop 1440 y mobile 390 (construye y sirve out/ en el puerto 4321)
npm run capture      # fotogramas de las escenas sticky -> docs/visual-review/motion
node scripts/matrix.mjs            # matriz de 7 viewports -> docs/visual-review/f6-01
node scripts/measure-perf.mjs      # CLS y cadencia de cuadros (software GL)
node scripts/measure-transfer.mjs  # transferencia real (http://localhost:4319 con gzip)
```

## Estructura

- `src/content/` copy (todo el texto), capítulos, variantes, geometría medida, etapas del despiece.
- `src/lib/assets/` manifiesto tipado generado desde `docs/production/ASSET_MANIFEST.json` (`npm run gen:assets`, corre en `predev`/`prebuild`).
- `src/motion/` GSAP cargado en diferido (`runtime.ts`), `useScene` (contexto + matchMedia + cleanup), tokens.
- `src/scenes/` una carpeta por capítulo: `origin` (hero + iris), `heart`, `craft`, `precision`, `configurator`, `finale`.
- `src/webgl/meridian/` shader WebGL2 propio de la ignición (sin librería).
- `docs/planning/` plan de Opus (arquitectura, dirección creativa, backlog, ADRs); `docs/REPORT.md` informe técnico; `docs/visual-review/RUBRIC.md` revisión visual.
- `.ai-memory/` memoria del proyecto para retomar en otra sesión.

## Decisiones clave

Next.js `output: 'export'` · Tailwind 4 con CSS propio · GSAP único motor DOM (lazy) · escenas con `position: sticky` (sin pins JS) · shader propio sólo en el hero · configurador con estado en la URL · sin backend, cookies ni terceros. Ver `docs/planning/DECISION_LOG.md` (ADR-01…ADR-23).

## Límites

- **Visor 3D (RF-07): bloqueado** por el gate G-3D (ADR-21). three/R3F/drei no están instalados.
- Fidelidad limitada por los recursos de Codex (videos 1152×648, secuencias 960×540, macros con aproximaciones del renderer).
- Pruebas con Chromium y GPU por software: no hay medición en GPU real, Safari/Firefox ni dispositivos físicos.
- El CTA del autor está deshabilitado hasta definir `SITE.authorName` y `SITE.contactUrl` en `src/content/site.ts`.
- Despliegue no realizado. Para publicar: servir `out/` con las cabeceras de `out/_headers` (tras `npm run csp`).

## Director’s Cut

[Dirección creativa y criterios](docs/planning/DIRECTORS_CUT.md) · [Revisión, comparativas y vídeo](docs/visual-review/directors-cut/REVIEW.md). Las tomas nuevas se pueden regenerar con `python production/chronos/directors_cut.py` y `python production/chronos/verify.py`. La inspección conserva las vistas del catálogo y añade tomas de detalle bajo demanda.

## Créditos

Original CGI y calibre conceptual. CHRONOS es una marca ficticia; pieza de concepto, no un producto real.
