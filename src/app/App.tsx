import { BrandProvider } from '../features/brand/BrandProvider';
import { CardStudio } from '../features/card/CardStudio';
import { SealStudio } from '../features/seal/SealStudio';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { Ideas } from '../features/ideas/Ideas';
import { Toaster } from '../ui/Toast';
import { NavLinks } from './NavLinks';
import { useRoute } from './routes';

export function App() {
  const [route, go] = useRoute();
  const nav = <NavLinks value={route} onChange={go} />;

  return (
    <BrandProvider>
      <div className="app">
        {route === 'cartao' && <CardStudio nav={nav} />}
        {route === 'selo' && <SealStudio nav={nav} />}
        {route === 'ideias' && <Ideas nav={nav} go={go} />}
        {route === 'ajustes' && <SettingsScreen nav={nav} />}
      </div>
      <Toaster />
    </BrandProvider>
  );
}
