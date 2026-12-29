import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface Props {
  /** Título de tela de nível 1. */
  title?: string;
  /** Contexto da tela empilhada: "Acervo" acima do detalhe. */
  context?: string;
  onBack?: () => void;
  right?: ReactNode;
}

/**
 * `.topbar`: navegação à esquerda, controles à direita. A área segura do topo
 * é dela — não existe barra de status falsa no app.
 */
export function TopBar({ title, context, onBack, right }: Props) {
  return (
    <header className="topbar">
      <div className="left">
        {onBack && (
          <button type="button" className="iconbtn" aria-label="Voltar" onClick={onBack}>
            <Icon name="arrowLeft" />
          </button>
        )}
        {title && <h1>{title}</h1>}
        {!title && context && <span className="kicker2">{context}</span>}
      </div>
      {right && <div className="right">{right}</div>}
    </header>
  );
}
