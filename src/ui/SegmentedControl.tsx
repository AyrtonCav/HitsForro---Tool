interface Option<T extends string> {
  value: T;
  label: string;
  /** Nome completo para leitor de tela, quando o rótulo é abreviado. */
  ariaLabel?: string;
}

interface Props<T extends string> {
  label: string;
  value: T;
  options: readonly Option<T>[];
  /** Fonte mono para valores numéricos (versão 01/02). */
  monoed?: boolean;
  disabled?: boolean;
  onChange: (value: T) => void;
}

/**
 * `.segmented` do DS: 2 opções (versão, estado) ou 3 (estilo do selo).
 * O ativo sobe de plano, não ganha cor.
 */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  monoed = false,
  disabled = false,
  onChange,
}: Props<T>) {
  return (
    <div
      className={`segmented${monoed ? ' monoed' : ''}`}
      role="group"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-label={option.ariaLabel}
          aria-pressed={option.value === value}
          disabled={disabled}
          className={option.value === value ? 'active' : undefined}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
