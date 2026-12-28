/**
 * Normalização do que vem do IndexedDB/backup: campo faltando ganha default,
 * campo inválido volta ao default, valor fora da faixa é preso na faixa.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_CARD } from '../src/engine/card/config';
import { DEFAULT_SEAL } from '../src/engine/seal/config';
import {
  migrateBrand,
  migrateCardConfig,
  migratePreset,
  migrateSealConfig,
} from '../src/storage/migrate';

describe('migrateCardConfig', () => {
  it('devolve o padrão para entrada inválida', () => {
    expect(migrateCardConfig(null)).toEqual(DEFAULT_CARD);
    expect(migrateCardConfig('nada')).toEqual(DEFAULT_CARD);
    expect(migrateCardConfig(42)).toEqual(DEFAULT_CARD);
  });

  it('preenche campo faltando com o default da versão', () => {
    const cfg = migrateCardConfig({ version: 1, text: 'oi' });
    expect(cfg.version).toBe(1);
    expect(cfg.text).toBe('oi');
    expect(cfg.width).toBe(980); // DEF da v1, não da v2
    expect(cfg.nameSpacing).toBe(0);
    expect(cfg.badge).toBe(true);
  });

  it('prende valores fora da faixa dos sliders', () => {
    const cfg = migrateCardConfig({ version: 2, width: 5000, avatar: -10, lineHeight: 999 });
    expect(cfg.width).toBe(1080);
    expect(cfg.avatar).toBe(60);
    expect(cfg.lineHeight).toBe(180);
  });

  it('ignora tipo errado em vez de quebrar', () => {
    const cfg = migrateCardConfig({ version: 2, text: 123, shadow: 'sim', rounded: null });
    expect(cfg.text).toBe(DEFAULT_CARD.text);
    expect(cfg.shadow).toBe(false);
    expect(cfg.rounded).toBe(true);
  });
});

describe('migrateSealConfig', () => {
  it('devolve o padrão para entrada inválida', () => {
    expect(migrateSealConfig(undefined)).toEqual(DEFAULT_SEAL);
  });

  it('rejeita tema e qualidade desconhecidos', () => {
    const cfg = migrateSealConfig({ theme: 'roxo', quality: 3, width: 9999 });
    expect(cfg.theme).toBe('claro');
    expect(cfg.quality).toBe(4);
    expect(cfg.width).toBe(700);
  });

  it('mantém alpha na faixa 0.50–1.00', () => {
    expect(migrateSealConfig({ alpha: 0.1 }).alpha).toBe(0.5);
    expect(migrateSealConfig({ alpha: 5 }).alpha).toBe(1);
    expect(migrateSealConfig({ alpha: 0.6 }).alpha).toBe(0.6);
  });
});

describe('migrateBrand', () => {
  it('exige um nome', () => {
    expect(migrateBrand({ handle: '@x' })).toBeNull();
    expect(migrateBrand(null)).toBeNull();
  });

  it('normaliza o resto', () => {
    expect(migrateBrand({ name: 'Hits', logoAssetId: 7 })).toMatchObject({
      name: 'Hits',
      handle: '',
      logoAssetId: null,
    });
  });
});

describe('migratePreset', () => {
  it('descarta preset sem id ou kind válido', () => {
    expect(migratePreset({ name: 'x', kind: 'card' })).toBeNull();
    expect(migratePreset({ id: 'a', kind: 'zip' })).toBeNull();
  });

  it('normaliza a config conforme o kind', () => {
    const card = migratePreset({ id: 'a', kind: 'card', name: 'P', config: { width: 1000 } });
    expect(card?.config).toMatchObject({ version: 2, width: 1000 });
    const seal = migratePreset({ id: 'b', kind: 'seal', name: 'S', config: { theme: 'azul' } });
    expect(seal?.config).toMatchObject({ theme: 'azul', quality: 4 });
  });
});
