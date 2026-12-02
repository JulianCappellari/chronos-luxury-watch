# CHRONOS — Time Redefined · Master plan

> Planificación Opus 5.5 · 2026-12-01 · Estado del proyecto: **sin código de aplicación**; biblioteca de medios de Codex completa (138 archivos, VERIFIED). Esta fase no instaló dependencias, no creó componentes ni modificó recursos de Codex.

## 1. Qué es
Una película de producto interactiva para **CHRONOS ÉON 01**, reloj mecánico ficticio original, como pieza protagonista del portfolio del autor. Modo **Creative Showcase**, pipeline A (prerender-first) con dos intervenciones WebGL justificadas.

## 2. Mapa de documentos

| Documento | Responde a | Leer cuando |
|---|---|---|
| [SONNET_HANDOFF.md](SONNET_HANDOFF.md) | Punto de entrada para implementar | Siempre primero |
| [PRODUCT_SPEC.md](PRODUCT_SPEC.md) | Usuarios, RF/RNF, configurador, casos de uso, supuestos | Antes de cada RF |
| [CREATIVE_DIRECTION.md](CREATIVE_DIRECTION.md) | Auditoría de assets, benchmark, concepto MERIDIAN, storyboard por capítulo, responsive, pedido a Codex | Antes de cada escena |
| [TECH_ARCHITECTURE.md](TECH_ARCHITECTURE.md) | Stack con versiones, evaluación de la guía de 61 herramientas, directorios, tipos, motion system, shader, configurador, carga, presupuestos, seguridad | Antes de cada módulo |
| [IMPLEMENTATION_BACKLOG.md](IMPLEMENTATION_BACKLOG.md) | Tareas F0-00 … F9-03 con AC y DoD | Durante toda la implementación |
| [ACCEPTANCE_CRITERIA.md](ACCEPTANCE_CRITERIA.md) | Trazabilidad RF→prueba, a11y manual, QA visual, rúbrica, estados | Al cerrar cada tarea |
| [DECISION_LOG.md](DECISION_LOG.md) | ADR-01 … ADR-18 | Ante cualquier duda de "por qué" |
| [RISK_REGISTER.md](RISK_REGISTER.md) | R-01 … R-20 | Al empezar cada fase |
| Producción de Codex: [WATCH_BIBLE](../production/WATCH_BIBLE.md), [ART_DIRECTION](../production/ART_DIRECTION.md), [ASSET_MANIFEST.json](../production/ASSET_MANIFEST.json), [CLAUDE_HANDOFF](../production/CLAUDE_HANDOFF.md) | Fuente de verdad del objeto, paleta y archivos | Al tocar contenido o assets |

## 3. Resumen ejecutivo de decisiones
1. **Concepto MERIDIAN:** una franja de luz conecta los seis capítulos; donde toca, el tiempo se vuelve visible.
2. **Tres momentos extraordinarios con mecánicas distintas:** ignición por shader con profundidad real del render; iris de zafiro (la cámara entra por el cristal); despiece controlado por scroll con líneas que se dibujan.
3. **Stack:** Next.js 16.4.6 (export estático) · React 19.3.1 · TypeScript 6.0.3 · Tailwind 4.3.5 · GSAP 3.15.1 (ScrollTrigger, SplitText, DrawSVG) · WebGL2 propio · Three 0.187 + R3F 9.8.2 + Drei 10.7.9 **sólo si pasa el gate G-3D** · Vitest 5.1.2 · Playwright 1.65.2 · axe 4.14.1. Rechazados con motivo: Motion, Lenis (reversible), librerías de efectos (React Bits, Aceternity, Magic UI…), Spline, Rive, shaders de imagen.
4. **Honestidad de recursos:** los assets de Codex son CGI estilizado coherente, no macrofotografía; se aplica una regla de ampliación (ADR-16) y se emite un pedido de mejora a Codex (CX-01..CX-08) que entra por manifiesto sin tocar código.
5. **Sin backend, sin datos personales, sin terceros en runtime.** Configurador persistido en la URL.

## 4. Fases
F0 Bootstrap → F1 Design system → **gates F2-01 (shader) y F2-05 (3D) inmediatamente tras F1-04** → F1-07 esqueleto estático (es el fallback universal) → F2 Hero → F3 Motor narrativo → F4 Escenas → F5 Configurador → F6 Responsive/a11y → F7 Performance → F8 QA visual → F9 Entrega. Detalle en el backlog.

## 5. Bloqueos y dependencias externas

| Elemento | Estado | Efecto |
|---|---|---|
| Git no inicializado | BLOCKED hasta autorización del usuario (ADR-18) | No impide implementar; reduce reversibilidad |
| Recursos CX-01..CX-08 | REQUESTED (no producidos) | No bloquean; elevan fidelidad cuando lleguen |
| Visor 3D | GATED (ADR-07) | Si NO-GO, RF-07 BLOCKED por CX-07 |
| Datos de contacto del autor | Pendiente (A-02) | CTA con placeholder hasta F9-02 |
| Navegadores WebKit/Firefox para Playwright | No verificados | NOT_RUN o pedir permiso de instalación |

