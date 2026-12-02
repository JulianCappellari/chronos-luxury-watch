import { describe, expect, it } from 'vitest';
import { hasConfigParams, parseConfig, serializeConfig, shareUrl } from '@/lib/config-url';
import { configuratorReducer, describe as describeConfig, initialState, same, type ConfiguratorAction, type ConfiguratorState } from '@/scenes/configurator/configurator.reducer';
import { DEFAULT_CONFIGURATION, CASE_IDS, STRAP_IDS, VIEW_IDS } from '@/content/variants';
import { configuratorImage } from '@/lib/assets/assets';

const run = (actions: ConfiguratorAction[], s: ConfiguratorState = initialState()) => actions.reduce(configuratorReducer, s);
const champ = { caseId: 'champagne', strapId: 'umber', view: 'back' } as const;

describe('parseConfig', () => {
  it('valid', () => expect(parseConfig('?case=champagne&strap=umber&view=back')).toEqual(champ));
  it('missing -> defaults', () => expect(parseConfig('')).toEqual(DEFAULT_CONFIGURATION));
  it('invalid axis falls back only for that axis', () => {
    expect(parseConfig('?case=gold&strap=umber&view=back')).toEqual({ ...champ, caseId: 'obsidian' });
  });
  it('is strict about case (decision: lowercase only)', () => {
    expect(parseConfig('?case=Champagne').caseId).toBe('obsidian');
    expect(parseConfig('?view=BACK').view).toBe('front');
  });
  it('repeated params use the first; extras ignored; injection stays inert', () => {
    expect(parseConfig('?case=titanium&case=champagne&x=1&strap=<script>').caseId).toBe('titanium');
    expect(parseConfig('?strap=<script>alert(1)</script>').strapId).toBe('carbon');
  });
  it('round trips all 12 combinations and each has an image', () => {
    for (const caseId of CASE_IDS) for (const strapId of STRAP_IDS) for (const view of VIEW_IDS) {
      const c = { caseId, strapId, view };
      expect(parseConfig(serializeConfig(c))).toEqual(c);
      expect(configuratorImage(c).url).toContain(`${caseId}-${strapId}-${view}`);
    }
  });
  it('share url keeps chapter hash', () => {
    expect(shareUrl(champ, { origin: 'https://x.test', pathname: '/' })).toBe('https://x.test/?case=champagne&strap=umber&view=back#make-time-yours');
    expect(hasConfigParams('?view=back')).toBe(true);
    expect(hasConfigParams('?foo=1')).toBe(false);
  });
});

describe('configuratorReducer', () => {
  it('selecting a different option goes pending; same option is a no-op', () => {
    const s = run([{ type: 'select-case', caseId: 'titanium' }]);
    expect(s.status).toBe('pending');
    expect(s.shown.caseId).toBe('obsidian');
    expect(s.touched).toBe(true);
    expect(run([{ type: 'select-case', caseId: 'obsidian' }])).toEqual(initialState());
  });
  it('loaded swaps the shown image and announces', () => {
    const s = run([{ type: 'select-strap', strapId: 'umber' }, { type: 'loaded', config: { ...DEFAULT_CONFIGURATION, strapId: 'umber' } }]);
    expect(s.shown.strapId).toBe('umber');
    expect(s.status).toBe('ready');
    expect(s.announcement).toBe('Showing obsidian case, umber strap, front view');
  });
  it('ignores stale loads and stale failures', () => {
    const s = run([{ type: 'select-case', caseId: 'titanium' }, { type: 'select-case', caseId: 'champagne' }]);
    const a = configuratorReducer(s, { type: 'loaded', config: { ...DEFAULT_CONFIGURATION, caseId: 'titanium' } });
    expect(a).toBe(s);
    const b = configuratorReducer(s, { type: 'failed', config: { ...DEFAULT_CONFIGURATION, caseId: 'titanium' } });
    expect(b).toBe(s);
  });
  it('first failure keeps selection and shows error; retry goes pending', () => {
    const want = { ...DEFAULT_CONFIGURATION, caseId: 'titanium' } as const;
    const e = run([{ type: 'select-case', caseId: 'titanium' }, { type: 'failed', config: want }]);
    expect(e.status).toBe('error');
    expect(e.selected.caseId).toBe('titanium');
    expect(e.shown.caseId).toBe('obsidian');
    expect(configuratorReducer(e, { type: 'retry' }).status).toBe('pending');
  });
  it('second failure reverts the controls to what is shown', () => {
    const want = { ...DEFAULT_CONFIGURATION, caseId: 'titanium' } as const;
    const s = run([{ type: 'select-case', caseId: 'titanium' }, { type: 'failed', config: want }, { type: 'retry' }, { type: 'failed', config: want }]);
    expect(s.selected.caseId).toBe('obsidian');
    expect(s.status).toBe('ready');
  });
  it('retry outside error is a no-op', () => {
    const s = initialState();
    expect(configuratorReducer(s, { type: 'retry' })).toBe(s);
  });
  it('reset: no-op at defaults, otherwise returns to defaults and announces', () => {
    const s0 = initialState();
    expect(configuratorReducer(s0, { type: 'reset' })).toBe(s0);
    const s = run([{ type: 'hydrate', config: champ }, { type: 'reset' }]);
    expect(same(s.selected, DEFAULT_CONFIGURATION)).toBe(true);
    expect(s.announcement).toBe('Configuration reset');
    expect(s.status).toBe('pending'); // shown is still champagne until the default decodes
  });
  it('hydrate sets selected and shown together without announcing or marking touched', () => {
    const s = run([{ type: 'hydrate', config: champ }]);
    expect(s.shown).toEqual(champ);
    expect(s.touched).toBe(false);
    expect(s.announcement).toBe('');
  });
  it('select view / announce / unknown action', () => {
    expect(run([{ type: 'select-view', view: 'back' }]).selected.view).toBe('back');
    expect(run([{ type: 'announce', text: 'Link copied' }]).announcement).toBe('Link copied');
    expect(configuratorReducer(initialState(), { type: 'nope' } as unknown as ConfiguratorAction)).toEqual(initialState());
  });
  it('describe formats', () => expect(describeConfig(champ)).toBe('Showing champagne case, umber strap, back view'));
});
