# Informe técnico — CHRONOS ÉON 01 (implementación)

> Autor: Claude Sonnet 5.5 · 2026-12-01/02 · Sigue el plan de Opus (`docs/planning/`). Estados: PASS / FAIL / BLOCKED / NOT_RUN. Todo lo marcado PASS se ejecutó en este entorno (ver comandos); lo demás se declara.

## 1. Producto y funcionalidades (RF)

| RF | Estado | Evidencia |
|---|---|---|
| RF-01 Ignición del hero | PASS | Shader WebGL2 en desktop (gate G-HERO = GO, ADR-20); clip de Codex en mobile / sin WebGL2; poster iluminado en reduced/saveData; skip intro por teclado. `tests/e2e/hero.spec.ts` (fallos de textura, timeout, sin WebGL2). |
| RF-02 Navegación por capítulos | PASS | Índice por teclado, `aria-current`, `<dialog>` mobile, hash al cargar y back/forward. `navigation.spec.ts`. |
| RF-03 Heart | PASS | Clip una vez, pausa fuera de viewport, estaciones por botones sincronizadas con el scroll, error de video → poster + control deshabilitado. `scenes.spec.ts`. |
| RF-04 Craft | PASS | 4 láminas reveladas por barrido con línea meridiana; índice de 4 saltos; texto legible por lámina. |
| RF-05 Despiece | PASS | Canvas 2D de 20 frames con interpolación, 6 etapas con guías DrawSVG que siguen la pieza, stepper + teclado sincronizados, fallback `layers.webp` + lista. Diagrama C01 inline con DrawSVG. |
| RF-06 Configurador | PASS | 12 combinaciones, URL compartible, valores inválidos → default, reset, copiar enlace (con y sin permiso), fallo de imagen con reintento y reversión, touch. `configurator.spec.ts` + reducer/URL unit. |
| RF-07 Visor 3D | **BLOCKED** | Gate G-3D NO-GO (ADR-21). Pendiente de CX-07. |
| RF-08 Control de movimiento | PASS | Toggle Full/Reduced persistido, reconstrucción sin recargar, OS reduced bloquea el toggle, localStorage inválido ignorado. |
| RF-09 Cierre y contacto | PASS con reserva | Secuencia línea → wordmark (DrawSVG) → CTA. El CTA está **deshabilitado y etiquetado** hasta recibir datos del autor (A-02). |
| RF-10 Resiliencia de medios | PASS | Videos, frames, texturas e imágenes abortados: nunca áreas vacías ni errores no manejados. |
| RF-11 Sin JS | PASS | 1 h1 + 5 h2, imagen por capítulo, configurador por defecto, aviso de JS requerido. |

## 2. Stack y justificación
Next 16.4.6 (export estático) · React 19.3.1 · TypeScript 6.0.3 · Tailwind 4.3.5 (reset + tokens; CSS propio) · GSAP 3.15.1 (ScrollTrigger, SplitText, DrawSVG; cargado en diferido) · fuentes Fontsource autoalojadas (`next/font/local`) · Vitest 5.1.2 · Playwright 1.65.2 + axe-core. Sin `@gsap/react`, `clsx`, three/R3F/drei (ADR-19/21).

## 3. Arquitectura
Server Component para la página y el SVG inline (validado en build); cada capítulo es un Client Component con `useScene` (GSAP lazy + `gsap.context` + `matchMedia` + cleanup). **Escenas con `position: sticky`**: la sección es alta (CSS), el escenario queda fijo y ScrollTrigger sólo lee el progreso (`end: 'bottom bottom'`); eliminó el CLS de 7,9 que producían los pins de GSAP. Un solo contexto WebGL (hero), liberado al pasar el capítulo 2 y reconstruido al volver. Estado del configurador en la URL; reducer puro. Manifiesto de assets generado y tipado; los 138 archivos de Codex no se tocan (sha256 verificado).

