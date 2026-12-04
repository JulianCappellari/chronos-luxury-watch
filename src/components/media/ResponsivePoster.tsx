import { asset } from '@/lib/assets/assets';

interface Props {
  /** Desktop/landscape asset key. */
  src: string;
  /** Portrait asset key used below 768px. */
  mobileSrc?: string;
  mobileCompact?: string;
  alt: string;
  priority?: boolean;
  className?: string;
  /** macro: ADR-16 limit 1.5x; open: 1.6x. Used by the scale audit test. */
  scalePolicy?: 'macro' | 'open';
  sizes?: string;
  style?: React.CSSProperties;
  decorative?: boolean;
}

/** Server-renderable <picture> with explicit dimensions (no CLS) and focal-point object-position. */
export function ResponsivePoster({ src, mobileSrc, mobileCompact, alt, priority, className, scalePolicy = 'open', sizes, style, decorative }: Props) {
  const d = asset(src);
  const m = mobileSrc ? asset(mobileSrc) : undefined;
  const pos = `${(d.focalPoint[0] * 100).toFixed(1)}% ${(d.focalPoint[1] * 100).toFixed(1)}%`;
  const compact = mobileCompact ? asset(mobileCompact) : undefined;
  const mpos = m ? `${(m.focalPoint[0] * 100).toFixed(1)}% ${(m.focalPoint[1] * 100).toFixed(1)}%` : pos;
  return (
    <picture>
      {m && <source media="(max-width: 767px)" srcSet={compact ? `${compact.url} ${compact.width}w, ${m.url} ${m.width}w` : m.url} width={m.width} height={m.height} sizes={compact ? "100vw" : sizes} />}
      <img
        src={d.url}
        width={d.width}
        height={d.height}
        alt={decorative ? '' : alt}
        aria-hidden={decorative || undefined}
        className={className}
        data-scale-policy={scalePolicy}
        data-pos={pos}
        data-pos-mobile={mpos}
        style={{ objectPosition: pos, ...style }}
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
      />
    </picture>
  );
}
