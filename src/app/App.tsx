import { BrandProvider } from '../features/brand/BrandProvider';
import { CardStudio } from '../features/card/CardStudio';
import { Toaster } from '../ui/Toast';
import { ROUTES, useRoute } from './routes';

export function App() {
  const [route] = useRoute();

  return (
    <BrandProvider>
      <div className="mx-auto min-h-dvh max-w-[560px]">
        {ROUTES.length > 1 && (
          <nav className="flex gap-[3px] px-3 pt-2">
            {ROUTES.map((r) => (
              <span key={r.id} className="flex-1 text-center text-xs text-[var(--mut)]">
                {r.label}
              </span>
            ))}
          </nav>
        )}
        {route === 'cartao' && <CardStudio />}
      </div>
      <Toaster />
    </BrandProvider>
  );
}
