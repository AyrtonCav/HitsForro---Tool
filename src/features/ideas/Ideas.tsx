import { useEffect, type ReactNode } from 'react';
import type { RouteId } from '../../app/routes';
import { IdeaDetail } from './IdeaDetail';
import { IdeaList } from './IdeaList';
import { IdeaNew } from './IdeaNew';
import { useIdeas } from './useIdeas';

/**
 * O acervo inteiro mora numa rota só (`/ideias`); lista, detalhe e captura são
 * vistas da store. O detalhe sobrevive à ida ao estúdio de cartão, que é o que
 * mantém a ideia de origem acessível ao voltar.
 */
export function Ideas({ nav, go }: { nav: ReactNode; go: (id: RouteId) => void }) {
  const view = useIdeas((s) => s.view);
  const ideas = useIdeas((s) => s.ideas);
  const load = useIdeas((s) => s.load);

  useEffect(() => {
    void load();
  }, [load]);

  if (view.kind === 'new') return <IdeaNew nav={nav} />;

  if (view.kind === 'detail') {
    const idea = ideas.find((i) => i.id === view.id);
    if (idea) return <IdeaDetail key={idea.id} idea={idea} nav={nav} go={go} />;
  }

  return <IdeaList nav={nav} />;
}
