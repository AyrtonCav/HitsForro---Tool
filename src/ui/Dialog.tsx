import { useEffect, type ReactNode } from 'react';

interface Props {
  title: string;
  message: ReactNode;
  /** Nomeia a consequência, não só "Excluir". */
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * `.dialog`: só para decisão destrutiva ou irreversível. Diz o que se perde,
 * a ação destrutiva vem primeiro e Cancelar logo abaixo, perto do polegar.
 */
export function Dialog({ title, message, confirmLabel, onConfirm, onCancel }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <>
      <div className="backdrop" onClick={onCancel} />
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title}>
        <div className="d-body">
          <h2>{title}</h2>
          <p>{message}</p>
        </div>
        <div className="d-actions">
          <button type="button" className="danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className="strong" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>
    </>
  );
}
