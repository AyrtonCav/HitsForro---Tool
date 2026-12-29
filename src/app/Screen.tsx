import type { ReactNode } from 'react';

interface Props {
  bar: ReactNode;
  /** Prévia (com o readout). Sem palco, a gaveta ocupa a tela toda. */
  stage?: ReactNode;
  tabs?: ReactNode;
  /** Faixa do último PNG exportado, logo acima da ação. */
  after?: ReactNode;
  actions?: ReactNode;
  panelId?: string;
  children: ReactNode;
}

/**
 * A estrutura da Prancheta, uma vez só para as duas telas:
 * barra · palco · gaveta (abas, corpo rolável, ação).
 */
export function Screen({ bar, stage, tabs, after, actions, panelId, children }: Props) {
  return (
    <div className="screen">
      {bar}
      {stage && <div className="screen-stage">{stage}</div>}
      {tabs || actions ? (
        <div className="screen-drawer">
          {tabs}
          <div
            className="screen-body"
            id={panelId}
            role={panelId ? 'tabpanel' : undefined}
            aria-label={panelId ? 'Conteúdo da aba' : undefined}
          >
            {children}
          </div>
          {after}
          {actions && <div className="screen-actions">{actions}</div>}
        </div>
      ) : (
        <div className="screen-body">{children}</div>
      )}
    </div>
  );
}
