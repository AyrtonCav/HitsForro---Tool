import type { TabItem } from '../ui/TabBar';

/** As três abas fixas do nível 1 (SPEC-04 §5). Ajustes entra pela engrenagem. */
export const TABS: readonly TabItem<'cartao' | 'selo' | 'ideias'>[] = [
  { id: 'cartao', label: 'Cartão', icon: 'card' },
  { id: 'selo', label: 'Selo', icon: 'seal' },
  { id: 'ideias', label: 'Acervo', icon: 'acervo' },
];
