'use client';
import { useEffect, useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { configuratorImage, inspectionImage } from '@/lib/assets/assets';
import { CASE_IDS, CASE_SWATCH, DEFAULT_CONFIGURATION, STRAP_IDS, STRAP_SWATCH, VIEW_IDS, caseLabel, strapLabel, viewLabel } from '@/content/variants';
import type { Configuration } from '@/content/variants';
import { useExperience } from '@/providers/ExperienceProvider';
import { SegmentedControl } from './SegmentedControl';
import { preloadPlate, useConfigurator } from './useConfigurator';
import { same } from './configurator.reducer';

export function ConfiguratorScene() {
  const { state, act, prefetch, copyLink, linkFallback } = useConfigurator();
  const { canInspect3D, hydrated, saveData } = useExperience();
  const { selected, shown, status } = state;
  const [prev, setPrev] = useState<string | null>(null);
  const [inspect, setInspect] = useState(false);
  const [plate, setPlate] = useState<{ url: string; state: 'ready' | 'error' } | null>(null);
  const detail = inspectionImage(shown);
  const detailState = !inspect ? 'off' : plate?.url === detail.url ? plate.state : 'loading';
  const closeUp = detailState === 'ready' && !state.shownBroken;
  const lastShown = useRef(configuratorImage(shown).url);
  const field = useRef<HTMLInputElement>(null);
  const print = useRef<HTMLImageElement>(null);

  const shownAsset = configuratorImage(shown);
  useEffect(() => {
    const img = print.current;
    if (img?.complete && img.naturalWidth === 0) act({ type: 'broken-shown', config: shown });
  }, [act, shown]);
  useEffect(() => {
    if (!inspect || state.shownBroken) return;
    let live = true;
    void preloadPlate(detail.url).then(
      () => { if (live) setPlate({ url: detail.url, state: 'ready' }); },
      () => { if (live) setPlate({ url: detail.url, state: 'error' }); },
    );
    return () => { live = false; };
  }, [inspect, detail.url, state.shownBroken]);

  // Keep the previous image underneath while the new one fades in (CSS only).
  useEffect(() => {
    if (lastShown.current !== shownAsset.url) {
      setPrev(lastShown.current);
      lastShown.current = shownAsset.url;
      const t = window.setTimeout(() => setPrev(null), 320);
      return () => clearTimeout(t);
    }
  }, [shownAsset.url]);
  useEffect(() => {
    if (linkFallback) field.current?.select();
  }, [linkFallback]);

  const altFor = (c: Configuration) => COPY.configurator.alt(caseLabel(c.caseId).toLowerCase(), strapLabel(c.strapId).toLowerCase(), viewLabel(c.view).toLowerCase());
  const isDefault = same(selected, DEFAULT_CONFIGURATION);
  const hint = (patch: Partial<Configuration>) => () => { if (!saveData) prefetch({ ...selected, ...patch }); };

  return (
    <section id="make-time-yours" className="configurator chapter" aria-labelledby="config-title">
      <div className="configurator__inner">
        <div className="configurator__viewer">
          <figure className="viewer" data-status={status} data-inspection={detailState} data-broken={state.shownBroken}
            aria-busy={status === 'pending' || detailState === 'loading'}>
            <div className="viewer__frame">
              {prev && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="viewer__img viewer__img--prev" src={prev} width={900} height={1080} alt="" aria-hidden="true" />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {!state.shownBroken && <img ref={print} key={shownAsset.url} className="viewer__img" src={shownAsset.url} width={900} height={1080} alt={altFor(shown)} data-scale-policy="open" loading="lazy" decoding="async"
                aria-hidden={closeUp || undefined}
                onError={() => { act({ type: 'broken-shown', config: shown }); }} />}
              {closeUp && (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={detail.url} className="viewer__detail" src={detail.url} width={900} height={1080}
                  alt={`Close-up of the ${altFor(shown)}`}
                  onError={() => setPlate({ url: detail.url, state: 'error' })} />
              )}
              <span className="viewer__thread" aria-hidden="true" />
            </div>
            {hydrated && (
              <figcaption className="viewer__caption">
                <span>{caseLabel(shown.caseId)} <span className="viewer__view">{viewLabel(shown.view)}</span></span>
                <button type="button" className="viewer__inspect" aria-pressed={inspect}
                  disabled={state.shownBroken} onClick={() => setInspect(!inspect)}>
                  {inspect ? 'Show full watch' : 'Inspect finish'}
                </button>
                <span aria-live="polite" className="viewer__detail-status">
                  {detailState === 'loading' && 'Loading finish detail…'}
                  {detailState === 'error' && 'Detail unavailable. Full watch shown.'}
                </span>
              </figcaption>
            )}
            {status === 'error' && (
              <div className="viewer__error" role="alert">
                {COPY.configurator.loadError}{' '}
                <button type="button" className="link-btn" onClick={() => act({ type: 'retry' })}>{COPY.configurator.retry}</button>
              </div>
            )}
          </figure>
        </div>

        <div className="configurator__panel">
          <p className="eyebrow">{COPY.configurator.overline}</p>
          <h2 id="config-title" className="display">{COPY.configurator.title}</h2>
          <p className="configurator__lede">{COPY.configurator.lede}</p>

          <p className="configurator__lede configurator__nojs">Interactive configurator requires JavaScript.</p>
          <SegmentedControl
            name="case"
            legend={COPY.configurator.groups.case}
            value={selected.caseId}
            onChange={(v) => act({ type: 'select-case', caseId: v })}
            onHint={(v) => hint({ caseId: v })()}
            options={CASE_IDS.map((id) => ({ id, label: caseLabel(id), description: COPY.configurator.cases[id].description, swatch: CASE_SWATCH[id] }))}
          />
          <SegmentedControl
            name="strap"
            legend={COPY.configurator.groups.strap}
            value={selected.strapId}
            onChange={(v) => act({ type: 'select-strap', strapId: v })}
            onHint={(v) => hint({ strapId: v })()}
            options={STRAP_IDS.map((id) => ({ id, label: strapLabel(id), description: COPY.configurator.straps[id].description, swatch: STRAP_SWATCH[id] }))}
          />
          <SegmentedControl
            name="view"
            legend={COPY.configurator.groups.view}
            value={selected.view}
            onChange={(v) => act({ type: 'select-view', view: v })}
            onHint={(v) => hint({ view: v })()}
            options={VIEW_IDS.map((id) => ({ id, label: viewLabel(id) }))}
          />

          <div className="configurator__summary">
            <h3>{COPY.configurator.summary}</h3>
            <p>
              <strong>{caseLabel(selected.caseId)}</strong> · {COPY.configurator.cases[selected.caseId].description}
              <br />
              <strong>{strapLabel(selected.strapId)}</strong> · {COPY.configurator.straps[selected.strapId].description}
              <br />
              {viewLabel(selected.view)} view
            </p>
            <ul>
              {COPY.configurator.specs.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>

          <div className="configurator__actions">
            <button type="button" className="btn" onClick={() => act({ type: 'reset' })} disabled={isDefault && status === 'ready'}>
              {COPY.configurator.reset}
            </button>
            <button type="button" className="btn btn--primary" onClick={copyLink}>
              {COPY.configurator.copy}
            </button>
            {canInspect3D && <button type="button" className="btn">{COPY.configurator.inspect3d}</button>}
          </div>

          {linkFallback && (
            <label className="configurator__manual">
              <span>{COPY.configurator.manual}</span>
              <input ref={field} readOnly value={linkFallback} onFocus={(e) => e.currentTarget.select()} />
            </label>
          )}
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{state.announcement}</p>
        </div>
      </div>
    </section>
  );
}
