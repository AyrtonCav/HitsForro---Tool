import { useEffect } from 'react';
import type { RouteId } from '../../app/routes';
import { IdeaDetail } from './IdeaDetail';
import { IdeaList } from './IdeaList';
import { NewIdeaSheet } from './NewIdeaSheet';
import { useIdeas } from './useIdeas';

/**
 * O acervo inteiro mora numa rota só (`/ideias`): a lista é o nível 1, a ideia
 * é tela empilhada e "Nova ideia" é folha modal sobre a lista. O detalhe
 * sobrevive à ida ao estúdio de cartão, que é o que mantém a ideia de origem
 * acessível ao voltar.
 */
export function Ideas({ onNavigate }: { onNavigate: (id: RouteId) => void }) {
  const view = useIdeas((s) => s.view);
  const ideas = useIdeas((s) => s.ideas);
  const load = useIdeas((s) => s.load);
  const setView = useIdeas((s) => s.setView);

  useEffect(() => {
    void load();
  }, [load]);

  if (view.kind === 'detail') {
    const idea = ideas.find((i) => i.id === view.id);
    if (idea) {
      return (
        <IdeaDetail
          key={idea.id}
          idea={idea}
          onNavigate={onNavigate}
          onBack={() => setView({ kind: 'list' })}
        />
      );
    }
  }

  return (
    <>
      <IdeaList
        onNavigate={onNavigate}
        onOpen={(id) => setView({ kind: 'detail', id })}
        onNew={() => setView({ kind: 'new' })}
      />
      {view.kind === 'new' && <NewIdeaSheet onClose={() => setView({ kind: 'list' })} />}
    </>
  );
}
