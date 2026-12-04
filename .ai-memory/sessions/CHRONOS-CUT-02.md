# CHRONOS-CUT-02 · Director’s Cut

- Agent: Codex · date: 2026-12-02/03 Buenos Aires · prompts: `P-20261202-002` and `P-20261203-001`.
- Objective: carry out a second creative iteration, preserving the established visual identity and verifying real motion, visual comparisons, and browser behaviour.
- Baseline: branch `main`, commit `5ee3b3c93026756dc766fddb29540c8ec8028f2b`, remote-tracking ref `origin/main` matched before editing. Recovery verified via Git and snapshot ZIP (SHA-256 `528F698BB313542B49123CE13DAF77CC16E0DFE055D90F7989CB292B8580126F`). No pre-existing worktree edits.

## Decisions and changes

- Keep the common ÉON 01 model, Meridian art direction, original source files and six chapters. Use the existing GPU/CPU and animation stack. No dependency changes.
- `production/chronos/directors_cut.py`, `verify.py`, `public/assets/chronos/`, `docs/production/ASSET_MANIFEST.*` and generated TypeScript: 34 additional assets with two registered opening exposures available, portrait clip and posters, 18 dolly views and 12 finish inspection plates. Totals 172 files and 25,039,070 bytes verified by manifest.
- `src/scenes/origin`, `src/scenes/iris`, `src/webgl/meridian`, `src/components/media`, `src/scenes/heart` and `src/scenes/precision`: immediate opening copy, optional optical reveal and sequence, released hero GPU, replay/visibility hygiene, deferred chapter assets, reduced and data-saver states, 320 px precision controls.
- `src/scenes/configurator`: detail plates driven by the displayed configuration. Load-state feedback, pre-hydration failure detection, retry and manual share-link freshness preserved under rapid changes.
- `src/providers/ExperienceProvider.tsx`, `src/lib/capabilities.ts`, `src/motion`, `src/components/shell/useChapterNavigation.ts`, `scripts/`: handle blocked storage/animation import, restrict local preview listener to loopback, detect references missing from budget checks.
- Notes and visual evidence: `docs/planning/DIRECTORS_CUT.md` and `docs/visual-review/directors-cut/REVIEW.md`. Comparative Chromium screenshots, motion states and local recording checked. Refined crown crop and macro source quality after viewing the first captures.
- Browser trace showed Heart waiting on its first range response while the sapphire sequence queued image downloads. `FrameSequenceCanvas` now has a three-download pool, low priority and cancellation upon departure. An E2E case holds all three responses and verifies Heart still starts.

## Checked and open

- Static build, typecheck, lint, 74 unit tests, CSP with active shader and asset hashes. First-load gzip totals 164.4 KiB JS, 8.6 KiB CSS and 10.6 KiB HTML.
- Final Playwright suite: 61 reported passed (including the expected idle-rAF failure), 23 platform skips, zero unexpected failures. Both Heart playback tests passed after the queue fix.
- Three cold runs each on the exact base and final export at 390 × 844 Chromium emulation (4× CPU, 150 ms, 1.6 Mbps) yielded median 8,076 → 872 ms LCP and median 1,163,946 → 351,621 B through load. The title was the final LCP element. Lab only, with variation and differing LCP candidates on the base.
- Axe returned zero issues in sampled configurator states. 320 px overflow check passed. Data saver used the lit poster and made zero sequence requests. Blocking the motion bundles left the title visible with no uncaught runtime error.
- Remaining limits: software GPU only, no hardware FPS, INP, screen reader, Safari or Firefox. ScrollTrigger still ticks at rest (expected test failure). G-3D and final contact CTA remain gated. Mobile chapter index without JavaScript, micro-label sizes, the Craft → Precision cut and simplified CGI are open.
