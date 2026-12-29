import { lazy, Suspense } from 'react';
import { BrandProvider } from '../features/brand/BrandProvider';
import { CardStudio } from '../features/card/CardStudio';
import { SealStudio } from '../features/seal/SealStudio';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Toaster } from '../ui/Toast';
import { ROUTES, useRoute, type RouteId } from './routes';

/**
 * Laboratório de design da SPEC-02. O `import()` só existe em `dev`: no build
 * de produção o ramo é eliminado e nenhum byte do lab entra no bundle.
 */
const Lab = import.meta.env.DEV
  ? lazy(() => import('../lab/Lab').then((m) => ({ default: m.Lab })))
  : null;

const NAV = ROUTES.filter((r) => r.nav !== false);

export function App() {
  const [route, go] = useRoute();

  // o selo é uma grade de duas colunas a partir de 300px (como no original)
  const width =
    route === 'lab' ? 'max-w-none' : route === 'selo' ? 'max-w-[980px]' : 'max-w-[560px]';

  return (
    <BrandProvider>
      <div className={`mx-auto min-h-dvh ${width}`}>
        {NAV.length > 1 && route !== 'lab' && (
          <nav className="px-3 pt-2">
            <SegmentedControl<RouteId>
              label="Seção"
              value={route}
              options={NAV.map((r) => ({ value: r.id, label: r.label }))}
              onChange={go}
            />
          </nav>
        )}
        {route === 'cartao' && <CardStudio />}
        {route === 'selo' && <SealStudio />}
        {route === 'ajustes' && <SettingsScreen />}
        {route === 'lab' && Lab && (
          <Suspense fallback={null}>
            <Lab />
          </Suspense>
        )}
      </div>
      <Toaster />
    </BrandProvider>
  );
}
