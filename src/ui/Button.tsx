import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'destructive' | 'ghost';

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: Variant;
  /** Ocupa a largura toda. */
  block?: boolean;
  /** Contorno em vez de preenchimento (só destrutivo tem essa variante). */
  outline?: boolean;
  loading?: boolean;
  children: ReactNode;
}

/**
 * `.btn` do DS: 44 de altura, raio 12, uma única ação em barro por tela.
 * A ação primária da barra inferior é outra classe (`.btn-primary`, 48) e mora
 * em `ActionBar`.
 */
export function Button({
  variant = 'primary',
  block = false,
  outline = false,
  loading = false,
  disabled = false,
  className = '',
  children,
  ...rest
}: Props) {
  const classes = [
    'btn',
    variant,
    outline ? 'outline' : '',
    block ? 'block' : '',
    loading ? 'is-loading' : '',
    disabled ? 'is-disabled' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type="button" className={classes} disabled={disabled} {...rest}>
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}
