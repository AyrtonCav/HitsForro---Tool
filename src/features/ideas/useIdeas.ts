import { create } from 'zustand';
import {
  deleteIdea,
  listIdeas,
  removeAssetIfOrphan,
  writeAsset,
  writeIdea,
} from '../../storage/db';
import {
  SCHEMA_VERSION,
  type IdeaFormat,
  type IdeaRecord,
  type IdeaState,
  type IdeaUseRecord,
} from '../../storage/migrate';
import { hasContent, newUse, withUse } from './model';
import type { Thumb } from './thumb';
import { forgetThumb } from './useThumb';

export type IdeasView = { kind: 'list' } | { kind: 'detail'; id: string } | { kind: 'new' };

export interface IdeaEdit {
  caption?: string;
  sourceUrl?: string | null;
  format?: IdeaFormat | null;
  state?: IdeaState;
}

interface IdeasStore {
  ideas: IdeaRecord[];
  loaded: boolean;
  view: IdeasView;
  filter: 'nunca' | 'todas' | 'usadas' | 'editando';
  query: string;
  load: () => Promise<void>;
  setView: (view: IdeasView) => void;
  setFilter: (filter: IdeasStore['filter']) => void;
  setQuery: (query: string) => void;
  create: (input: { caption: string; sourceUrl: string; thumb: Thumb | null }) => Promise<string | null>;
  update: (id: string, patch: IdeaEdit) => Promise<boolean>;
  setThumb: (id: string, thumb: Thumb | null) => Promise<void>;
  addUse: (id: string, use?: Partial<IdeaUseRecord>) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

const replace = (ideas: IdeaRecord[], next: IdeaRecord): IdeaRecord[] =>
  ideas.map((idea) => (idea.id === next.id ? next : idea));

/**
 * O acervo em memória: toda escrita passa por `storage/db` e atualiza a lista
 * na hora, para o rótulo e a ordenação responderem sem recarregar (§6).
 */
export const useIdeas = create<IdeasStore>((set, get) => ({
  ideas: [],
  loaded: false,
  view: { kind: 'list' },
  filter: 'nunca',
  query: '',

  load: async () => {
    if (get().loaded) return;
    const ideas = await listIdeas();
    set({ ideas, loaded: true });
  },

  setView: (view) => set({ view }),
  setFilter: (filter) => set({ filter }),
  setQuery: (query) => set({ query }),

  create: async ({ caption, sourceUrl, thumb }) => {
    const url = sourceUrl.trim();
    if (!hasContent({ caption, sourceUrl: url })) return null;

    let thumbId: string | null = null;
    if (thumb) {
      thumbId = crypto.randomUUID();
      await writeAsset({
        schemaVersion: SCHEMA_VERSION,
        id: thumbId,
        name: 'miniatura',
        blob: thumb.blob,
        w: thumb.w,
        h: thumb.h,
      });
    }

    const idea: IdeaRecord = {
      schemaVersion: SCHEMA_VERSION,
      id: crypto.randomUUID(),
      caption,
      sourceUrl: url || null,
      thumbId,
      format: null,
      state: 'acervo',
      createdAt: new Date().toISOString(),
      uses: [],
    };
    await writeIdea(idea);
    set((state) => ({ ideas: [idea, ...state.ideas], view: { kind: 'detail', id: idea.id } }));
    return idea.id;
  },

  update: async (id, patch) => {
    const idea = get().ideas.find((i) => i.id === id);
    if (!idea) return false;
    const next: IdeaRecord = { ...idea, ...patch };
    // §2.1: a ideia não pode ficar sem legenda e sem link.
    if (!hasContent(next)) return false;
    await writeIdea(next);
    set((state) => ({ ideas: replace(state.ideas, next) }));
    return true;
  },

  setThumb: async (id, thumb) => {
    const idea = get().ideas.find((i) => i.id === id);
    if (!idea) return;

    let thumbId: string | null = null;
    if (thumb) {
      thumbId = crypto.randomUUID();
      await writeAsset({
        schemaVersion: SCHEMA_VERSION,
        id: thumbId,
        name: 'miniatura',
        blob: thumb.blob,
        w: thumb.w,
        h: thumb.h,
      });
    }

    const next: IdeaRecord = { ...idea, thumbId };
    await writeIdea(next);
    set((state) => ({
      ideas: replace(state.ideas, next),
      view: state.view.kind === 'detail' && state.view.id === id ? { kind: 'detail', id } : state.view,
    }));

    if (idea.thumbId && idea.thumbId !== thumbId) {
      forgetThumb(idea.thumbId);
      await removeAssetIfOrphan(idea.thumbId);
    }
  },

  addUse: async (id, partial) => {
    const idea = get().ideas.find((i) => i.id === id);
    if (!idea) return;
    const next = withUse(idea, newUse(partial));
    await writeIdea(next);
    set((state) => ({ ideas: replace(state.ideas, next) }));
  },

  remove: async (id) => {
    const idea = get().ideas.find((i) => i.id === id);
    await deleteIdea(id);
    set((state) => ({
      ideas: state.ideas.filter((i) => i.id !== id),
      view: state.view.kind === 'detail' && state.view.id === id ? { kind: 'list' } : state.view,
    }));
    if (idea?.thumbId) {
      forgetThumb(idea.thumbId);
      await removeAssetIfOrphan(idea.thumbId);
    }
  },
}));
