import { create } from 'zustand';
import {
  DEFAULT_CARD,
  withDef,
  type CardConfig,
  type CardVersion,
  type Quality,
} from '../../engine/card/config';

interface CardStore {
  /** Vai para preset, backup e sessão. */
  config: CardConfig;
  /** Só de export: não entra em preset (regra 4). */
  quality: Quality;
  patch: (patch: Partial<CardConfig>) => void;
  setVersion: (version: CardVersion) => void;
  /** "Restaurar padrão" do grupo de ajuste fino — reaplica `DEF[version]`. */
  restoreDefaults: () => void;
  /** "Resetar estúdio" — volta tudo ao estado inicial. */
  resetStudio: () => void;
  applyConfig: (config: CardConfig) => void;
  setQuality: (quality: Quality) => void;
}

export const useCardConfig = create<CardStore>((set, get) => ({
  config: DEFAULT_CARD,
  quality: 2,
  patch: (patch) => set({ config: { ...get().config, ...patch } }),
  setVersion: (version) => set({ config: withDef(version, get().config) }),
  restoreDefaults: () => set({ config: withDef(get().config.version, get().config) }),
  resetStudio: () => set({ config: DEFAULT_CARD, quality: 2 }),
  applyConfig: (config) => set({ config }),
  setQuality: (quality) => set({ quality }),
}));
