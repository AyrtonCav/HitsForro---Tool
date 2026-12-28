interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
}

/** Controle segmentado — o `#seg` do cartão (versões) e a navegação do app. */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={label} className="flex gap-[3px] rounded-xl bg-[var(--c1)] p-[3px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className="flex-1 rounded-[9px] px-1 py-2 text-[15px] font-semibold text-[var(--ink)] aria-pressed:bg-[var(--panel)] aria-pressed:shadow-[0_1px_3px_rgba(0,0,0,.2)]"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
