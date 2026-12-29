import { useMemo, type ReactNode } from 'react';
import type { IdeaRecord } from '../../storage/migrate';
import { Screen } from '../../app/Screen';
import { AppBar } from '../../ui/AppBar';
import { TextChoice } from '../../ui/TextChoice';
import { toast } from '../../ui/Toast';
import { countNeverUsed, FILTER_OPTIONS, filterIdeas, formatLabel, hostOf, todayIso, useLabel } from './model';
import { useIdeas } from './useIdeas';
import { useThumb } from './useThumb';

/** Acervo: contagem, filtros, busca e a lista com a ação rápida de uso. */
export function IdeaList({ nav }: { nav: ReactNode }) {
  const ideas = useIdeas((s) => s.ideas);
  const loaded = useIdeas((s) => s.loaded);
  const filter = useIdeas((s) => s.filter);
  const query = useIdeas((s) => s.query);
  const setFilter = useIdeas((s) => s.setFilter);
  const setQuery = useIdeas((s) => s.setQuery);
  const setView = useIdeas((s) => s.setView);
  const addUse = useIdeas((s) => s.addUse);

  const visible = useMemo(() => filterIdeas(ideas, filter, query), [ideas, filter, query]);
  const never = countNeverUsed(ideas);

  const quickUse = async (idea: IdeaRecord) => {
    await addUse(idea.id, { date: todayIso() });
    toast('Uso registrado hoje.');
  };

  return (
    <Screen
      bar={<AppBar nav={nav} />}
      stage={
        <div className="acervo-top">
          <p className="acervo-count">
            <strong>{never}</strong>{' '}
            {never === 1 ? 'nunca usada' : 'nunca usadas'}
          </p>
          <div className="acervo-filters">
            <TextChoice label="Filtro" value={filter} options={FILTER_OPTIONS} onChange={setFilter} />
          </div>
          <input
            className="acervo-search"
            type="search"
            aria-label="Buscar na legenda"
            placeholder="Buscar na legenda"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      }
      actions={
        <button type="button" className="btn-primary" onClick={() => setView({ kind: 'new' })}>
          Nova ideia
        </button>
      }
    >
      {loaded && ideas.length === 0 && (
        <p className="empty">
          Nenhuma ideia ainda. Toque em <strong>Nova ideia</strong> e cole a legenda ou o link do
          vídeo — um dos dois basta.
        </p>
      )}

      {loaded && ideas.length > 0 && visible.length === 0 && (
        <p className="empty">
          {query.trim() ? 'Nada com essa busca.' : 'Nada com esse filtro.'}
        </p>
      )}

      {visible.length > 0 && (
        <ul className="idea-list">
          {visible.map((idea) => (
            <IdeaRow
              key={idea.id}
              idea={idea}
              onOpen={() => setView({ kind: 'detail', id: idea.id })}
              onUse={() => void quickUse(idea)}
            />
          ))}
        </ul>
      )}
    </Screen>
  );
}

function IdeaRow({
  idea,
  onOpen,
  onUse,
}: {
  idea: IdeaRecord;
  onOpen: () => void;
  onUse: () => void;
}) {
  const thumb = useThumb(idea.thumbId);
  const format = formatLabel(idea.format);
  const caption = idea.caption.trim();

  return (
    <li className="idea-row">
      <button type="button" className="idea-open" onClick={onOpen}>
        <span className="idea-thumb">{thumb && <img src={thumb} alt="" loading="lazy" />}</span>
        <span className="idea-body">
          <span className={caption ? 'idea-caption' : 'idea-caption is-url'}>
            {caption || hostOf(idea.sourceUrl ?? '')}
          </span>
          <span className="idea-meta">
            {format && <span className="idea-format">{format}</span>}
            <span>{useLabel(idea)}</span>
          </span>
        </span>
      </button>
      <button type="button" className="idea-use" onClick={onUse} aria-label="Registrar uso hoje">
        Usar hoje
      </button>
    </li>
  );
}
