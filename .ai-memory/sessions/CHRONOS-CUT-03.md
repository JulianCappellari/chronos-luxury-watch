# CHRONOS-CUT-03 · Craft → Precision, jerarquía de Precision, macro de Heart

- Agent: Claude Sonnet 5.5 · 2026-12-03 Buenos Aires. Local, sin commit ni despliegue. Base: HEAD `5ee3b3c` + worktree editado de CHRONOS-CUT-02.
- Evidence: [docs/visual-review/craft-precision/REVIEW.md](../../docs/visual-review/craft-precision/REVIEW.md).

## Decisions
- Continuity feature: strap/lug junction at 12. A real camera pull-back (16 frames, `production/chronos/bridge.py`) from the `strap-and-lug` camera to `layers(0)`; last frame dissolves into `sequences/layers/00` (strap removed).
- Craft stage owns the bridge (canvas over the plates, rect lerped plate → Precision viewer, measured from the DOM). Precision overlaps the last 100svh of Craft (`margin-top:-100svh`, z 8) and is hidden (`data-live=false`) until its pin top reaches the viewport top; `data-live` is computed from `getBoundingClientRect` (scroll/resize), not from ScrollTrigger callbacks (those left it stale at rest).
- Craft scroll length: `--k` 3.6/3.1 with `data-bridge`; `PIN.craftBridge` in `src/content/geometry.ts` must stay in sync with CSS.
- Chapter nav: IO ignores Precision while `data-live=false`; a MutationObserver settles the Craft/Precision handover.
- Precision: parts are buttons (roving tabindex, arrows/Home/End); chips on mobile; legend sr-only on desktop; min font 14px.
- Macro: Heart macro re-rendered 2× supersampled with shadow volume 48 (`macro_study.py --apply`); `CHRONOS_SHADOW_VOLUME` opt-in in `Studio.cs`, default unchanged.

## Not done / open
- ScrollTrigger idle callbacks untouched (known failing idle-rAF test).
- Real GPU, Safari/Firefox, screen reader. Heart video not re-rendered (poster sharper than clip frame 0).