## 6. Autoauditoría del plan (sección 19 del encargo)

| Pregunta | Respuesta con evidencia |
|---|---|
| ¿Sonnet puede implementar sin rediseñar? | Sí. Cada escena tiene mecánica, tiempos, eases, assets por ruta, fallbacks y AC (CREATIVE_DIRECTION §4); la arquitectura fija directorios, tipos, motores por responsabilidad y política de refresh (TECH_ARCHITECTURE §3–5). Las únicas mediciones pendientes (coordenadas del zafiro y de etiquetas) son tareas explícitas con método (F3-02, F4-03), no decisiones de diseño. |
| ¿Los assets necesarios existen? | Sí para todo el MVP (VERIFIED: 138 archivos, cada uno referenciado por ruta real). Lo que no existe (CX-01..08) está marcado como mejora, no como requisito. Defecto encontrado: `heart-macro-mask.png` blanca → no se usa. |
| ¿El storyboard es realizable? | Sí con las técnicas elegidas; las dos partes con incertidumbre técnica tienen gate con alternativa ya producida (video `origin` para el shader; imágenes para el 3D). |
| ¿Tecnologías compatibles? | Versiones publicadas verificadas en npm; peers comprobados: R3F 9.8.2 requiere React ≥19 <19.4 (19.3.1 ✔); Drei 10.7.9 requiere R3F ^9 y three ≥0.159 ✔; @gsap/react requiere gsap ^3.12.5 ✔; Vitest 5 requiere Vite 6.4–8 (vía @vitejs/plugin-react 6.3.0, verificar en F0-05). TS 7 descartado por riesgo; la compatibilidad real se prueba en F0-02. |
| ¿Dependencias de tareas correctas? | Grafo en el backlog; corregido en esta auditoría para adelantar los gates de riesgo (F2-01/F2-05 tras F1-04) y para que F2-02+ dependa del esqueleto. |
| ¿Cubre errores y fallbacks? | Tabla de errores (TECH_ARCHITECTURE §11), fallback por escena (storyboard), E2E de aborto de medios, sin JS, sin WebGL2, reduced motion. |
| ¿Criterios verificables? | Sí: cada RF enlaza a pruebas concretas y a capturas; los criterios visuales de los momentos extraordinarios tienen umbrales (±1,5 %, diferencia de luminancia, ADR-16). Regla anti-tests vacíos incluida. |
| ¿Estrategia de QA visual? | Sí: capturas por viewport, fotogramas inicio/medio/fin por transición vía scroll programático y hooks de dev, rúbrica S1–S12/D1–D10 registrada en `docs/visual-review/RUBRIC.md`. |
| ¿Es verdaderamente cinematográfica? | La cinematografía se construye con continuidad (meridiano, iris), control del tiempo (despiece), variación de escala y ritmo (tabla §4.1) y luz real sobre el render. Límite honesto: la fidelidad macro de los renders actuales no alcanza nivel de campaña de alta relojería real; el plan lo contiene (ADR-16) y lo eleva vía CX-01..03. |
| ¿Decisión importante apoyada en supuesto no declarado? | Revisado. Supuestos declarados: A-01 idioma, A-02 contacto, A-03 precios, A-04 hosting, ADR-03 TypeScript, ADR-06 Lenis, ADR-17 iris circular. Inconsistencias corregidas en esta auditoría: (1) la regla de ampliación 1,0× era incumplible en DPR2 → reformulada con límites por tipo y exención en transiciones; (2) el poster LCP oscuro dejaba la página negra sin JS → poster iluminado como base y silueta sólo con `js-motion`; (3) poster mobile compacto violaba la regla en DPR3 → `srcset` 540w/900w; (4) gates de riesgo estaban detrás del esqueleto → adelantados. |

## 7. Evidencia de lectura de skills (esta sesión)
- `project-architect`: SKILL.md, routing.md, workflow-and-gates.md, fidelity-contract.md, security-and-autonomy.md.
- `product-engineering`: SKILL.md, product-and-mvp.md, architecture-and-stack.md.
- `premium-ux-ui`: SKILL.md, creative-quality-bar.md, design-principles.md (parcial: secciones de dirección y verificación), tool-catalog.md (íntegro).
- `creative-motion`: SKILL.md, creative-showcase-protocol.md, motion-choice.md, gsap-advanced.md, webgl-3d.md.
- `visual-production`: SKILL.md, asset-checklist.md, asset-pipelines.md.
- `quality-security`: SKILL.md, visual-quality-rubric.md, performance-gates.md, verification-gates.md, visual-acceptance.md, security-review.md.
- `project-memory-bridge`: SKILL.md. `smart-context-efficiency`: SKILL.md (parcial).
- No leídas en esta fase (disponibles para Sonnet cuando apliquen): `vercel-react-best-practices`, `playwright-best-practices`, `accessibility`, `web-design-guidelines`, `frontend-design`, `supply-chain-risk-auditor`, `availability-and-asset-policy.md`, `execution-evidence.md`, `component-selection.md`.
