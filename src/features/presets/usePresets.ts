import { useCallback, useEffect, useState } from 'react';
import { listPresets, removePreset, writePreset } from '../../storage/db';
import { SCHEMA_VERSION, type PresetRecord } from '../../storage/migrate';
import type { CardConfig } from '../../engine/card/config';
import type { SealConfig } from '../../engine/seal/config';

type Kind = 'card' | 'seal';
type AnyConfig = CardConfig | SealConfig;

interface Options<T extends AnyConfig> {
  kind: Kind;
  config: T;
  applyConfig: (config: T) => void;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Presets de um estúdio. Só a config vai para o banco — estado de prévia
 * (posição do selo, fundo de teste) nunca entra aqui.
 */
export function usePresets<T extends AnyConfig>({ kind, config, applyConfig }: Options<T>) {
  const [all, setAll] = useState<PresetRecord[]>([]);

  const reload = useCallback(async () => {
    setAll(await listPresets());
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const presets = all.filter((p) => p.kind === kind);

  /** Há alteração que não está salva em nenhum preset? */
  const dirty = presets.every((p) => !same(p.config, config));

  const save = useCallback(
    async (name: string) => {
      const preset: PresetRecord = {
        schemaVersion: SCHEMA_VERSION,
        id: crypto.randomUUID(),
        kind,
        name: name.trim() || 'Sem nome',
        config: JSON.parse(JSON.stringify(config)),
        createdAt: new Date().toISOString(),
      };
      await writePreset(preset);
      await reload();
    },
    [kind, config, reload],
  );

  const apply = useCallback(
    (preset: PresetRecord) => {
      if (
        dirty &&
        !window.confirm(
          'Você tem alterações que não estão em nenhum preset. Aplicar o preset mesmo assim?',
        )
      ) {
        return false;
      }
      applyConfig(preset.config as T);
      return true;
    },
    [dirty, applyConfig],
  );

  const remove = useCallback(
    async (id: string) => {
      await removePreset(id);
      await reload();
    },
    [reload],
  );

  return { presets, dirty, save, apply, remove };
}
