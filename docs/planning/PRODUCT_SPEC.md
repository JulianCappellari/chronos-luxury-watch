# CHRONOS ÉON 01 — Especificación de producto (experiencia web)

> Complementa [docs/PRODUCT.md](../PRODUCT.md) (alcance de la biblioteca de medios de Codex). Aquí se define la **experiencia web** que construirá Sonnet. Estado: PROPOSED (planificación).

## 1. Descubrimiento (12 dimensiones, resumidas)

| Dimensión | Definición |
|---|---|
| Problema | El autor necesita una pieza de portfolio que demuestre, en una sola visita, dirección artística, motion avanzado, WebGL, accesibilidad y rendimiento a nivel profesional. |
| Usuarios | (P1) Potencial cliente / director creativo / CTO que evalúa proveedores: escanea 30–90 s, desktop o mobile. (P2) Desarrollador/diseñador par: inspecciona detalles, abre DevTools, prueba teclado y reduced-motion. (P3) Visitante general atraído por la estética. |
| Necesidades | P1: impacto inmediato, prueba de oficio, contacto fácil. P2: técnica limpia, sin trucos rotos, rendimiento real. P3: experiencia fluida, comprensible. |
| Propuesta de valor | Una película de producto interactiva sobre un reloj ficticio original, con assets propios, que funciona igual de bien con movimiento reducido, sin WebGL y en mobile. |
| Funcionalidades | Seis capítulos narrativos, configurador de acabados, inspección 3D condicional, control de movimiento, navegación por capítulos, CTA de contacto. |
| Flujos | Llegada → ignición → recorrido por scroll → configurar → compartir configuración / contactar al autor. Alterno: saltar al configurador; navegar por índice. |
| Reglas de negocio | Sólo combinaciones visualizables (12). El calibre siempre se presenta como conceptual. Ningún precio ni flujo de compra (producto ficticio). |
| Riesgos | Fidelidad de assets (RISK_REGISTER R-01), rendimiento de medios, accesibilidad de escenas pinneadas. |
| Seguridad | Sitio estático sin datos de usuario, sin cookies, sin terceros. CSP por hashes. |
| Necesidades técnicas | Next.js static export, GSAP, WebGL2 propio, Three/R3F lazy y condicional. |
| Evolución | V1: assets CX-01..08 de Codex; i18n ES/EN; captura de video del recorrido para redes. |
| Costos | 0 en desarrollo (todo OSS / licencia estándar GSAP sin cargo). Hosting estático gratuito posible; despliegue fuera de esta fase. |

## 2. Actores
- **Visitante** (anónimo, único actor). No hay autenticación, roles ni datos personales.

## 3. Requisitos funcionales

Formato: ID · actor · disparador · resultado · validaciones/errores · criterio verificable (detalle de verificación en ACCEPTANCE_CRITERIA).

| ID | Requisito | Criterio de aceptación resumido |
|---|---|---|
| RF-01 | **Ignición del hero.** Al cargar, el reloj se revela por una franja de luz (desktop con WebGL2) o por el clip de revelado (mobile / sin WebGL2); el visitante puede saltar la intro. | Poster como LCP; shader o video según capacidad; "Skip intro" completa el estado final; sin WebGL2 no hay error de consola. |
| RF-02 | **Navegación por capítulos.** Índice de 6 capítulos accesible por teclado, con indicación del capítulo activo y saltos por ancla. | Cada enlace lleva al inicio real de su capítulo (incluidas escenas pinneadas); `aria-current` correcto; back/forward del navegador respeta el hash. |
| RF-03 | **Capítulo Heart.** Reproducción del clip del calibre al entrar y lectura en 3 estaciones, con control Play/Pausa/Repetir. | El clip no se reproduce fuera de viewport; controles con nombre accesible; error de red muestra poster y estado deshabilitado. |
| RF-04 | **Capítulo Craft.** Cuatro láminas de material reveladas por barrido, con índice para saltar a cada una. | Cada lámina accesible por índice; texto legible en todos los fotogramas. |
| RF-05 | **Despiece controlado.** El scroll controla la apertura del reloj en 6 capas; equivalente por botones y teclado. | Stepper y scroll sincronizados; lista de piezas como texto; fallback a imagen + lista. |
| RF-06 | **Configurador.** Selección de caja (obsidian, titanium, champagne), correa (carbon, umber) y vista (front, back); resumen; restablecer; compartir enlace con la configuración. | 12 combinaciones correctas; URL `?case=&strap=&view=` restaura el estado; valores inválidos caen al default sin error; teclado y touch completos. |
| RF-07 | **Inspección 3D (condicional).** Botón "Inspect in 3D" abre un visor con rotación, zoom acotado y la variante seleccionada. Existe sólo si el gate G-3D da GO. | Lazy chunk; carga bajo demanda; fallback a imagen; botones de rotación además del arrastre; Escape cierra y devuelve el foco. |
| RF-08 | **Control de movimiento.** Respeta `prefers-reduced-motion` y ofrece un toggle en la página (Full/Reduced) persistido en `localStorage`. | Cambiar el toggle reconstruye las escenas sin recargar; el estado persiste entre visitas. |
| RF-09 | **Cierre y contacto.** Secuencia final con wordmark y CTA al contacto del autor. | CTA es un enlace real configurable; sin datos personales en el repo hasta que el usuario los aporte. |
| RF-10 | **Resiliencia de medios.** Todo medio tiene poster/alternativa; fallos de carga no rompen layout ni dejan áreas vacías. | Test E2E que aborta videos, frames y GLB y verifica la alternativa. |
| RF-11 | **Contenido sin JS.** Con JS deshabilitado se ven los 6 capítulos con posters y texto. | Test E2E con `javaScriptEnabled: false`. |

