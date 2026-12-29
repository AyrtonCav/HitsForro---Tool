import { useState, type CSSProperties } from 'react';

interface Props {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** Valor de design: quando o atual sai dele, o número fica em barro. */
  fallback?: number;
  disabled?: boolean;
  hint?: string;
  onChange: (value: number) => void;
}

/**
 * `.slider-row` do DS. O preenchimento do trilho depende de `--pct`, que no
 * documento é calculado por JS e aqui vai no `style` — sem isso todo slider
 * aparece meio preenchido (SPEC-04 §4.1.3).
 *
 * O valor é "sempre visível e editável": arrastar não alcança 1080 de 700–1080
 * com dedo, então o número ao lado do rótulo é um campo — digita-se o valor
 * exato e ele é preso à faixa no `blur`.
 */
export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  unit = '',
  fallback,
  disabled = false,
  hint,
  onChange,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const span = max - min;
  const pct = span === 0 ? 0 : ((value - min) / span) * 100;
  const offDefault = fallback !== undefined && value !== fallback;

  const commit = () => {
    if (draft === null) return;
    const parsed = Number(draft.replace(',', '.'));
    setDraft(null);
    if (!Number.isFinite(parsed)) return;
    const snapped = Number((Math.round(parsed / step) * step).toFixed(4));
    onChange(Math.min(max, Math.max(min, snapped)));
  };

  return (
    <div className={`slider-row${disabled ? ' is-off' : ''}`}>
      <div className="slider-top">
        <label className="sl" htmlFor={id}>
          {label}
        </label>
        <span
          className={`slider-val${disabled ? ' is-disabled' : ''}`}
          style={offDefault ? { color: 'var(--brand)' } : undefined}
        >
          <input
            className="v"
            type="number"
            inputMode="decimal"
            min={min}
            max={max}
            step={step}
            value={draft ?? String(value)}
            disabled={disabled}
            aria-label={`${label} (valor)`}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
          />
          {unit && <span className="u">{unit}</span>}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        className={disabled ? 'disabled' : undefined}
        style={{ '--pct': `${pct}%` } as CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}
