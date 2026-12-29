import { useCallback, useEffect, useState } from 'react';

export type RouteId = 'cartao' | 'selo' | 'ajustes' | 'lab';

interface Route {
  id: RouteId;
  path: string;
  label: string;
  /** Fora da navegação (rota de trabalho). */
  nav?: boolean;
}

const BASE: Route[] = [
  { id: 'cartao', path: '/cartao', label: 'Cartão' },
  { id: 'selo', path: '/selo', label: 'Selo' },
  { id: 'ajustes', path: '/ajustes', label: 'Ajustes' },
];

/**
 * `/lab` é a comparação de direções da SPEC-02: existe no `dev` e não entra no
 * build de produção. Fora do `dev` o caminho cai no cartão, como qualquer rota
 * desconhecida.
 */
export const ROUTES: readonly Route[] = import.meta.env.DEV
  ? [...BASE, { id: 'lab', path: '/lab', label: 'Lab', nav: false }]
  : BASE;

function fromPath(pathname: string): RouteId {
  const hit = ROUTES.find((r) => pathname.startsWith(r.path));
  return hit ? hit.id : 'cartao';
}

/**
 * Roteador mínimo (pushState + popstate). O app tem 3 telas e a Vercel faz o
 * rewrite da SPA, então uma dependência de router não se paga.
 */
export function useRoute(): [RouteId, (id: RouteId) => void] {
  const [route, setRoute] = useState<RouteId>(() => fromPath(location.pathname));

  useEffect(() => {
    const initial = ROUTES.find((r) => r.id === fromPath(location.pathname));
    if (location.pathname !== initial?.path) {
      history.replaceState({}, '', initial!.path);
    }
    const onPop = () => setRoute(fromPath(location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((id: RouteId) => {
    const target = ROUTES.find((r) => r.id === id);
    if (!target) return;
    history.pushState({}, '', target.path);
    setRoute(id);
    window.scrollTo(0, 0);
  }, []);

  return [route, go];
}
