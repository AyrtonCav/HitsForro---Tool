import type { ReactNode } from 'react';

/** Barra do topo: navegação à esquerda, o controle do estúdio à direita. */
export function AppBar({ nav, right }: { nav: ReactNode; right?: ReactNode }) {
  return (
    <header className="appbar">
      <div className="appbar-nav">{nav}</div>
      {right && <div className="appbar-right">{right}</div>}
    </header>
  );
}
