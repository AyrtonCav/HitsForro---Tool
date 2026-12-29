import type { ReactNode } from 'react';

/**
 * `.sechead`: caixa de frase em 11,5 terciária. Nunca caixa alta foi o ruído
 * do layout anterior; aqui é só o título e, opcionalmente, uma medida em mono.
 */
export function SectionHead({ title, meta }: { title: string; meta?: ReactNode }) {
  return (
    <div className="sechead">
      <span className="t">{title}</span>
      {meta && <span className="m">{meta}</span>}
    </div>
  );
}

/** `.section-label`: o cabeçalho das telas empilhadas (Ajustes, Ideia). */
export function SectionLabel({ title, meta }: { title: string; meta?: ReactNode }) {
  return (
    <div className="section-label">
      <span>{title}</span>
      {meta && <span className="mono">{meta}</span>}
    </div>
  );
}
