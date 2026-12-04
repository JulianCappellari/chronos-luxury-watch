# Project Context — CHRONOS ÉON 01
- Memory schema: 2.0
- Updated: 2026-12-03 America/Argentina/Buenos_Aires
- Last agent: Codex (CHRONOS-CUT-02)
- Git: branch `main`, baseline `5ee3b3c93026756dc766fddb29540c8ec8028f2b` matched `origin/main` before the Director’s Cut. The new work is local.
- Current entry points: [README](../README.md), [Director’s Cut evidence](../docs/visual-review/directors-cut/REVIEW.md) and [latest checkpoint](handoffs/LATEST_HANDOFF.md).

## Initial web experience plan (historical)
- Entry point: [SONNET_HANDOFF](../docs/planning/SONNET_HANDOFF.md) · index [MASTER_PLAN](../docs/planning/MASTER_PLAN.md).
- Stack (published versions checked on npm, not installed): Next 16.4.6 static export, React 19.3.1, TS 6.0.3, Tailwind 4.3.5, GSAP 3.15.1 (ScrollTrigger, SplitText, DrawSVG), WebGL2 custom shader, Three 0.187 / R3F 9.8.2 / Drei 10.7.9 only if gate G-3D passes, Vitest 5.1.2, Playwright 1.65.2, axe 4.14.1.
- Asset reality: stylized CGI; videos 1152×648; sequences 960×540; GLB has no textures; heart-macro-mask is blank. Upscale rule ADR-16.
- Next task: F0-00 / F0-01.

## Scope
Fictional luxury watch, Creative Showcase. This increment delivers an audiovisual library and Claude handoff. The follow-on implementation is a landing.

## Verified assets and stack
- 138 public assets, 22,633,200 bytes. Source model and renderer under [production/chronos](../production/chronos).
- Python 3.12.4 with NumPy and Pillow 13.0.0, Roslyn and .NET 8 SDK 8.0.204, FFmpeg/FFprobe 9.0.2.
- Public root `/assets/chronos/`. [Measured manifest](../docs/production/ASSET_MANIFEST.json) and [visual QA](../docs/production/VISUAL_QA.md).
- [Watch continuity](../docs/production/WATCH_BIBLE.md) defines the shared model, fixed 10:08, all hour positions and variants preserving geometry.
- No backend, API, user data or deployment within the visual increment.

## Continue
Read the [Claude handoff](../docs/production/CLAUDE_HANDOFF.md) and [latest checkpoint](handoffs/LATEST_HANDOFF.md). Browser and WebGL checks are pending integration. The calibre is conceptual.

## Implementation status (Sonnet, 2026-12-01)
- Phase 0 done. Installed exact: next 16.4.6, react/react-dom 19.3.1, typescript 6.0.3 (works with next build), tailwindcss+@tailwindcss/postcss 4.3.5, gsap 3.15.1, @gsap/react 2.1.2, vitest 5.1.2, @playwright/test 1.65.2, eslint 10.16.0; @types/node 26.6.11, @types/react 19.3.3, @types/react-dom 19.3.0.
- Not yet installed (add when first used): jsdom, @testing-library/user-event, three/R3F/drei (F2-05 only).
- Baseline empty Next shell: first-load JS 131.6 KB gz (excluding noModule polyfill 39.6 KB), budget 170 KB, so about 38 KB headroom for GSAP core + ScrollTrigger + SplitText + app code: tight (RISK).
- Asset manifest quirks: textures/studio-light.hdr has focalPoint null (defaulted to 0.5,0.5); two SVGs carry a text note in `fallback` (kept as `note`). Generated file src/lib/assets/manifest.generated.ts via `npm run gen:assets` (runs on predev/prebuild).
- Playwright uses port 4317 and never reuses a server (another local project occupied 4173).
- Git: user authorized `git init` (F0-00 DONE, 2026-12-01); repo on branch main, no commits yet.

## Status 2026-12-02
Implementation complete (phases 0-9). Deviations and gates: see docs/planning/DECISION_LOG.md ADR-19..23. G-HERO GO, G-3D NO-GO (RF-07 BLOCKED). Final dependencies: next 16.4.6, react 19.3.1, gsap 3.15.1, typescript 6.0.3, tailwind 4.3.5, vitest 5.1.2, @playwright/test 1.65.2, @axe-core/playwright 4.14.1, jsdom, @testing-library/{react,user-event}; removed @gsap/react and clsx. See handoffs/LATEST_HANDOFF.md.

## Status 2026-12-03

- The Director’s Cut delivers registered lighting, an 18-render camera passage, and a per-configuration material inspection. It uses the existing stack and a total of 172 public assets, including 34 added files. See the [session](sessions/CHRONOS-CUT-02.md).
- The launch still, reduced-motion layout, recovery from missing media, and static page are functional independently. The CTA needs author information. G-3D requires a new fidelity and GPU review before enabling a live viewer.
