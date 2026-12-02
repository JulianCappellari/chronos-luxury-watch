'use client';
import { useEffect, useRef, useState } from 'react';
import { CHAPTERS } from '@/content/chapters';
import { COPY } from '@/content/copy';
import { useExperience } from '@/providers/ExperienceProvider';
import { goToChapter } from '@/lib/navigation';
import { MotionToggle } from './MotionToggle';
import { useChapterNavigation } from './useChapterNavigation';

export function Header() {
  const { activeChapter, reducedMotion } = useExperience();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useChapterNavigation();

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const go = (anchor: string) => {
    setOpen(false);
    goToChapter(anchor, { smooth: !reducedMotion, push: true });
  };
  const onNav = (e: React.MouseEvent, anchor: string) => {
    e.preventDefault();
    go(anchor);
  };
  const active = CHAPTERS.find((c) => c.id === activeChapter);

  return (
    <header className="site-header">
      <a className="site-header__brand" href="#the-origin" onClick={(e) => onNav(e, 'the-origin')} aria-label={COPY.nav.home}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/chronos/product/chronos-wordmark.svg" alt="CHRONOS" width={175} height={38} />
      </a>

      <nav className="chapter-index" aria-label={COPY.nav.label}>
        <ol>
          {CHAPTERS.map((c) => (
            <li key={c.id}>
              <a
                href={`#${c.anchor}`}
                aria-current={c.id === activeChapter ? 'true' : undefined}
                aria-label={`${c.index}. ${c.name}`}
                onClick={(e) => onNav(e, c.anchor)}
              >
                <span className="chapter-index__tick" aria-hidden="true" />
                <span className="chapter-index__name">{c.short}</span>
              </a>
            </li>
          ))}
        </ol>
        <span className="chapter-index__current" aria-hidden="true">{active?.name}</span>
      </nav>

      <div className="site-header__tools">
        <MotionToggle />
        <button ref={opener} type="button" className="chapters-btn" onClick={() => setOpen(true)} aria-haspopup="dialog">
          {COPY.nav.chapters}
        </button>
      </div>

      <dialog
        ref={dialog}
        className="chapter-dialog"
        aria-label={COPY.nav.chapters}
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
        onClick={(e) => e.target === dialog.current && setOpen(false)}
      >
        <div className="chapter-dialog__inner">
          <button type="button" className="chapter-dialog__close" onClick={() => setOpen(false)}>
            {COPY.nav.close}
          </button>
          <ol>
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <a href={`#${c.anchor}`} aria-current={c.id === activeChapter ? 'true' : undefined} onClick={(e) => onNav(e, c.anchor)}>
                  <span>{String(c.index).padStart(2, '0')}</span> {c.name}
                </a>
              </li>
            ))}
          </ol>
          <div className="chapter-dialog__motion">
            <MotionToggle />
          </div>
        </div>
      </dialog>
    </header>
  );
}