## 4. UX/UI, motion y recursos
Concepto MERIDIAN; paleta cerrada con contraste verificado por test; Instrument Serif + Inter. Cinco firmas: ignición por luz, iris de zafiro (proyección `object-fit` medida, test en 7 viewports), barrido de láminas, despiece por scroll con guías, cierre de la línea sobre el wordmark; línea meridiana entre capítulos. Cada escena tiene edición reduced/estática equivalente. Recursos: sólo los de Codex (ADR-15).

## 5. Seguridad
Sitio estático, sin cuentas ni datos. CSP por hashes (`npm run csp`: 0 violaciones con shader activo); `Referrer-Policy`, `nosniff`, `Permissions-Policy`; sin terceros en runtime (test); query y `localStorage` con listas cerradas (unit + E2E con `<img onerror>`); SVG inline validado; `npm audit --omit=dev` sin vulnerabilidades; sin scripts de instalación. Antiabuso de API: fuera de alcance (no hay API).

## 6. Testing — comandos y resultados
| Comando | Resultado |
|---|---|
| `npm run typecheck` | PASS |
| `npm run lint` | PASS (0 errores, 0 advertencias) |
| `npm test` | PASS — 73 tests |
| `npm run build` | PASS |
| `npm run budgets` | PASS — JS 160,7 KB gz (≤170), CSS 8,2, HTML 10,6 |
| `npm run csp` | PASS — 0 violaciones |
| `npm run e2e` | PASS — 51 passed / 21 skipped (tests exclusivos de un proyecto); incluye 1 fallo esperado documentado |
| axe (wcag2a/aa/21aa/22aa) | PASS — 0 serious/critical (estática desktop+mobile, cada capítulo con movimiento) |
| Sanidad de los tests | Se rompió a propósito el `alt` del visor y el test crítico falló; se revirtió. |

## 7. Performance (medido, 3 corridas, mediana; Chromium headless, SwiftShader)
| Métrica | Objetivo | Medido |
|---|---|---|
| JS inicial (gz) | ≤ 170 KB | 160,7 KB |
| CSS (gz) | ≤ 25 KB | 8,2 KB |
| Transferencia al cargar, mobile | ≤ 350 KB | 301 KB (desktop 316 KB) |
| Transferencia tras recorrido completo | ≤ 9 MB | 5,9 MB mobile / 5,6 MB desktop |
| CLS (carga + recorrido) | ≤ 0,05 | 0,002 desktop / 0,015 mobile |
| Cuadros en recorrido | sin cuadros > 50 ms | p95 16,8 ms; 0–2 cuadros > 50 ms (software GL, no representativo) |
| LCP, INP, FPS en GPU real | — | **NOT_RUN** (el LCP de Chromium headless no registra el poster; sin GPU) |
| rAF en reposo | 0 | **FAIL conocido**: ~115/s por el keep-alive interno de GSAP ScrollTrigger; sin bucles propios |

## 8. Costos
0 en desarrollo y hosting estático gratuito posible. GSAP con licencia estándar sin cargo (VERIFIED en el plan). Sin servicios pagos.

## 9. Desviaciones del plan (todas en DECISION_LOG)
ADR-19 GSAP lazy sin `@gsap/react` · ADR-20 shader afinado (rango/ancho/rastro) y hook `?lab=1` · ADR-21 G-3D NO-GO · ADR-22 marco del heart a 66vw · ADR-23 anclas con deriva · pins → `sticky` (CLS) · `.overline` → `.eyebrow` · CTA deshabilitado por falta de datos.

## 10. Limitaciones y pendientes
1. RF-07 visor 3D: BLOCKED (CX-07 o GPU real para medir FPS).
2. Datos del autor (nombre y URL) para activar el CTA (A-02).
3. Calidad visual abierta: S7 (origen de los recursos), S11 (rótulos de 11–13 px), D1 (craft→precision).
4. NOT_RUN: lector de pantalla, Safari/Firefox, dispositivos físicos, métricas en GPU real, contraste numérico sobre fotogramas.
5. Idle rAF por GSAP (ver §7).
6. Despliegue no realizado (sin autorización); `out/_headers` listo tras `npm run csp`.
7. Git inicializado (autorizado) sin commits; no se hizo push.

## 11. Instrucciones de ejecución
Ver `README.md`.
