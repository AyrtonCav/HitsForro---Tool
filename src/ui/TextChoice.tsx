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
  onChange: (value: T) => void;
}

/**
 * Escolha de texto com fio embaixo — a mesma linguagem da navegação e das
 * abas, usada para versão, tema, qualidade e fundo do palco.
 */
export function TextChoice<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-label={option.ariaLabel}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
