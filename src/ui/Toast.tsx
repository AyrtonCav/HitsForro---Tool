import { useEffect } from 'react';
import { create } from 'zustand';
import { Icon } from './Icon';

interface ToastState {
  message: string | null;
  show: (message: string) => void;
  close: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  show: (message) => set({ message }),
  close: () => set({ message: null }),
}));

/** Mostra um aviso de qualquer lugar. */
export function toast(message: string): void {
  useToastStore.getState().show(message);
}

/** Confirmação discreta: uma linha em pílula, acima da barra de ação. */
export function Toaster() {
  const message = useToastStore((s) => s.message);
  const close = useToastStore((s) => s.close);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(close, 3000);
    return () => clearTimeout(t);
  }, [message, close]);

  if (!message) return null;
  return (
    <div className="toast-layer">
      <p role="status" className="toast">
        <Icon name="check" />
        {message}
      </p>
    </div>
  );
}
