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

/** Aviso flutuante no rodapé. Some sozinho. */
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
    <div
      role="status"
      className="fixed inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom,0px))] z-30 mx-auto max-w-[520px] rounded-xl bg-[var(--ink)] px-4 py-3 text-sm text-[var(--bg)] shadow-lg"
    >
      {message}
    </div>
  );
}
