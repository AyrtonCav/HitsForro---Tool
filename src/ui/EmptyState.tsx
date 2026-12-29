import type { ReactNode } from 'react';

interface Props {
  title: string;
  text: string;
  /** A saída: uma ação só, sempre a mesma do botão flutuante. */
  action?: ReactNode;
}

/** `.empty`: marca de corte, título, uma frase e uma saída. Sem ilustração. */
export function EmptyState({ title, text, action }: Props) {
  return (
    <div className="empty">
      <span className="mark" aria-hidden="true" />
      <h4>{title}</h4>
      <p>{text}</p>
      {action}
    </div>
  );
}
