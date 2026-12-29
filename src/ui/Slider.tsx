interface Props {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /** Valor de design — desenha a marca no trilho e o "padrão" quando se sai dele. */
  fallback?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/**
 * Ajuste fino: valor em cima, trilho com a marca do padrão e passo de ±1 no
 * `step`, com a mesma conta do original: `min(max, max(min, value + step*dir))`.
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
  onChange,
}: Props) {
  const bump = (dir: number) => {
    const s = step || 1;
    onChange(Math.min(max, Math.max(min, value + s * dir)));
  };
  const pct = fallback === undefined ? 0 : ((fallback - min) / (max - min)) * 100;
  // "900 px" tem espaço; "1.5%" não. O sufixo é o mesmo nos dois lugares.
  const u = unit === 'px' ? ' px' : unit;

  return (
    <div className={disabled ? 'sl is-off' : 'sl'}>
      <div className="sl-top">
        <label htmlFor={id}>{label}</label>
        <span className="sl-val">
          {value}
          {u}
          {fallback !== undefined && value !== fallback && (
            <em>
              padrão {fallback}
              {u}
            </em>
          )}
        </span>
      </div>
      <div className="sl-rail">
        <button
          type="button"
          className="sl-step"
          aria-label={`Diminuir ${label}`}
          disabled={disabled}
          onClick={() => bump(-1)}
        >
          −
        </button>
        <div className="sl-track">
          <input
            id={id}
            type="range"
            min={min}
            max={max}
            step={step}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          {fallback !== undefined && (
            <span
              className="sl-tick"
              aria-hidden="true"
              style={{ left: `calc(9px + (100% - 18px) * ${pct / 100})` }}
            />
          )}
        </div>
        <button
          type="button"
          className="sl-step"
          aria-label={`Aumentar ${label}`}
          disabled={disabled}
          onClick={() => bump(1)}
        >
          +
        </button>
      </div>
    </div>
  );
}
