# Risk register — CHRONOS web

Escala: Probabilidad (B/M/A) × Impacto (B/M/A). Estado: OPEN / MITIGATING / CLOSED / ACCEPTED.

| ID | Riesgo | P | I | Señal de detección | Mitigación | Plan si ocurre | Dueño / tarea | Estado |
|---|---|---|---|---|---|---|---|---|
| R-01 | La fidelidad CGI de Codex se percibe "de demo" a gran tamaño (aliasing, facetado, espiral concéntrico, hebilla simple) | A | A | Capturas 1440 DPR2 / 1920; rúbrica S7 | Regla de ampliación ADR-16; composiciones con aire; exclusión de `buckle`; calidad desplazada a luz/ritmo | Pedido CX-01..CX-03 a Codex; reencuadrar planos afectados | F2-06, F6-01, F8-03 | OPEN |
| R-02 | Shader de ignición muestra facetado de profundidad o costuras | M | A | Gate G-HERO | Suavizado de normales, amplitud ≤ 0,6, mezcla fuera de máscara | NO-GO → video `origin` (ADR-08) | F2-01 | OPEN |
| R-03 | GLB sin texturas se ve plano en tiempo real | A | M | Gate G-3D | Feature opcional y lazy | NO-GO → RF-07 BLOCKED, desinstalar 3D (ADR-07) | F2-05 | OPEN |
| R-04 | Videos 1152×648 blandos a pantalla completa | A | M | Capturas ≥1440 DPR2 | Video en marco tras el iris; poster 1920 en planos abiertos | CX-03 | F4-01 | OPEN |
| R-05 | Scrub de 20 frames se percibe entrecortado | M | M | D10 / revisión en scroll lento | Interpolación por fundido + `scrub: 0.6` | F7-04 (Lenis) o CX-04 (60 frames) | F4-03 | OPEN |
| R-06 | Pins + anclas + resize desincronizan posiciones (saltos, navegación al lugar equivocado) | M | A | E2E navigation, resize | Un pin por escena, `refreshPriority`, refresh tras fuentes/medios, `scrollTo(trigger.start)` | Reducir pins en mobile | F3-01 | OPEN |
| R-07 | Barra de direcciones mobile provoca saltos en pins | M | M | E2E mobile + inspección | `ignoreMobileResize`, unidades `svh` | Desactivar pins de Craft en mobile | F6-01 | OPEN |
| R-08 | CSP por hashes rompe scripts de Next tras cambios | M | M | Violaciones en consola E2E | Script post-build en cada build | `script-src 'self' 'unsafe-inline'` documentado como excepción temporal con aprobación del usuario | F7-03 | OPEN |
| R-09 | TS 6.0.3 / Next 16.4.6 / Vitest 5 / Playwright 1.65 incompatibles entre sí | B | M | F0-02, F0-05 | Versiones fijas, verificación temprana | Bajar a la versión compatible más cercana; registrar | F0-02 | OPEN |
| R-10 | Playwright exige descargar otro Chromium | M | M | Error de lanzamiento | Reutilizar caché (1248/1255) | Pedir permiso al usuario para instalar | F0-05 | OPEN |
| R-11 | Plugins GSAP (SplitText/DrawSVG) no presentes o con licencia distinta | B | M | Import en F1-04 | Verificación temprana | Alternativas CSS (máscara por líneas; `stroke-dashoffset`) | F1-04 | OPEN |
| R-12 | Hebilla plateada en obsidian contradice la Watch Bible | A | B | — (VERIFIED) | No se nombra el color de la hebilla en el copy | CX-08 | — | ACCEPTED |
| R-13 | Coordenadas del zafiro/etiquetas mal medidas → iris o etiquetas desalineados | M | M | Tests de proyección + capturas | Medición documentada sobre píxeles reales | Re-medir; usar CX-05 | F3-02, F4-03 | OPEN |
| R-14 | Texto sobre imágenes no alcanza contraste en algún fotograma | M | A | Medición en capturas | Bloques sólidos/degradados ≥ 85 % | Mover texto fuera del producto | F6-02 | OPEN |
| R-15 | Peso total de medios excede presupuesto | M | M | `performance.spec` | Una codificación por clip; precarga N+1 sólo | Bajar a compactos en `saveData` | F7-01 | OPEN |
| R-16 | Copy en inglés no es lo que el usuario quiere | M | B | Revisión del usuario | Copy centralizado | Cambiar `copy.ts` | A-01 | OPEN |
| R-17 | Sin Git: pérdida de trabajo o imposibilidad de revertir | M | A | — | Pedir autorización F0-00; memoria detallada | Copias manuales por fase en `.ai-memory/sessions` | F0-00 | OPEN |
| R-18 | La experiencia "parece plantilla" pese al stack | B | A | Pregunta S9/Q3 | Firmas visuales concretas (meridiano, iris, índice horario); sin librerías de efectos genéricos | Volver al brief y reforzar firmas | F8-03 | OPEN |
| R-19 | Pérdida de contexto WebGL en móviles / GPU débil | M | B | Evento `webglcontextlost` | Handlers + poster | — | F2-04 | OPEN |
| R-20 | Afirmaciones técnicas engañosas sobre el calibre | B | M | Revisión de copy | Nota "conceptual calibre" en Heart, Precision y footer | Corregir copy | F4-01 | OPEN |
