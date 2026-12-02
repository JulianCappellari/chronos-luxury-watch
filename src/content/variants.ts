import type { CaseId, StrapId, ViewId, Configuration } from '@/lib/assets/assets';
import { COPY } from './copy';

export type { CaseId, StrapId, ViewId, Configuration };

export const CASE_IDS: readonly CaseId[] = ['obsidian', 'titanium', 'champagne'];
export const STRAP_IDS: readonly StrapId[] = ['carbon', 'umber'];
export const VIEW_IDS: readonly ViewId[] = ['front', 'back'];

export const DEFAULT_CONFIGURATION: Configuration = { caseId: 'obsidian', strapId: 'carbon', view: 'front' };

/** Swatches: color always accompanies the name (never color-only). Approximate finish tones from the Watch Bible palette. */
export const CASE_SWATCH: Record<CaseId, string> = { obsidian: '#2b2f35', titanium: '#969fa8', champagne: '#c9a574' };
export const STRAP_SWATCH: Record<StrapId, string> = { carbon: '#16191d', umber: '#5a4332' };

export const caseLabel = (id: CaseId) => COPY.configurator.cases[id].label;
export const strapLabel = (id: StrapId) => COPY.configurator.straps[id].label;
export const viewLabel = (id: ViewId) => COPY.configurator.views[id];

export const isCaseId = (v: unknown): v is CaseId => typeof v === 'string' && (CASE_IDS as readonly string[]).includes(v);
export const isStrapId = (v: unknown): v is StrapId => typeof v === 'string' && (STRAP_IDS as readonly string[]).includes(v);
export const isViewId = (v: unknown): v is ViewId => typeof v === 'string' && (VIEW_IDS as readonly string[]).includes(v);
