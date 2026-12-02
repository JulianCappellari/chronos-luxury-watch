# SONNET HANDOFF — CHRONOS ÉON 01

> De: Claude Opus 5.5 (planificación) · Para: Claude Sonnet (implementación) · 2026-12-01 America/Argentina/Buenos_Aires

## 1. Resumen del proyecto
Experiencia web cinematográfica para CHRONOS ÉON 01, reloj mecánico ficticio original producido por Codex como CGI (138 archivos en `public/assets/chronos/`). Es la pieza principal del portfolio del autor: debe demostrar dirección artística, motion, WebGL, accesibilidad y rendimiento reales.

## 2. Objetivo exacto
Implementar RF-01..RF-11 de [PRODUCT_SPEC](PRODUCT_SPEC.md) siguiendo el [backlog](IMPLEMENTATION_BACKLOG.md) hasta cumplir la Definición de terminado de [ACCEPTANCE_CRITERIA §7](ACCEPTANCE_CRITERIA.md). Sitio estático de una página, sin backend.

## 3. Estado actual (VERIFIED 2026-12-01)
- No existe código de aplicación ni `package.json`. El directorio **no es un repositorio Git**.
- Existen: `public/assets/chronos/` (Codex), `production/chronos/` (fuentes de render de Codex), `docs/production/` (biblia, dirección, storyboard, manifiesto, QA de Codex), `docs/planning/` (este plan), `.ai-memory/`.
- Entorno: Node 24.21.0, npm 11.16.0, FFmpeg 9.0.2, Chromium de Playwright en caché (builds 1248 y 1255). Sin pnpm.

## 4. Skills a utilizar
- Al inicio de cada sesión: `project-memory-bridge` (leer `.ai-memory/PROJECT_CONTEXT.md`, `ACTIVE_TASK.md`, `handoffs/LATEST_HANDOFF.md`), `smart-context-efficiency`.
- Coordinación: `project-architect` (ya aplicado en planificación; usar `routing.md` y `workflow-and-gates.md` como referencia de gates).
- Por fase: F0–F1 `vercel-react-best-practices`; F2–F4 `creative-motion` (+ `gsap-advanced.md`, `webgl-3d.md`); F5–F6 `premium-ux-ui`, `accessibility`, `web-design-guidelines`; F8 `playwright-best-practices`, `quality-security` (rúbrica); F7 `supply-chain-risk-auditor` para dependencias.
- **Leé el SKILL.md real antes de afirmar que usaste una skill.**

## 5. Archivos prioritarios (en este orden)
1. Este archivo.
2. [IMPLEMENTATION_BACKLOG.md](IMPLEMENTATION_BACKLOG.md) (tarea actual).
3. [TECH_ARCHITECTURE.md](TECH_ARCHITECTURE.md) §2.3 (dependencias exactas), §3 (directorios), §4 (tipos), §5 (motion).
4. [CREATIVE_DIRECTION.md](CREATIVE_DIRECTION.md) §4 del capítulo que estés implementando y §1 (calidad real de cada asset).
5. [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md) fila del RF correspondiente.
6. [DECISION_LOG.md](DECISION_LOG.md) cuando una decisión parezca discutible.
7. Codex: [WATCH_BIBLE](../production/WATCH_BIBLE.md), [ASSET_MANIFEST.json](../production/ASSET_MANIFEST.json).

## 6. Arquitectura acordada (resumen)
- Next.js App Router, `output: 'export'`, una ruta. Server Components para estructura; escenas interactivas como Client Components.
- Contenido en `src/content/*` (copy, producto, variantes, capítulos, geometría medida). Assets sólo vía `src/lib/assets` generado desde el manifiesto de Codex.
- `ExperienceProvider` = capacidades + preferencia de movimiento + refresh centralizado de ScrollTrigger.
- Cada escena usa `useScene` (useGSAP + matchMedia), crea ≤ 1 pin y limpia todo al desmontar.
- Un nodo, un motor (TECH_ARCHITECTURE §5.1).
- WebGL2 propio para el hero; R3F sólo en un chunk lazy del visor 3D si G-3D = GO.

## 7. Stack definitivo (versiones exactas)
`next@16.4.6 react@19.3.1 react-dom@19.3.1 typescript@6.0.3 tailwindcss@4.3.5 @tailwindcss/postcss@4.3.5 gsap@3.15.1 @gsap/react@2.1.2 clsx@2.1.1 @fontsource/instrument-serif@5.3.0 @fontsource-variable/inter@5.3.0 eslint@10.16.0 eslint-config-next@16.4.6 vitest@5.1.2 @vitejs/plugin-react@6.3.0 @testing-library/react@16.3.3 @playwright/test@1.65.2 @axe-core/playwright@4.14.1`; condicional (F2-05): `three@0.187.0 @react-three/fiber@9.8.2 @react-three/drei@10.7.9`. Publicadas en npm (VERIFIED); compatibilidad entre ellas a verificar en F0-02/F0-05.

## 8. Decisiones cerradas (no reabrir sin condición de revisión)
ADR-01 Showcase pipeline A · ADR-02 Next export · ADR-04 Tailwind sin librería de componentes · ADR-05 GSAP único motor DOM (no Motion) · ADR-09 despiece en canvas · ADR-10 videos disparados, no scrub · ADR-12 configurador en URL · ADR-14 CSP por hashes · ADR-15 no tocar assets de Codex · ADR-16 regla de ampliación.
Reversibles con condición: ADR-03 TS, ADR-06 Lenis, ADR-11/13 copy y CTA, ADR-17 iris circular. Con gate: ADR-07 (3D), ADR-08 (shader).

