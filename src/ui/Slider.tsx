interface Props {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}

/**
 * Slider com botões de passo — o `.sl` do original. O passo usa a mesma conta
 * do arquivo congelado: `min(max, max(min, value + step * dir))`.
 */
export function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  unit = '',
  disabled = false,
  onChange,
}: Props) {
  const bump = (dir: number) => {
    const s = step || 1;
    onChange(Math.min(max, Math.max(min, value + s * dir)));
  };
  return (
    <div className={`mb-2 ${disabled ? 'opacity-45' : ''}`}>
      <div className="flex items-baseline justify-between gap-2 text-sm text-[var(--mut)]">
        <label htmlFor={id} className="min-w-0 flex-1">
          {label}
        </label>
        <output htmlFor={id} className="flex-none font-semibold text-[var(--ink)] tabular-nums">
          {value}
          {unit}
        </output>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={`Diminuir ${label}`}
          disabled={disabled}
          onClick={() => bump(-1)}
          className="size-10 flex-none rounded-full border border-[var(--line)] bg-[var(--bg)] text-[22px] leading-none text-[var(--ink)] disabled:opacity-45"
        >
          −
        </button>
        <input
          id={id}
          type="range"
          className="h-11 min-w-0 flex-1 accent-[var(--acc)]"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(+e.target.value)}
        />
        <button
          type="button"
          aria-label={`Aumentar ${label}`}
          disabled={disabled}
          onClick={() => bump(1)}
          className="size-10 flex-none rounded-full border border-[var(--line)] bg-[var(--bg)] text-[22px] leading-none text-[var(--ink)] disabled:opacity-45"
        >
          +
        </button>
      </div>
    </div>
  );
}
