import { useEffect } from 'react';
import { create } from 'zustand';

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

/** Aviso flutuante acima da barra de ação. Some sozinho. */
export function Toaster() {
  const message = useToastStore((s) => s.message);
  const close = useToastStore((s) => s.close);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(close, 4000);
    return () => clearTimeout(t);
  }, [message, close]);

  if (!message) return null;
  return (
    <p role="status" className="toast">
      {message}
    </p>
  );
}
