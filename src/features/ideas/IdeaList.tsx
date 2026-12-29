import { useMemo } from 'react';
import type { IdeaRecord } from '../../storage/migrate';
import type { RouteId } from '../../app/routes';
import { TABS } from '../../app/nav';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { EmptyState } from '../../ui/EmptyState';
import { Icon } from '../../ui/Icon';
import { TabBar } from '../../ui/TabBar';
import { TopBar } from '../../ui/TopBar';
import { toast } from '../../ui/Toast';
import {
  FILTER_OPTIONS,
  countNeverUsed,
  filterIdeas,
  formatLabel,
  hostOf,
  todayIso,
  useLabel,
} from './model';
import { useIdeas } from './useIdeas';
import { useThumb } from './useThumb';

/**
 * Acervo (frame 5): a contagem é o herói, "nunca usada" é um ponto de 5 px e a
 * ação rápida de registrar uso é irmã da linha, não filha.
 */
export function IdeaList({
  onNavigate,
  onOpen,
  onNew,
}: {
  onNavigate: (id: RouteId) => void;
  onOpen: (id: string) => void;
  onNew: () => void;
}) {
  const ideas = useIdeas((s) => s.ideas);
  const loaded = useIdeas((s) => s.loaded);
  const filter = useIdeas((s) => s.filter);
  const query = useIdeas((s) => s.query);
  const setFilter = useIdeas((s) => s.setFilter);
  const setQuery = useIdeas((s) => s.setQuery);
  const addUse = useIdeas((s) => s.addUse);

  const visible = useMemo(() => filterIdeas(ideas, filter, query), [ideas, filter, query]);
  const never = countNeverUsed(ideas);

  const quickUse = async (idea: IdeaRecord) => {
    await addUse(idea.id, { date: todayIso() });
    toast('Uso registrado hoje');
  };

  return (
    <>
      <TopBar
        title="Acervo"
        right={
          <button
            type="button"
            className="iconbtn"
            aria-label="Ajustes"
            onClick={() => onNavigate('ajustes')}
          >
            <Icon name="gear" />
          </button>
        }
      />

      <div className="scroll">
        <div className="hero">
          <div className="hero-top acervo-count">
            <span
              className="hero-num"
              style={never === 0 ? { color: 'var(--ink3)' } : undefined}
            >
              {never}
            </span>
            <span className="hero-labels">
              <span className="l1">{never === 1 ? 'nunca usada' : 'nunca usadas'}</span>
              <span className="l2">
                {ideas.length === 0
                  ? 'nenhuma ideia ainda'
                  : `de ${ideas.length} ${ideas.length === 1 ? 'ideia' : 'ideias'}`}
              </span>
            </span>
          </div>
        </div>

        <div className="search">
          <Icon name="search" />
          <input
            type="search"
            aria-label="Buscar na legenda"
            placeholder="Buscar na legenda"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="filters">
          {FILTER_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              active={filter === option.value}
              onClick={() => setFilter(option.value)}
            />
          ))}
        </div>

        <div className="listarea">
          {loaded && ideas.length === 0 && (
            <EmptyState
              title="O acervo está vazio"
              text="Cole o link de um vídeo ou escreva a legenda. É o suficiente para começar."
              action={<Button onClick={onNew}>Nova ideia</Button>}
            />
          )}

          {loaded && ideas.length > 0 && visible.length === 0 && (
            <EmptyState
              title={query.trim() ? 'Nada com essa busca' : 'Nada com esse filtro'}
              text={
                query.trim()
                  ? 'A busca olha a legenda e o link. Tente outra palavra.'
                  : 'Essa ideia já voltou para o acervo ou ainda não saiu dele.'
              }
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setQuery('');
                    setFilter('todas');
                  }}
                >
                  Ver todas
                </Button>
              }
            />
          )}

          {visible.length > 0 && (
            <ul className="item-list">
              {visible.map((idea) => (
                <IdeaRow
                  key={idea.id}
                  idea={idea}
                  onOpen={() => onOpen(idea.id)}
                  onUse={() => void quickUse(idea)}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="spacer-lg" />
      </div>

      <button type="button" className="fab" onClick={onNew}>
        <Icon name="plus" />
        Nova ideia
      </button>

      <TabBar
        value="ideias"
        items={TABS}
        onChange={(id) => {
          if (id !== 'ideias') onNavigate(id);
        }}
      />
    </>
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
  const never = idea.uses.length === 0;

  return (
    <li className="item idea-row">
      <button type="button" className="item-open idea-open" onClick={onOpen}>
        <span className={`thumb idea-thumb${thumb ? '' : ' reserved'}`}>
          {thumb ? <img src={thumb} alt="" loading="lazy" /> : <Icon name="note" />}
        </span>
        <span className="txt">
          <span className="cap idea-caption">{caption || hostOf(idea.sourceUrl ?? '')}</span>
          <span className="meta idea-meta">
            {format && <Chip statico label={format} />}
            <span className={`usage${never ? ' fresh' : ''}`}>
              {never ? (
                <>
                  <span className="dt" aria-hidden="true" />
                  nunca usada
                </>
              ) : (
                useLabel(idea)
              )}
            </span>
          </span>
        </span>
      </button>
      <button
        type="button"
        className="quick"
        aria-label="Registrar uso hoje"
        onClick={onUse}
      >
        <Icon name="checkCircle" />
      </button>
    </li>
  );
}
