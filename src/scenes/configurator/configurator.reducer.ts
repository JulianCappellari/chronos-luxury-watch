import { DEFAULT_CONFIGURATION, caseLabel, strapLabel, viewLabel, type Configuration } from '@/content/variants';
import type { CaseId, StrapId, ViewId } from '@/content/variants';
import { COPY } from '@/content/copy';

export type ConfigStatus = 'ready' | 'pending' | 'error';

export interface ConfiguratorState {
  /** What the user asked for (controls reflect this). */
  selected: Configuration;
  /** What is currently displayed (decoded). */
  shown: Configuration;
  status: ConfigStatus;
  /** Consecutive load failures for the current selection. */
  failures: number;
  shownBroken: boolean;
  /** Text for the polite live region. */
  announcement: string;
  /** True once the user changed anything (gates URL writes). */
  touched: boolean;
}

export type ConfiguratorAction =
  | { type: 'select-case'; caseId: CaseId }
  | { type: 'select-strap'; strapId: StrapId }
  | { type: 'select-view'; view: ViewId }
  | { type: 'reset' }
  | { type: 'hydrate'; config: Configuration }
  | { type: 'loaded'; config: Configuration }
  | { type: 'failed'; config: Configuration }
  | { type: 'broken-shown'; config: Configuration }
  | { type: 'retry' }
  | { type: 'announce'; text: string };

export const same = (a: Configuration, b: Configuration) => a.caseId === b.caseId && a.strapId === b.strapId && a.view === b.view;

export const describe = (c: Configuration) => COPY.configurator.announce(caseLabel(c.caseId).toLowerCase(), strapLabel(c.strapId).toLowerCase(), viewLabel(c.view).toLowerCase());

export const initialState = (config: Configuration = DEFAULT_CONFIGURATION): ConfiguratorState => ({
  selected: config,
  shown: config,
  status: 'ready',
  failures: 0,
  shownBroken: false,
  announcement: '',
  touched: false,
});

const choose = (s: ConfiguratorState, selected: Configuration): ConfiguratorState =>
  same(selected, s.selected) && s.status !== 'error'
    ? s
    : { ...s, selected, status: same(selected, s.shown) && !s.shownBroken ? 'ready' : 'pending', failures: 0, touched: true };

export function configuratorReducer(s: ConfiguratorState, a: ConfiguratorAction): ConfiguratorState {
  switch (a.type) {
    case 'select-case':
      return choose(s, { ...s.selected, caseId: a.caseId });
    case 'select-strap':
      return choose(s, { ...s.selected, strapId: a.strapId });
    case 'select-view':
      return choose(s, { ...s.selected, view: a.view });
    case 'reset':
      return same(s.selected, DEFAULT_CONFIGURATION) && s.status === 'ready'
        ? s
        : { ...choose(s, DEFAULT_CONFIGURATION), announcement: COPY.configurator.resetDone };
    case 'hydrate':
      return { ...initialState(a.config), announcement: '' };
    case 'loaded':
      // Ignore stale results: the user moved on while this image was decoding.
      if (!same(a.config, s.selected)) return s;
      return { ...s, shown: a.config, status: 'ready', failures: 0, shownBroken: false, announcement: s.touched ? describe(a.config) : '' };
    case 'broken-shown':
      if (!same(a.config, s.shown) || s.shownBroken) return s;
      return { ...s, shownBroken: true, status: s.status === 'pending' ? 'pending' : 'error' };
    case 'failed': {
      if (!same(a.config, s.selected)) return s;
      const failures = s.failures + 1;
      // Second failure: revert the controls to what is actually shown.
      if (failures >= 2 && !s.shownBroken) return { ...s, selected: s.shown, status: 'ready', failures: 0, announcement: COPY.configurator.loadError };
      return { ...s, status: 'error', failures };
    }
    case 'retry':
      return s.status === 'error' ? { ...s, status: 'pending' } : s;
    case 'announce':
      return { ...s, announcement: a.text };
    default:
      return s;
  }
}
