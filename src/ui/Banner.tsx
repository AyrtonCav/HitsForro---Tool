import type { ReactNode } from 'react';

/** `.banner`: nota de uma linha, com ponto de status. Não bloqueia nada. */
export function Banner({ children }: { children: ReactNode }) {
  return (
    <div className="banner">
      <span className="dotstatus" aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}
