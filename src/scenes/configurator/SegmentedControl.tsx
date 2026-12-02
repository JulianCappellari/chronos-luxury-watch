'use client';

interface Option<T extends string> {
  id: T;
  label: string;
  description?: string;
  swatch?: string;
}

interface Props<T extends string> {
  name: string;
  legend: string;
  value: T;
  options: Option<T>[];
  onChange: (v: T) => void;
  onHint?: (v: T) => void;
}

/** Native radio group (arrow keys, grouping and AT semantics for free). Swatch always accompanies the name. */
export function SegmentedControl<T extends string>({ name, legend, value, options, onChange, onHint }: Props<T>) {
  return (
    <fieldset className="segmented">
      <legend>{legend}</legend>
      <div className="segmented__options">
        {options.map((o) => (
          <label key={o.id} className="segmented__option" onPointerEnter={() => onHint?.(o.id)}>
            <input
              type="radio"
              name={name}
              value={o.id}
              checked={value === o.id}
              onChange={() => onChange(o.id)}
              onFocus={() => onHint?.(o.id)}
            />
            <span className="segmented__face">
              {o.swatch && <span className="segmented__swatch" style={{ background: o.swatch }} aria-hidden="true" />}
              <span className="segmented__text">
                <span className="segmented__label">{o.label}</span>
                {o.description && <span className="segmented__desc">{o.description}</span>}
              </span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
