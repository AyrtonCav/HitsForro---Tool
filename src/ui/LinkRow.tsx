import { Icon } from './Icon';

interface Props {
  url: string | null;
  /** Quando o link também é editável, a ação aparece à direita. */
  onEdit?: () => void;
  editLabel?: string;
}

function split(url: string): { host: string; path: string } {
  try {
    const parsed = new URL(url);
    return {
      host: parsed.hostname.replace(/^www\./, ''),
      path: `${parsed.pathname}${parsed.search}`.replace(/\/$/, ''),
    };
  } catch {
    return { host: url, path: '' };
  }
}

/** `.linkrow`: domínio em texto, caminho em mono. Tocar abre a origem. */
export function LinkRow({ url, onEdit, editLabel = 'Trocar' }: Props) {
  const parts = url ? split(url) : null;

  return (
    <div className="linkrow">
      {parts ? (
        <>
          <a className="dom" href={url!} target="_blank" rel="noreferrer">
            {parts.host}
            {parts.path && <span className="path">{parts.path}</span>}
          </a>
          <Icon name="external" />
        </>
      ) : (
        <span className="dom" style={{ color: 'var(--ink3)' }}>
          Sem link de origem
        </span>
      )}
      {onEdit && (
        <button type="button" className="mini-btn" onClick={onEdit}>
          {parts ? editLabel : 'Adicionar'}
        </button>
      )}
    </div>
  );
}
