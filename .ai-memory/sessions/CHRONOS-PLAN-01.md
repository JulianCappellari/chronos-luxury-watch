# CHRONOS-PLAN-01

- Date: 2026-12-01, Buenos Aires. Agent: Claude Code (Opus 5.5). Prompts: P-20261201-002, P-20261201-003.
- Scope: planning only. No app code, no dependency installs, no changes to `public/assets/chronos/`, `production/` or `docs/production/`.
- Startup: read PROJECT_CONTEXT, ACTIVE_TASK, LATEST_HANDOFF (Codex CHRONOS-VIS-01 DONE). No Git metadata (VERIFIED).

## Investigation (VERIFIED)
- Opened visually: origin-desktop, final-desktop, origin-portrait, master-views, heart-macro, crown-titanium, obsidian-carbon-front, assembly-plate, origin-desktop depth/mask, heart-macro-mask, review sheets (campaign, configurator, motion-origin, motion-heart, motion-layers).
- GLB JSON: 6 nodes, 31 materials, 0 textures, 0 images, 0 animations, extensions quantization/transmission/ior/variants (6 variants).
- ffprobe: videos 1152×648 24 fps; heart.mp4 ≈ 4.8 Mb/s.
- Findings: coherent stylized CGI (not photoreal); heart-macro shadow aliasing; concentric "hairspring"; simple buckle; heart-macro-mask fully white; assembly-plate has rasterized text; obsidian buckle rendered silver.
- npm registry versions on 2026-12-01: next 16.4.6, react 19.3.1, gsap 3.15.1 (Standard no-charge license), @gsap/react 2.1.2, three 0.187.0, R3F 9.8.2 (peer react <19.4), drei 10.7.9, typescript latest 7.0.2 (6.0.3 chosen), tailwind 4.3.5, vitest 5.1.2, @playwright/test 1.65.2, @axe-core/playwright 4.14.1, motion 14.14.0 (rejected), lenis 1.3.30 (rejected, reversible).
- User guide PDF (47 pages) could not be rendered (no poppler); same guide's text exists in premium-ux-ui references (tool-catalog.md, complete-uxui-source.md, 47 pages) and was used for the 61-tool evaluation.

## Output
docs/planning/: MASTER_PLAN, PRODUCT_SPEC, CREATIVE_DIRECTION, TECH_ARCHITECTURE, IMPLEMENTATION_BACKLOG, ACCEPTANCE_CRITERIA, DECISION_LOG, RISK_REGISTER, SONNET_HANDOFF.

## Self-audit corrections
1. Upscale rule 1.0× unattainable on DPR2 → ADR-16 graded limits (macro 1.5, open 1.6, video 1.6; transitions exempt).
2. Dark LCP poster without JS → lit poster base + silhouette only with `js-motion` class.
3. Mobile compact poster violated rule on DPR3 → srcset 540w/900w.
4. Risk gates moved right after F1-04.

## Validation
- PASS: local Markdown links in docs/planning (0 broken, script).
- NOT_RUN: every implementation check (no code exists).

## Open
- User decisions: authorize `git init` (ADR-18); copy language (A-01); author contact URL (A-02).
- Codex request CX-01..CX-08 (not produced).