## 4. Requisitos no funcionales (observables)

| ID | Requisito | Medida |
|---|---|---|
| RNF-01 | Rendimiento | Presupuestos en TECH_ARCHITECTURE §9 (LCP ≤ 2,5 s mobile simulado, CLS ≤ 0,05, INP ≤ 200 ms, JS inicial ≤ 170 KB gz). Objetivos, no mediciones. |
| RNF-02 | Accesibilidad | WCAG 2.2 AA de referencia; criterios manuales en ACCEPTANCE_CRITERIA §3. |
| RNF-03 | Responsive | 375, 390, 768, 1024, 1440, 1920 px y ≥ 2560 px sin overflow horizontal ni recortes de asas/corona. |
| RNF-04 | Navegadores | Últimas 2 versiones de Chrome, Edge, Firefox; Safari/iOS Safari ≥ 17. WebGL2 opcional siempre. |
| RNF-05 | Privacidad | Sin analytics, sin cookies, sin recursos de terceros en runtime (fuentes autoalojadas). |
| RNF-06 | Seguridad | CSP estricta por hashes, `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy` (camera/mic/geo denegados). Ver TECH_ARCHITECTURE §10. |
| RNF-07 | Mantenibilidad | Todo asset vía manifiesto tipado; copy en un solo módulo; escenas aisladas con cleanup verificado. |
| RNF-08 | Honestidad | El calibre se presenta como conceptual; las imágenes son CGI (crédito "Original CGI" en el footer). |

## 5. Configurador — especificación funcional

### 5.1 Dominio
- `case`: `obsidian` (Dark titanium) · `titanium` (Natural titanium) · `champagne` (Warm champagne finish). Default `obsidian`.
- `strap`: `carbon` (Carbon rubber) · `umber` (Umber rubber). Default `carbon`.
- `view`: `front` · `back`. Default `front`.
- Compatibilidad: **todas** las 6 combinaciones caja×correa son válidas y tienen ambas vistas (VERIFIED: 12 archivos). No hay reglas de exclusión. Si en el futuro se agregan variantes sin vista, el dominio debe marcar `available: false` y la UI deshabilitar la opción con explicación (contrato preparado en `Variant.views`).
- Precios: **no se muestran** (ADR-12). El resumen muestra especificación: caja, correa, diámetro 41 mm, grosor 12,7 mm, calibre C01 (conceptual), cuerda manual.

### 5.2 Casos de uso

| UC | Flujo principal | Alternos / excepciones |
|---|---|---|
| UC-1 Cambiar caja | Usuario elige una caja → la imagen cambia cuando la nueva está decodificada → resumen y URL se actualizan (`replaceState`). | Imagen falla → se mantiene la anterior, mensaje "Couldn't load this finish. Retry" con botón; el radio vuelve al valor anterior **solo** si el reintento falla dos veces. |
| UC-2 Cambiar correa | Igual a UC-1. | Igual. |
| UC-3 Ver reverso | Toggle Front/Back cambia la vista conservando caja/correa. | — |
| UC-4 Restablecer | Botón "Reset" vuelve a obsidian/carbon/front; anuncia "Configuration reset" en región viva. | Si ya está en default, el botón está deshabilitado. |
| UC-5 Compartir | Botón "Copy link" copia la URL actual; anuncia "Link copied". | Sin Clipboard API o permiso denegado → muestra el enlace en un campo de texto seleccionado para copiar manualmente. |
| UC-6 Abrir configuración compartida | Visitante llega con `?case=champagne&strap=umber&view=back#make-time-yours` → el configurador inicia en esa combinación y la página hace scroll al capítulo. | Parámetro inválido o ausente → default para ese eje, sin error ni mensaje. |
| UC-7 Inspeccionar en 3D | (Si G-3D=GO) botón abre diálogo; carga GLB con indicador de progreso; aplica variante; rotación por arrastre, botones y flechas; zoom con botones (+/−) y rueda acotada. | Sin WebGL2, `saveData`, o `deviceMemory < 4` → botón oculto y texto "3D inspection isn't available on this device"; error de carga → mensaje + imagen fija de la combinación; pérdida de contexto → mensaje + "Reload viewer". |
| UC-8 Teclado | Tab llega a cada grupo; flechas cambian la opción dentro del grupo (radios nativos); Espacio/Enter en botones. | — |

### 5.3 Persistencia
- URL (fuente de verdad, compartible). Sin `localStorage` para la configuración (evita estados fantasma). El toggle de movimiento sí usa `localStorage` (`chronos:motion`).

## 6. MVP y evolución
- **MVP (esta implementación):** RF-01..RF-11 (RF-07 condicionado al gate).
- **V1:** integrar CX-01..CX-08; ES/EN; captura de video del recorrido para redes.
- **Futuro:** sonido opcional (Howler, apagado por defecto) sólo con diseño sonoro original.

## 7. Supuestos reversibles

| ID | Supuesto | Por qué | Cómo revertir |
|---|---|---|---|
| A-01 | Copy en inglés (`lang="en"`) | Títulos de capítulo y claims de marca de Codex están en inglés; alcance internacional del portfolio | Todo el copy está en `src/content/copy.ts`; cambiar idioma = un archivo + `lang` |
| A-02 | CTA al contacto del autor vía `SITE.contactUrl` (placeholder `#contact-pending`) | No hay datos del autor en el repo y no deben inventarse | El usuario provee URL/nombre; tarea F9-02 |
| A-03 | Sin precios | Producto ficticio sin compra | Agregar `price` al tipo `CaseFinish` si el usuario lo pide |
| A-04 | Hosting estático (sin servidor) | No hay backend | Si se elige Vercel, headers por `vercel.json`; si Netlify, `_headers` |
