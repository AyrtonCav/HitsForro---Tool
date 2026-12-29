interface Props {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Linha com rótulo e interruptor. Monocromático de propósito: a cor é do PNG. */
export function Switch({ id, label, checked, onChange }: Props) {
  return (
    <label className="sw" htmlFor={id}>
      <span>{label}</span>
      <span className="sw-box">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="sw-track" aria-hidden="true" />
      </span>
    </label>
  );
}
