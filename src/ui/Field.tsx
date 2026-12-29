import type { ReactNode } from 'react';

interface Props {
  label: string;
  htmlFor: string;
  /**
   * `field` empilha dentro da tela (fio de 1 px entre campos); `wrap` é a
   * forma das folhas modais, com rótulo menor e sem fio.
   */
  variant?: 'field' | 'wrap';
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
}

/**
 * Campo com rótulo sempre visível acima — placeholder nunca substitui rótulo.
 * A caixa é o `.input`/`.input.multiline` que vem como filho.
 */
export function Field({ label, htmlFor, variant = 'field', hint, error, children }: Props) {
  const wrap = variant === 'wrap';
  return (
    <div className={wrap ? 'fieldwrap' : 'field'}>
      <label className={wrap ? 'flabel' : 'field-label'} htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="err-msg">{error}</span>}
    </div>
  );
}
