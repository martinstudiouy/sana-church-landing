import type { ReactNode } from 'react';

export function Slider(props: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  hint?: string;
}) {
  const { label, value, min = 0, max = 1, step = 0.01, onChange, format } = props;
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <label className="slider" title={props.hint}>
      <span className="slider-head">
        <span>{label}</span>
        <span className="slider-val">{format ? format(value) : Math.round(pct) + '%'}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ['--pct' as string]: pct + '%' }}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

export function Toggle(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="toggle">
      <span>
        {props.label}
        {props.hint && <small>{props.hint}</small>}
      </span>
      <input type="checkbox" checked={props.checked} onChange={(e) => props.onChange(e.target.checked)} />
      <i aria-hidden />
    </label>
  );
}

export function Segmented<T extends string | number>(props: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  small?: boolean;
}) {
  return (
    <div className={'seg' + (props.small ? ' seg-sm' : '')} role="radiogroup">
      {props.options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={o.value === props.value}
          className={o.value === props.value ? 'on' : ''}
          onClick={() => props.onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field(props: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <span className="field-label">{props.label}</span>
      {props.children}
    </div>
  );
}

export function ColorRow(props: { colors: string[]; onChange: (colors: string[]) => void }) {
  return (
    <div className="colors">
      {props.colors.map((c, i) => (
        <label key={i} className="swatch" style={{ background: c }} title={c}>
          <input
            type="color"
            value={c}
            onChange={(e) => {
              const next = [...props.colors];
              next[i] = e.target.value;
              props.onChange(next);
            }}
          />
        </label>
      ))}
    </div>
  );
}