## 9. Storyboard (resumen; detalle en CREATIVE_DIRECTION §4)
1. **Origin:** la luz meridiana revela el reloj sobre el poster usando su profundidad (desktop) / clip vertical (mobile). Skip intro.
2. **Iris (1→2):** el zafiro se vuelve portal; la cámara entra al mecanismo (pin + scrub).
3. **Heart:** clip del calibre una vez + 3 estaciones (balance, tren, reverso). Calibre conceptual declarado.
4. **Craft:** 4 láminas de material reveladas por el barrido de la línea meridiana.
5. **Precision:** despiece de 20 frames controlado por scroll con 6 etiquetas dibujadas + diagrama C01.
6. **Make Time Yours:** configurador 3×2×2 con URL compartible; 3D opcional.
7. **Final Moment:** reverso, la línea vuelve y subraya el wordmark; CTA del autor.

## 10. Dependencias entre fases
F0 → F1-01..04 → (F2-01 y F2-05 gates) → F1-05..07 → F2-02..06 → F3 → F4; F5 depende de F1-07 (y F5-03 de G-3D); F6 → F7 → F8 → F9. Grafo en el backlog.

## 11. Primera tarea concreta
**F0-00** (pedir autorización de `git init` al usuario, sin bloquear) y en paralelo **F0-01**: crear manualmente `package.json` con las versiones exactas de §7 (sin three/R3F/drei), `next.config.ts` con `output: 'export'` e `images.unoptimized`, `tsconfig.json` estricto con alias `@/*` → `src/*`, `postcss.config.mjs` con `@tailwindcss/postcss`, `src/app/{layout,page}.tsx` mínimos y `globals.css` con `@import "tailwindcss";`. Ejecutar `npm install`, `npm run build`. **Verificar que `public/assets/chronos/` sigue con 138 archivos** y registrar versiones resueltas en `.ai-memory/PROJECT_CONTEXT.md`.

## 12. Criterios de aceptación
Ver [ACCEPTANCE_CRITERIA](ACCEPTANCE_CRITERIA.md). Estados sólo PASS / FAIL / BLOCKED / NOT_RUN. Un PASS visual exige capturas **abiertas y revisadas**. Regla anti-tests vacíos (§0).

## 13. Limitaciones conocidas
- Assets CGI estilizados con aproximaciones visibles al ampliar (CREATIVE_DIRECTION §1.2). Videos 1152×648, secuencias 960×540, GLB sin texturas, HDR 512×256, `heart-macro-mask.png` blanca, `assembly-plate` con texto rasterizado.
- El calibre C01 es conceptual: nunca afirmar precisión, reserva, frecuencia ni funcionamiento real.
- No hay datos de contacto del autor (A-02).
- No hay Git (ADR-18).

## 14. Riesgos principales
R-01 fidelidad de assets · R-02 shader · R-03 3D · R-06 pins/anclas · R-14 contraste sobre imagen · R-17 sin Git. Registro completo en [RISK_REGISTER](RISK_REGISTER.md).

## 15. Comandos de verificación (a crear en F0; nombres fijos)
```powershell
npm run typecheck
```
```powershell
npm run lint
```
```powershell
npm run test
```
```powershell
npm run build
```
```powershell
npm run budgets
```
```powershell
npm run e2e
```
```powershell
node scripts/capture-motion.mjs
```
```powershell
python "$env:USERPROFILE\.claude\skills\project-architect\scripts\validate-project.py" --project .
```
```powershell
python "$env:USERPROFILE\.claude\skills\project-memory-bridge\scripts\bridge.py" check --repo .
```

## 16. Reglas para actualizar el progreso
1. Al empezar una tarea: `ACTIVE_TASK.md` (ID de tarea del backlog, estado IN_PROGRESS, archivos, próxima acción).
2. Cada prompt del usuario con trabajo: nueva fila en `history/PROMPT_LOG.md` (`P-YYYYMMDD-NNN`, resumen sanitizado).
3. Al terminar: fila en `history/TASK_LOG.md` con PASS/FAIL/BLOCKED/NOT_RUN por verificación y la columna Estado del tablero del backlog.
4. Gates (G-HERO, G-3D): resultado + capturas en DECISION_LOG (ADR-08/07).
5. Nueva decisión arquitectónica → nuevo ADR (no editar ADRs cerrados; agregar "Superseded by").
6. Antes de terminar cada sesión: `handoffs/LATEST_HANDOFF.md` con lo hecho, lo verificado, lo pendiente y la próxima acción exacta.
7. Nunca guardar secretos ni datos personales en memoria o docs.

## 17. Condiciones que justifican volver a Opus
- Cualquier gate da NO-GO y la alternativa prevista no alcanza la rúbrica (el capítulo pierde su momento extraordinario).
- Llegan recursos de Codex que cambian la técnica de una escena (p. ej., CX-07 aprobado para 3D protagonista, CX-04 60 frames con cambio de duración de pin).
- Tras 3 rondas de corrección queda un bloqueante visual en S1, S7, S9, S10 o D1.
- Incompatibilidad de versiones que obligue a cambiar framework o motor de animación (no un patch menor).
- El usuario cambia alcance: backend, e-commerce, precios, i18n, nuevas variantes o nuevos capítulos.
- Conflicto entre accesibilidad y una escena que no se resuelva con la versión reduced prevista.
