import { useCallback, useMemo, useState } from 'react';
import {
  DEFAULT_CARD,
  withDef,
  type CardConfig,
  type CardVersion,
  type Quality,
} from '../engine/card/config';

/** Conteúdo real do projeto — as três direções mostram a mesma coisa. */
const LAB_TEXT = 'A nova geração nunca vai entender a sensação de ouvir uma música como essa.';

export interface LabCard {
  cfg: CardConfig;
  /** Os 10 ajustes nos valores de design da versão — `DEF[version]`. */
  defaults: CardConfig;
  patch: (patch: Partial<CardConfig>) => void;
  setVersion: (version: CardVersion) => void;
  restore: () => void;
  quality: Quality;
  setQuality: (quality: Quality) => void;
}

/**
 * Estado de uma direção. Cada direção tem o seu, para mexer numa não mexer nas
 * outras. Nada aqui toca a store do app nem o IndexedDB.
 */
export function useLabCard(): LabCard {
  const [cfg, setCfg] = useState<CardConfig>(() => ({
    ...DEFAULT_CARD,
    text: LAB_TEXT,
    name: 'HITS FORRÓ',
    user: '@hitsforro',
  }));
  const [quality, setQuality] = useState<Quality>(2);

  const patch = useCallback((p: Partial<CardConfig>) => setCfg((c) => ({ ...c, ...p })), []);
  const setVersion = useCallback(
    (version: CardVersion) => setCfg((c) => withDef(version, c)),
    [],
  );
  const restore = useCallback(() => setCfg((c) => withDef(c.version, c)), []);

  // `withDef` é a própria definição de "padrão": os ticks e o "padrão 980" das
  // direções saem do motor, não de uma tabela paralela na UI.
  const defaults = useMemo(() => withDef(cfg.version, DEFAULT_CARD), [cfg.version]);

  return { cfg, defaults, patch, setVersion, restore, quality, setQuality };
}
