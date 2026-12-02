import { CHAPTERS, chapterByAnchor } from '@/content/chapters';

/**
 * Scroll offset where a chapter starts. Scenes use CSS `position: sticky` stages inside tall sections (no JS pin
 * spacers), so a section's own top is already the scene's scroll start.
 */
export function chapterStart(anchor: string): number | null {
  const el = document.getElementById(anchor);
  if (!el) return null;
  return Math.max(0, el.getBoundingClientRect().top + window.scrollY);
}

export function hashToAnchor(hash: string): string | null {
  const id = hash.replace(/^#/, '');
  return chapterByAnchor(id) ? id : null;
}

export function goToChapter(anchor: string, opts: { smooth?: boolean; push?: boolean } = {}) {
  const top = chapterStart(anchor);
  if (top === null) return;
  if (opts.push) history.pushState(null, '', `#${anchor}`);
  window.scrollTo({ top, behavior: opts.smooth ? 'smooth' : 'auto' });
}

/** Keeps the URL hash in sync with the active chapter without polluting history. */
export function syncHash(anchor: string) {
  const first = CHAPTERS[0]!.anchor;
  const url = anchor === first ? window.location.pathname + window.location.search : `${window.location.pathname}${window.location.search}#${anchor}`;
  if (window.location.hash !== (anchor === first ? '' : `#${anchor}`)) history.replaceState(null, '', url);
}
