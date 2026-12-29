interface Item<T extends string> {
  id: T;
  label: string;
}

interface Props<T extends string> {
  label: string;
  panelId: string;
  value: T;
  items: readonly Item<T>[];
  onChange: (value: T) => void;
}

/**
 * Abas da gaveta. O conteúdo abaixo é o painel (`role="tabpanel"`), então a
 * referência entre os dois é por `aria-controls`.
 */
export function Tabs<T extends string>({ label, panelId, value, items, onChange }: Props<T>) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          className="tab"
          aria-selected={item.id === value}
          aria-controls={panelId}
          onClick={() => onChange(item.id)}
        >
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}
