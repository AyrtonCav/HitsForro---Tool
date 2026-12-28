import type { ReactNode } from 'react';

interface Props {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Grupo de controles — o `.grp` do cartão / `.card` do selo. */
export function Panel({ title, action, children, className = '' }: Props) {
  return (
    <section
      className={`mb-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3.5 ${className}`}
    >
      <h2 className="mb-2.5 flex items-center justify-between text-[12px] uppercase tracking-[0.06em] text-[var(--mut)]">
        <span>{title}</span>
        {action}
      </h2>
      {children}
    </section>
  );
}
