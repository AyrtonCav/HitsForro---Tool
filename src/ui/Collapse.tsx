import { Icon } from './Icon';

interface Props {
  title: string;
  /** Quantos valores saíram do padrão. Zero esconde o contador. */
  count?: number;
  open: boolean;
  onToggle: () => void;
  /** "Restaurar" faz parte do cabeçalho quando existe padrão a voltar. */
  onRestore?: () => void;
}

/**
 * `.collapse`: o ajuste fino nasce fechado e o cabeçalho diz quantos valores
 * estão fora do padrão (SPEC-04 §6.1). O título e o chevron abrem; "Restaurar"
 * é uma ação à parte — dois botões não se aninham.
 */
export function Collapse({ title, count = 0, open, onToggle, onRestore }: Props) {
  return (
    <div className="collapse">
      <button
        type="button"
        className="collapse-toggle"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="c-title">{title}</span>
        {count > 0 && (
          <span className="c-count">
            {count} fora do padrão
          </span>
        )}
      </button>
      <span className={`collapse-right${open ? ' open' : ''}`}>
        {onRestore && (
          <button type="button" className="btn ghost" onClick={onRestore}>
            Restaurar
          </button>
        )}
        <button
          type="button"
          className="collapse-chev"
          aria-label={open ? `Fechar ${title}` : `Abrir ${title}`}
          aria-expanded={open}
          onClick={onToggle}
        >
          <Icon name="chevronRight" />
        </button>
      </span>
    </div>
  );
}
