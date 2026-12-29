import { Icon } from './Icon';

interface Option<T extends string> {
  value: T;
  label: string;
  /** O tamanho em px aparece em cada opção, não só o multiplicador. */
  sub: string;
}

interface Props<T extends string> {
  title: string;
  value: T;
  options: readonly Option<T>[];
  onSelect: (value: T) => void;
  onClose: () => void;
}

/**
 * `.menu-sheet` do DS: action sheet do iOS para escolher a resolução. O valor
 * atual fica marcado com o check em barro; Cancelar é um card à parte.
 */
export function MenuSheet<T extends string>({
  title,
  value,
  options,
  onSelect,
  onClose,
}: Props<T>) {
  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div className="menu-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="menu-card">
          <div className="m-title">{title}</div>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`menu-item${option.value === value ? ' sel' : ''}`}
              aria-pressed={option.value === value}
              onClick={() => onSelect(option.value)}
            >
              <span className="mi-l">
                <span className="mi-t">{option.label}</span>
                <span className="mi-s">{option.sub}</span>
              </span>
              <Icon name="check" />
            </button>
          ))}
        </div>
        <button type="button" className="menu-cancel" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </>
  );
}
