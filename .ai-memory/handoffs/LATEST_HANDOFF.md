# Latest handoff
- From: Claude Sonnet 5.5 (implementation) · 2026-12-02. Entry points: README.md, docs/REPORT.md, docs/visual-review/RUBRIC.md, docs/planning/DECISION_LOG.md (ADR-19..23).
- Git: initialised (`main`), no commits, no remote.

## Verified (real runs, Chromium + SwiftShader)
typecheck, lint, 73 unit tests, build, budgets (JS 160.7 KB gz / 170), CSP 0 violations (`npm run csp`), e2e 51 passed / 21 skipped (desktop-1440 + mobile-390), axe 0 serious/critical, CLS 0.002 desktop / 0.015 mobile, transfer at load 301 KB mobile, full scroll 5.9 MB. Validator `validate-project.py`: PASS documental. Visual review with opened captures: docs/visual-review/ (RUBRIC.md).

## Architecture in one paragraph
Next export, one page. Scenes are client components with `useScene` (lazy GSAP). Pinned scenes are CSS `position: sticky` stages inside tall sections (data-motion="on" set by the scene; heights in globals.css must match src/content/geometry.ts PIN); ScrollTrigger only reads progress. Hero = WebGL2 shader (src/webgl/meridian) on desktop, Codex clip on mobile/no WebGL2, lit poster on reduced. Configurator state in URL (reducer + useConfigurator). No three/R3F (G-3D NO-GO).

## Not done / open
- RF-07 3D viewer BLOCKED (needs CX-07 or a real GPU to measure FPS).
- Author name/URL (A-02): CTA is disabled and labelled until src/content/site.ts is filled (set contactReady true).
- Quality issues open: S7 (asset fidelity, external), S11 (11-13 px labels), D1 (craft->precision).
- Known FAIL: idle rAF ~115/s from GSAP ScrollTrigger keep-alive (test is expect-fail in quality.spec.ts).
- NOT_RUN: screen reader, GPU FPS/LCP/INP, Safari/Firefox, physical devices, numeric contrast over image frames.
- Not deployed. Codex requests CX-01..CX-08 not issued.

## Gotchas learned
- Tailwind has a `.overline` utility (use `.eyebrow`). GSAP pins caused CLS ~8: do not reintroduce `pin: true`.
- Playwright uses port 4321 (never reuse servers); another local project squats 4173. A stale `serve-out` may hold 4317/4318/4319 (cannot be killed from the tool; harmless).
- Heredocs with many quotes can fail wholesale in Bash; use the Write tool.
- `gsap.matchMedia` only runs when one condition matches: mock `(min-width)` as true in jsdom tests.

## Next
1. User: provide author name + contact URL -> edit src/content/site.ts (contactReady: true); decide on first commit.
2. Optional: issue CX-01..CX-08 to Codex; re-run `npm run capture` + `node scripts/matrix.mjs` after assets change.
3. Optional: revisit S11 label sizes and D1 (craft->precision) with the user.
