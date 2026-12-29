import type { ReactNode } from 'react';
import { Icon } from './Icon';

/** `.actionbar`: fixa, com o modificador à esquerda e a ação ocupando o resto. */
export function ActionBar({ children }: { children: ReactNode }) {
  return <div className="actionbar">{children}</div>;
}

/**
 * `.quality`: a resolução é modificador, não ação — fica à esquerda, em mono,
 * com o valor atual sempre visível.
 */
export function QualityButton({
  quality,
  onOpen,
  open = false,
  disabled = false,
}: {
  quality: number;
  onOpen: () => void;
  open?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="quality"
      aria-expanded={open}
      disabled={disabled}
      onClick={onOpen}
    >
      {quality}× <Icon name="chevronDown" />
    </button>
  );
}

interface BarButtonProps {
  children: ReactNode;
  /** `primary` é a única ação em barro da tela; `secondary` é a saída. */
  variant?: 'primary' | 'secondary';
  loading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

/** `.btn-primary` / `.btn-secondary-bar`: os botões de 48 da barra inferior. */
export function BarButton({
  children,
  variant = 'primary',
  loading = false,
  disabled = false,
  onClick,
}: BarButtonProps) {
  const className =
    variant === 'primary'
      ? `btn-primary${loading ? ' loading' : ''}${disabled && !loading ? ' disabled' : ''}`
      : 'btn-secondary-bar';

  return (
    <button type="button" className={className} disabled={disabled} onClick={onClick}>
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
