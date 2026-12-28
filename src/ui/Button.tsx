import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

const base =
  'inline-flex items-center justify-center font-semibold rounded-xl border transition-colors disabled:opacity-45 disabled:cursor-not-allowed';

const variants: Record<Variant, string> = {
  primary: 'bg-[var(--acc)] text-[var(--accink)] border-[var(--acc)]',
  secondary: 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]',
  ghost: 'bg-transparent text-[var(--acc)] border-transparent font-normal',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export function Button({ variant = 'secondary', className = '', children, ...rest }: Props) {
  return (
    <button type="button" className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
