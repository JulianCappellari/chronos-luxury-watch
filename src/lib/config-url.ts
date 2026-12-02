import { DEFAULT_CONFIGURATION, isCaseId, isStrapId, isViewId, type Configuration } from '@/content/variants';

/**
 * Parses ?case=&strap=&view=. Strict (lowercase, exact) comparison against closed lists: anything else falls back to
 * the default for that axis, silently. Repeated params use the first value. Extra params are ignored.
 */
export function parseConfig(search: string | URLSearchParams): Configuration {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search;
  const c = q.get('case');
  const s = q.get('strap');
  const v = q.get('view');
  return {
    caseId: isCaseId(c) ? c : DEFAULT_CONFIGURATION.caseId,
    strapId: isStrapId(s) ? s : DEFAULT_CONFIGURATION.strapId,
    view: isViewId(v) ? v : DEFAULT_CONFIGURATION.view,
  };
}

export function serializeConfig(c: Configuration): string {
  const q = new URLSearchParams({ case: c.caseId, strap: c.strapId, view: c.view });
  return q.toString();
}

export const hasConfigParams = (search: string) => {
  const q = new URLSearchParams(search);
  return q.has('case') || q.has('strap') || q.has('view');
};

/** Shareable URL for a configuration, preserving the current origin/path and pointing at the configurator chapter. */
export function shareUrl(c: Configuration, loc: Pick<Location, 'origin' | 'pathname'>): string {
  return `${loc.origin}${loc.pathname}?${serializeConfig(c)}#make-time-yours`;
}
