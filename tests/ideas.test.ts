/**
 * Regras da biblioteca de ideias (SPEC-03 §2.1) sem passar por UI nem por
 * IndexedDB. É o passo onde errar custa caro: "publicada" derivada, legenda
 * base preservada e filtro "nunca usadas" exato.
 */
import { describe, expect, it } from 'vitest';
import { migrateIdea, migrateIdeaUse, type IdeaRecord, type IdeaUseRecord } from '../src/storage/migrate';
import {
  countNeverUsed,
  filterIdeas,
  hasContent,
  hostOf,
  lastUse,
  newUse,
  shortDate,
  todayIso,
  useLabel,
  withUse,
} from '../src/features/ideas/model';

const use = (date: string, extra: Partial<IdeaUseRecord> = {}): IdeaUseRecord => ({
  id: `u-${date}`,
  date,
  postUrl: null,
  captionUsed: null,
  note: '',
  ...extra,
});

const idea = (id: string, partial: Partial<IdeaRecord> = {}): IdeaRecord => ({
  schemaVersion: 2,
  id,
  caption: 'legenda',
  sourceUrl: null,
  thumbId: null,
  format: null,
  state: 'acervo',
  createdAt: '2026-01-01T00:00:00.000Z',
  uses: [],
  ...partial,
});

describe('conteúdo mínimo', () => {
  it('aceita legenda, link ou os dois', () => {
    expect(hasContent({ caption: 'texto', sourceUrl: null })).toBe(true);
    expect(hasContent({ caption: '', sourceUrl: 'https://instagram.com/p/1' })).toBe(true);
    expect(hasContent({ caption: 'texto', sourceUrl: 'https://x.com/1' })).toBe(true);
  });

  it('recusa sem legenda e sem link, inclusive só espaços', () => {
    expect(hasContent({ caption: '', sourceUrl: null })).toBe(false);
    expect(hasContent({ caption: '   ', sourceUrl: '  ' })).toBe(false);
  });
});

describe('estado de uso é derivado', () => {
  it('nunca usada quando não há usos', () => {
    expect(useLabel(idea('a'))).toBe('nunca usada');
    expect(lastUse(idea('a'))).toBeNull();
  });

  it('conta os usos e mostra a última data', () => {
    const i = idea('a', { uses: [use('2026-03-12'), use('2025-11-02')] });
    expect(useLabel(i)).toBe('2× · última 12 mar');
  });
});

describe('filtros', () => {
  const antiga = idea('velha', { createdAt: '2025-01-01T00:00:00.000Z' });
  const nova = idea('nova', { createdAt: '2026-06-01T00:00:00.000Z' });
  const usada = idea('usada', {
    createdAt: '2025-06-01T00:00:00.000Z',
    uses: [use('2026-03-12')],
  });
  const editando = idea('editando', { state: 'editando', uses: [use('2025-12-01')] });
  const todas = [nova, usada, editando, antiga];

  it('"nunca usadas" é exatamente uses.length === 0', () => {
    const ids = filterIdeas(todas, 'nunca', '').map((i) => i.id);
    expect(ids).toEqual(['velha', 'nova']);
  });

  it('"usadas" traz só com histórico, da mais recente para a mais antiga', () => {
    const ids = filterIdeas(todas, 'usadas', '').map((i) => i.id);
    expect(ids).toEqual(['usada', 'editando']);
  });

  it('"todas" põe quem já foi ao ar primeiro, pela última vez', () => {
    const ids = filterIdeas(todas, 'todas', '').map((i) => i.id);
    expect(ids).toEqual(['usada', 'editando', 'velha', 'nova']);
  });

  it('"em edição" é independente de já ter sido publicada', () => {
    expect(filterIdeas(todas, 'editando', '').map((i) => i.id)).toEqual(['editando']);
  });

  it('busca ignora acento e caixa', () => {
    const lista = [
      idea('a', { caption: 'A nova geração nunca vai entender' }),
      idea('b', { caption: 'outra coisa' }),
    ];
    expect(filterIdeas(lista, 'todas', 'GERACAO').map((i) => i.id)).toEqual(['a']);
    expect(filterIdeas(lista, 'todas', 'geração').map((i) => i.id)).toEqual(['a']);
  });

  it('conta as nunca usadas do acervo inteiro, não do filtro', () => {
    expect(countNeverUsed(todas)).toBe(2);
  });
});

describe('registrar uso', () => {
  it('não toca na legenda base e põe o uso na frente', () => {
    const original = idea('a', { caption: 'base canônica' });
    const novo = use('2026-03-12', { captionUsed: 'versão publicada' });
    const depois = withUse(original, novo);

    expect(depois.caption).toBe('base canônica');
    expect(depois.uses[0]).toBe(novo);
    expect(depois.uses[0].captionUsed).toBe('versão publicada');
    // o original não é mutado
    expect(original.uses).toHaveLength(0);
  });

  it('newUse limpa espaços e transforma vazio em null', () => {
    const u = newUse({ date: '2026-01-05', postUrl: '  ', captionUsed: '  outra  ', note: ' ok ' });
    expect(u.postUrl).toBeNull();
    expect(u.captionUsed).toBe('outra');
    expect(u.note).toBe('ok');
    expect(u.date).toBe('2026-01-05');
  });
});

describe('migração', () => {
  it('descarta ideia sem legenda e sem link', () => {
    expect(migrateIdea({ id: 'x', caption: '', sourceUrl: '' })).toBeNull();
    expect(migrateIdea({ caption: 'sem id' })).toBeNull();
    expect(migrateIdea(null)).toBeNull();
  });

  it('normaliza campo com tipo errado em vez de quebrar', () => {
    const i = migrateIdea({
      id: 'x',
      caption: 42,
      sourceUrl: '  https://instagram.com/p/abc  ',
      format: 'dancinha',
      state: 'publicada',
      createdAt: 123,
      uses: 'nada',
    });
    expect(i).not.toBeNull();
    expect(i!.caption).toBe('');
    expect(i!.sourceUrl).toBe('https://instagram.com/p/abc');
    expect(i!.format).toBeNull();
    expect(i!.state).toBe('acervo');
    expect(i!.uses).toEqual([]);
  });

  it('ordena os usos do mais recente para o mais antigo e larga data inválida', () => {
    const i = migrateIdea({
      id: 'x',
      caption: 'oi',
      uses: [
        { id: 'u1', date: '2025-01-10' },
        { id: 'u2', date: '2026-02-01' },
        { id: 'u3', date: 'ontem' },
      ],
    });
    expect(i!.uses.map((u) => u.id)).toEqual(['u2', 'u1']);
  });

  it('migrateIdeaUse exige data ISO', () => {
    expect(migrateIdeaUse({ id: 'u', date: '2026-03-12' })).not.toBeNull();
    expect(migrateIdeaUse({ id: 'u', date: '12/03/2026' })).toBeNull();
  });
});

describe('formatação', () => {
  it('shortDate não passa por fuso', () => {
    expect(shortDate('2026-03-12')).toBe('12 mar');
    expect(shortDate('2026-12-01')).toBe('1 dez');
    expect(shortDate('qualquer')).toBe('qualquer');
  });

  it('todayIso tem o formato YYYY-MM-DD', () => {
    expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('hostOf mostra o domínio e tolera texto que não é URL', () => {
    expect(hostOf('https://www.instagram.com/reel/abc/')).toBe('instagram.com');
    expect(hostOf('nao é url')).toBe('nao é url');
  });
});
