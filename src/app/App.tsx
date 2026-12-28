import { BrandProvider } from '../features/brand/BrandProvider';
import { CardStudio } from '../features/card/CardStudio';
import { SealStudio } from '../features/seal/SealStudio';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Toaster } from '../ui/Toast';
import { ROUTES, useRoute, type RouteId } from './routes';

export function App() {
  const [route, go] = useRoute();

  // o selo é uma grade de duas colunas a partir de 300px (como no original)
  const width = route === 'selo' ? 'max-w-[980px]' : 'max-w-[560px]';

  return (
    <BrandProvider>
      <div className={`mx-auto min-h-dvh ${width}`}>
        {ROUTES.length > 1 && (
          <nav className="px-3 pt-2">
            <SegmentedControl<RouteId>
              label="Seção"
              value={route}
              options={ROUTES.map((r) => ({ value: r.id, label: r.label }))}
              onChange={go}
            />
          </nav>
        )}
        {route === 'cartao' && <CardStudio />}
        {route === 'selo' && <SealStudio />}
        {route === 'ajustes' && <SettingsScreen />}
      </div>
      <Toaster />
    </BrandProvider>
  );
}
