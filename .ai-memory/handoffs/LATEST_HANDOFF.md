# Latest handoff

- Agent: Claude Sonnet 5.5 · 2026-12-03 Buenos Aires · CHRONOS-CUT-03.
- Checkout: `main`, HEAD `5ee3b3c`, local edited worktree (CUT-02 and CUT-03 changes uncommitted). No commit, no deployment.
- Read [review and comparisons](../../docs/visual-review/craft-precision/REVIEW.md) and [session](../sessions/CHRONOS-CUT-03.md). CUT-02 evidence: [directors-cut review](../../docs/visual-review/directors-cut/REVIEW.md).

## Implemented
- Craft ends with a rendered camera pull-back (`public/assets/chronos/sequences/bridge`, 16 frames + layers 00) drawn on a canvas over the plates and scaled to Precision's viewer rect. Precision overlaps the last 100svh of Craft (`.craft[data-motion=on] + .precision[data-motion=on]`) and stays hidden until `data-live=true` (pin top at viewport top, from `getBoundingClientRect`). Craft pin: `--k` 3.6 desktop / 3.1 mobile with `data-bridge`; `PIN.craftBridge` mirrors it.
- Static equivalent: `.craft__bridge-still` (reduced motion / no JS); data saving requests no bridge frames.
- Chapter nav ignores Precision while `data-live=false`; MutationObserver settles the handover.
- Precision: six layer buttons (active layer shows its text, `aria-current=step`, roving focus, arrows/Home/End), chip rail on mobile, short Previous/Next labels with full accessible names, 14 px minimum.
- Heart macro re-rendered: `python production/chronos/macro_study.py --apply` (`CHRONOS_SHADOW_VOLUME` is opt-in in Studio.cs).
- Tools: `scripts/capture-craft-precision.mjs`, `capture-precision-ui.mjs`, `capture-macro.mjs`, `contact-sheet.py`; asset pack: `python production/chronos/verify.py` then `node scripts/gen-asset-manifest.mjs` (188 files).

## Verification
- typecheck, lint, 74 unit, build, budgets (JS 167.2 / 170 KiB), CSP, 188 hashes: pass.
- Playwright full run: 72 passed, 26 skipped, 2 failed under 3-worker load (hero skip intro; axe motion edition hit the 60 s timeout). Both pass alone (axe: 18 s, no violations; hero: 3 of 3). Idle-rAF failure is the known expected one. New spec: `tests/e2e/craft-precision.spec.ts` (all pass).

## Open
- Real GPU/FPS/INP, Safari/Firefox, screen reader. ScrollTrigger idle callbacks left as they were. Heart video not re-rendered. G-3D and author contact remain gated.
- Preserve: model, asset metadata, CSS sticky layouts, no eager sequence downloads.
