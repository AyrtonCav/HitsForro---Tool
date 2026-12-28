/**
 * Normalização de tudo o que sai do IndexedDB.
 *
 * Regra: um backup antigo nunca quebra a app. Campo novo ganha default, campo
 * desconhecido é descartado, tipo errado volta ao default.
 */
import { DEFAULT_CARD, withDef, type CardConfig, type CardVersion } from '../engine/card/config';
import { DEFAULT_SEAL, type SealConfig, type SealQuality, type SealTheme } from '../engine/seal/config';

export const SCHEMA_VERSION = 1;

export interface BrandRecord {
  schemaVersion: number;
  name: string;
  handle: string;
  logoAssetId: string | null;
}

export interface PresetRecord {
  schemaVersion: number;
  id: string;
  kind: 'card' | 'seal';
  name: string;
  config: CardConfig | SealConfig;
  createdAt: string;
}

export interface AssetRecord {
  schemaVersion: number;
  id: string;
  name: string;
  blob: Blob;
  w: number;
  h: number;
}

type Raw = Record<string, unknown>;

const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null;

function num(v: unknown, fallback: number, min = -Infinity, max = Infinity): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function str(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v : fallback;
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

export function migrateBrand(raw: unknown): BrandRecord | null {
  if (!isObj(raw) || typeof raw.name !== 'string') return null;
  return {
    schemaVersion: SCHEMA_VERSION,
    name: raw.name,
    handle: str(raw.handle, ''),
    logoAssetId: typeof raw.logoAssetId === 'string' ? raw.logoAssetId : null,
  };
}

export function migrateCardConfig(raw: unknown): CardConfig {
  const d = DEFAULT_CARD;
  if (!isObj(raw)) return d;
  const version: CardVersion = raw.version === 1 ? 1 : 2;
  const base = withDef(version, d);
  return {
    version,
    text: str(raw.text, base.text),
    name: str(raw.name, base.name),
    user: str(raw.user, base.user),
    rounded: bool(raw.rounded, base.rounded),
    badge: bool(raw.badge, base.badge),
    shadow: bool(raw.shadow, base.shadow),
    fullBleed: bool(raw.fullBleed, base.fullBleed),
    width: num(raw.width, base.width, 700, 1080),
    avatar: num(raw.avatar, base.avatar, 60, 180),
    nameFont: num(raw.nameFont, base.nameFont, 24, 60),
    sideMargin: num(raw.sideMargin, base.sideMargin, 0, 200),
    nameSpacing: num(raw.nameSpacing, base.nameSpacing, -2, 6),
    textFont: num(raw.textFont, base.textFont, 28, 72),
    textSpacing: num(raw.textSpacing, base.textSpacing, -2, 6),
    lineHeight: num(raw.lineHeight, base.lineHeight, 100, 180),
    vPadding: num(raw.vPadding, base.vPadding, 0, 40),
    blockGap: num(raw.blockGap, base.blockGap, 0, 40),
  };
}

export function migrateSealConfig(raw: unknown): SealConfig {
  const d = DEFAULT_SEAL;
  if (!isObj(raw)) return d;
  const theme: SealTheme =
    raw.theme === 'escuro' || raw.theme === 'azul' || raw.theme === 'claro' ? raw.theme : d.theme;
  const q = raw.quality === 1 || raw.quality === 2 || raw.quality === 4 ? raw.quality : d.quality;
  return {
    name: str(raw.name, d.name),
    handle: str(raw.handle, d.handle),
    verified: bool(raw.verified, d.verified),
    shadow: bool(raw.shadow, d.shadow),
    theme,
    alpha: num(raw.alpha, d.alpha, 0.5, 1),
    width: num(raw.width, d.width, 160, 700),
    quality: q as SealQuality,
    clip: bool(raw.clip, d.clip),
    logoAssetId: typeof raw.logoAssetId === 'string' ? raw.logoAssetId : null,
  };
}

export function migratePreset(raw: unknown): PresetRecord | null {
  if (!isObj(raw) || typeof raw.id !== 'string') return null;
  if (raw.kind !== 'card' && raw.kind !== 'seal') return null;
  return {
    schemaVersion: SCHEMA_VERSION,
    id: raw.id,
    kind: raw.kind,
    name: str(raw.name, 'Sem nome'),
    config:
      raw.kind === 'card' ? migrateCardConfig(raw.config) : migrateSealConfig(raw.config),
    createdAt: str(raw.createdAt, new Date(0).toISOString()),
  };
}
