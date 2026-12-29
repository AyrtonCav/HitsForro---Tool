import { create } from 'zustand';

export type StageBg = 'demo' | 'xad' | 'img';

interface PreviewStore {
  /** Posição do selo no palco, 0–1 em x e y. */
  x: number;
  y: number;
  bg: StageBg;
  bgUrl: string | null;
  setPos: (x: number, y: number) => void;
  setBg: (bg: StageBg) => void;
  setBgUrl: (url: string | null) => void;
}

/**
 * Estado de prévia: posição no palco e fundo de teste. Fica fora da config de
 * propósito — nada disso muda o PNG exportado (ARQUITETURA.md, regra 4).
 */
export const useSealPreview = create<PreviewStore>((set) => ({
  x: 0.5,
  y: 0.67,
  bg: 'demo',
  bgUrl: null,
  setPos: (x, y) => set({ x, y }),
  setBg: (bg) => set({ bg }),
  setBgUrl: (bgUrl) => set({ bgUrl }),
}));
