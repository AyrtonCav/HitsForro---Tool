import type { ReactNode } from 'react';

/** Rótulo pequeno acima de um campo sem caixa (só o fio embaixo). */
export function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}
