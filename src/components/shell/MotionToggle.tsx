'use client';
import { useExperience } from '@/providers/ExperienceProvider';
import { COPY } from '@/content/copy';

export function MotionToggle() {
  const { reducedMotion, motionSource, systemReducedMotion, setMotionPref } = useExperience();
  const locked = systemReducedMotion; // OS preference always wins
  return (
    <div className="motion-toggle" role="group" aria-label={COPY.motion.label}>
      <span className="motion-toggle__label" aria-hidden="true">{COPY.motion.label}</span>
      <button type="button" aria-pressed={!reducedMotion} disabled={locked} onClick={() => setMotionPref('full')}>
        {COPY.motion.full}
      </button>
      <button type="button" aria-pressed={reducedMotion} disabled={locked} onClick={() => setMotionPref('reduced')}>
        {COPY.motion.reduced}
      </button>
      {locked && motionSource === 'system' && <span className="sr-only">{COPY.motion.systemNote}</span>}
    </div>
  );
}
