import { ROUTES, type RouteId } from './routes';

/** Cartão · Selo · Ajustes — a navegação do app, dentro da barra de cada tela. */
export function NavLinks({
  value,
  onChange,
}: {
  value: RouteId;
  onChange: (id: RouteId) => void;
}) {
  return (
    <nav className="nav" aria-label="Seção">
      {ROUTES.map((r) => (
        <button
          key={r.id}
          type="button"
          className="nav-link"
          aria-current={r.id === value ? 'page' : undefined}
          onClick={() => onChange(r.id)}
        >
          {r.label}
        </button>
      ))}
    </nav>
  );
}
