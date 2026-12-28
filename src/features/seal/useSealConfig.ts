import { create } from 'zustand';
import { DEFAULT_SEAL, type SealConfig } from '../../engine/seal/config';

interface SealStore {
  /** Vai para preset, backup e sessão. */
  config: SealConfig;
  patch: (patch: Partial<SealConfig>) => void;
  resetStudio: () => void;
  applyConfig: (config: SealConfig) => void;
}

export const useSealConfig = create<SealStore>((set, get) => ({
  config: DEFAULT_SEAL,
  patch: (patch) => set({ config: { ...get().config, ...patch } }),
  resetStudio: () => set({ config: DEFAULT_SEAL }),
  applyConfig: (config) => set({ config }),
}));
