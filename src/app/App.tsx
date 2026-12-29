import { useRef } from 'react';
import { BrandProvider } from '../features/brand/BrandProvider';
import { CardStudio } from '../features/card/CardStudio';
import { SealStudio } from '../features/seal/SealStudio';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { Ideas } from '../features/ideas/Ideas';
import { Toaster } from '../ui/Toast';
import { useRoute, type RouteId } from './routes';

/**
 * A casca do app: a coluna de 100dvh com uma tela por vez. A navegação de
 * nível 1 é a tab bar de cada estúdio; Ajustes é tela empilhada e volta para
 * onde estava.
 */
export function App() {
  const [route, go] = useRoute();
  const previous = useRef<RouteId>('cartao');

  const navigate = (id: RouteId) => {
    previous.current = route;
    go(id);
  };

  return (
    <BrandProvider>
      <div className="app">
        {route === 'cartao' && <CardStudio onNavigate={navigate} />}
        {route === 'selo' && <SealStudio onNavigate={navigate} />}
        {route === 'ideias' && <Ideas onNavigate={navigate} />}
        {route === 'ajustes' && <SettingsScreen onBack={() => go(previous.current)} />}
      </div>
      <Toaster />
    </BrandProvider>
  );
}
