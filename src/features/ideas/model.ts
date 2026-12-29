/**
 * Regras da biblioteca de ideias (SPEC-03 §2.1). Tudo aqui é função pura sobre
 * `IdeaRecord` — é onde mora o que não pode dar errado: "publicada" é derivado,
 * a legenda base nunca é sobrescrita e o filtro "nunca usadas" é `uses === []`.
 */
import type { IdeaFormat, IdeaRecord, IdeaUseRecord } from '../../storage/migrate';

export type IdeaFilter = 'nunca' | 'todas' | 'usadas' | 'editando';

export const FILTER_OPTIONS: readonly { value: IdeaFilter; label: string }[] = [
  { value: 'nunca', label: 'Nunca usadas' },
  { value: 'todas', label: 'Todas' },
  { value: 'usadas', label: 'Usadas' },
  { value: 'editando', label: 'Em edição' },
];

export const FORMAT_OPTIONS: readonly { value: IdeaFormat; label: string }[] = [
  { value: 'lyrics', label: 'Lyrics' },
  { value: 'corte', label: 'Corte' },
  { value: 'trend', label: 'Trend' },
  { value: 'outro', label: 'Outro' },
];

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/** `2026-03-12` → `12 mar`. Lido como texto, sem passar por fuso. */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12) return iso;
  return `${d} ${MONTHS[m - 1]}`;
}

/** Hoje no fuso do aparelho, no formato `YYYY-MM-DD`. */
export function todayIso(): string {
  const now = new Date();
  const m = `${now.getMonth() + 1}`.padStart(2, '0');
  const d = `${now.getDate()}`.padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

/** Uma ideia precisa de pelo menos um dos dois (§2.1). */
export function hasContent(idea: { caption: string; sourceUrl: string | null }): boolean {
  return idea.caption.trim().length > 0 || (idea.sourceUrl ?? '').trim().length > 0;
}

export function neverUsed(idea: IdeaRecord): boolean {
  return idea.uses.length === 0;
}

export function lastUse(idea: IdeaRecord): IdeaUseRecord | null {
  return idea.uses[0] ?? null;
}

/** `nunca usada` ou `2× · última 12 mar`. */
export function useLabel(idea: IdeaRecord): string {
  const last = lastUse(idea);
  if (!last) return 'nunca usada';
  return `${idea.uses.length}× · última ${shortDate(last.date)}`;
}

export function formatLabel(format: IdeaFormat | null): string | null {
  return FORMAT_OPTIONS.find((f) => f.value === format)?.label ?? null;
}

/** Domínio para quando a ideia não tem legenda: é o que resta para reconhecê-la. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function byDateDesc(a: IdeaUseRecord | null, b: IdeaUseRecord | null): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

/**
 * Ordenação: o filtro padrão é um backlog, então a mais antiga primeiro. Para
 * "usadas" e "todas" o que ordena é a última vez que foi ao ar.
 */
export function compareIdeas(a: IdeaRecord, b: IdeaRecord, filter: IdeaFilter): number {
  if (filter === 'usadas' || filter === 'todas') {
    const byUse = byDateDesc(lastUse(a), lastUse(b));
    if (byUse !== 0) return byUse;
  }
  return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
}

export function filterIdeas(
  ideas: readonly IdeaRecord[],
  filter: IdeaFilter,
  query: string,
): IdeaRecord[] {
  const q = fold(query.trim());
  return ideas
    .filter((idea) => {
      if (filter === 'nunca' && idea.uses.length !== 0) return false;
      if (filter === 'usadas' && idea.uses.length === 0) return false;
      if (filter === 'editando' && idea.state !== 'editando') return false;
      if (!q) return true;
      return fold(idea.caption).includes(q) || fold(idea.sourceUrl ?? '').includes(q);
    })
    .sort((a, b) => compareIdeas(a, b, filter));
}

export function countNeverUsed(ideas: readonly IdeaRecord[]): number {
  return ideas.filter(neverUsed).length;
}

/**
 * Registra um uso. A legenda base fica intacta — a versão daquela publicação
 * vive em `captionUsed` (§2.1).
 */
export function withUse(idea: IdeaRecord, use: IdeaUseRecord): IdeaRecord {
  return { ...idea, uses: [use, ...idea.uses] };
}

export function newUse(partial: Partial<IdeaUseRecord> = {}): IdeaUseRecord {
  return {
    id: crypto.randomUUID(),
    date: partial.date ?? todayIso(),
    postUrl: partial.postUrl?.trim() ? partial.postUrl.trim() : null,
    captionUsed: partial.captionUsed?.trim() ? partial.captionUsed.trim() : null,
    note: partial.note?.trim() ?? '',
  };
}
