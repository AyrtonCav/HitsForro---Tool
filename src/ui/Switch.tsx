interface Props {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Linha com rótulo e interruptor — o `.sw` do cartão. */
export function Switch({ id, label, checked, onChange }: Props) {
  return (
    <label
      htmlFor={id}
      className="flex min-h-[46px] cursor-pointer items-center justify-between gap-3 border-t border-[var(--line)] first:border-t-0"
    >
      <span>{label}</span>
      <span className="relative inline-flex">
        <input
          id={id}
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          aria-hidden="true"
          className="block h-[31px] w-[51px] rounded-2xl bg-[var(--line)] transition-colors peer-checked:bg-[var(--acc)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--acc)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[2px] top-[2px] size-[27px] rounded-full bg-white shadow transition-transform peer-checked:translate-x-5"
        />
      </span>
    </label>
  );
}
