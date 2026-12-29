import { Icon, type IconName } from './Icon';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon: IconName;
}

interface Props<T extends string> {
  value: T | null;
  items: readonly TabItem<T>[];
  onChange: (id: T) => void;
}

/** `.tabbar`: as três abas fixas do nível 1. O ativo fica em barro. */
export function TabBar<T extends string>({ value, items, onChange }: Props<T>) {
  return (
    <nav className="tabbar" aria-label="Seção">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`tab${item.id === value ? ' active' : ''}`}
          aria-current={item.id === value ? 'page' : undefined}
          onClick={() => onChange(item.id)}
        >
          <Icon name={item.icon} />
          {item.label}
        </button>
      ))}
    </nav>
  );
}
