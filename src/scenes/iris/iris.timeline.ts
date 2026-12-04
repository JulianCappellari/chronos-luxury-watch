import type { SceneContext } from '@/motion/useScene';
import { asset } from '@/lib/assets/assets';
import { projectCircle, rectDiagonal } from '@/lib/projection';
import { clamp01, irisRadius, irisZoom } from '@/lib/iris';
import { ORIGIN_DESKTOP_SIZE, ORIGIN_PORTRAIT_SIZE, SAPPHIRE_ORIGIN_DESKTOP, SAPPHIRE_ORIGIN_PORTRAIT } from '@/content/geometry';

/** Where the heart macro frame rests after the iris (desktop): 66vw wide, right-aligned inside the page margin. */
export const HEART_FRAME = { scale: 0.66, centerX: 0.62 } as const;

/**
 * Hero -> Heart transition: the hero is pinned and its poster layer is masked by a growing circle centred on the
 * projected sapphire, revealing the macro underneath. Pure DOM + CSS variables, scrubbed by ScrollTrigger.
 * The last 20% reframes the macro (desktop) or fades it out (mobile) so the next chapter begins on obsidian.
 */
export function buildIris(ctx: SceneContext, { desktop, onProgress }: { desktop: boolean; onProgress?: (p: number) => void }) {
  const { gsap, scope, onCleanup } = ctx;
  const stage = scope.querySelector<HTMLElement>('.origin__stage');
  const posterWrap = scope.querySelector<HTMLElement>('.origin__poster-wrap');
  const under = scope.querySelector<HTMLElement>('.origin__layer--under');
  const copy = scope.querySelector<HTMLElement>('.origin__copy');
  const shade = scope.querySelector<HTMLElement>('.origin__shade');
  if (!stage || !posterWrap || !under) return;

  let rs = 300;
  let rmax = 1000;
  let vw = 1;
  const measure = () => {
    vw = stage.clientWidth;
    const vh = stage.clientHeight;
    const portrait = window.innerWidth < 768;
    const key = portrait ? 'mobile/origin-cut.webp' : 'hero/origin-desktop.webp';
    const c = projectCircle(portrait ? SAPPHIRE_ORIGIN_PORTRAIT : SAPPHIRE_ORIGIN_DESKTOP, portrait ? ORIGIN_PORTRAIT_SIZE : ORIGIN_DESKTOP_SIZE, { w: vw, h: vh }, asset(key).focalPoint);
    rs = c.r;
    // Farthest viewport corner from the centre guarantees full coverage.
    rmax = Math.max(Math.hypot(c.x, c.y), Math.hypot(vw - c.x, c.y), Math.hypot(c.x, vh - c.y), Math.hypot(vw - c.x, vh - c.y), rectDiagonal({ w: vw, h: vh }) * 0.5) + 4;
    stage.style.setProperty('--iris-x', `${c.x}px`);
    stage.style.setProperty('--iris-y', `${c.y}px`);
    posterWrap.style.transformOrigin = `${c.x}px ${c.y}px`;
  };

  const apply = (p: number) => {
    onProgress?.(p);
    const image = under.querySelector('img');
    const open = p > .001 && Boolean(image?.complete && image.naturalWidth);
    stage.dataset.iris = open ? 'on' : 'off';
    if (!open) p = 0;
    stage.style.setProperty('--iris-r', `${irisRadius(p, rs, rmax).toFixed(1)}px`);
    posterWrap.style.transform = `scale(${irisZoom(p).toFixed(4)})`;
    stage.style.setProperty('--iris-edge', String(Math.sin(Math.PI * p) * .55));
    // Desktop reframes the macro over the last 20%. Mobile keeps it full-bleed: the stage still scrolls out for one
    // more screen after the pin, so fading to obsidian would leave a full screen of black.
    const q = desktop ? clamp01((p - 0.8) / 0.2) : 0;
    const eq = 1 - (1 - q) ** 3;
    const zoom = 1.25 - 0.25 * clamp01(p / 0.8); // macro counter-zoom while the camera "passes through"
    if (desktop) {
      const s = zoom * (1 - (1 - HEART_FRAME.scale) * eq);
      under.style.transform = `translate3d(${(HEART_FRAME.centerX - 0.5) * vw * eq}px,0,0) scale(${s.toFixed(4)})`;
      under.style.opacity = '1';
    } else {
      under.style.transform = `scale(${zoom.toFixed(4)})`;
      under.style.opacity = String(1 - eq);
    }
    if (copy) {
      copy.style.opacity = String(1 - clamp01(p / 0.22));
      copy.style.transform = `translate3d(0,${(-p * 80).toFixed(1)}px,0)`;
      copy.style.visibility = p > 0.25 ? 'hidden' : '';
    }
    if (shade) shade.style.opacity = String(1 - clamp01(p / 0.3));
  };

  scope.dataset.motion = 'on'; // CSS gives the section its scroll length and makes the stage sticky
  measure();
  const state = { p: 0 };
  const tween = gsap.to(state, {
    p: 1,
    ease: 'none',
    onUpdate: () => apply(state.p),
    scrollTrigger: {
      trigger: scope,
      start: 'top top',
      end: 'bottom bottom', // sticky stage: the section height (CSS) is the scroll length
      scrub: 0.6,
      invalidateOnRefresh: true,
      refreshPriority: 60,
      onRefresh: () => {
        measure();
        apply(state.p);
      },
    },
  });

  const onMacroLoad = () => apply(state.p);
  under.addEventListener('load', onMacroLoad, true);
  onCleanup(() => {
    under.removeEventListener('load', onMacroLoad, true);
    tween.scrollTrigger?.kill();
    tween.kill();
    stage.removeAttribute('data-iris');
    delete scope.dataset.motion;
    for (const el of [posterWrap, under, copy, shade]) el?.removeAttribute('style');
    for (const prop of ['--iris-r', '--iris-x', '--iris-y', '--iris-edge']) stage.style.removeProperty(prop);
  });
}
