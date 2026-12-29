interface Props {
  label: string;
  active?: boolean;
  /** Chip estático (formato dentro da lista): não é botão. */
  statico?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** `.chip` do DS: 34 de altura em pílula; ativo fica em tinta cheia. */
export function Chip({ label, active = false, statico = false, disabled = false, onClick }: Props) {
  if (statico) return <span className="chip static">{label}</span>;

  return (
    <button
      type="button"
      className={`chip${active ? ' active' : ''}${disabled ? ' is-disabled' : ''}`}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      {label}
    </button>
  );
}
