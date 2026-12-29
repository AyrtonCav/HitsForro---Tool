/**
 * Normalização de tudo o que sai do IndexedDB.
 *
 * Regra: um backup antigo nunca quebra a app. Campo novo ganha default, campo
 * desconhecido é descartado, tipo errado volta ao default.
 */
import { DEFAULT_CARD, withDef, type CardConfig, type CardVersion } from '../engine/card/config';
import { DEFAULT_SEAL, type SealConfig, type SealQuality, type SealTheme } from '../engine/seal/config';

export const SCHEMA_VERSION = 2;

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

/* ─── ideias (SPEC-03) ─────────────────────────────────────────────────────
 * O modelo da spec, com o sufixo `Record` que o resto da camada usa.
 * `uses` fica dentro da ideia de propósito: toda consulta que interessa é
 * "esta ideia e seu histórico".
 */
export type IdeaFormat = 'lyrics' | 'corte' | 'trend' | 'outro';
export type IdeaState = 'acervo' | 'editando';

export interface IdeaUseRecord {
  id: string;
  date: string;
  postUrl: string | null;
  captionUsed: string | null;
  note: string;
}

export interface IdeaRecord {
  schemaVersion: number;
  id: string;
  caption: string;
  sourceUrl: string | null;
  thumbId: string | null;
  format: IdeaFormat | null;
  state: IdeaState;
  createdAt: string;
  uses: IdeaUseRecord[];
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

const IDEA_FORMATS: readonly IdeaFormat[] = ['lyrics', 'corte', 'trend', 'outro'];
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function optionalStr(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t : null;
}

export function migrateIdeaUse(raw: unknown): IdeaUseRecord | null {
  if (!isObj(raw)) return null;
  const date = typeof raw.date === 'string' && ISO_DAY.test(raw.date) ? raw.date : null;
  if (!date) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : crypto.randomUUID(),
    date,
    postUrl: optionalStr(raw.postUrl),
    captionUsed: optionalStr(raw.captionUsed),
    note: str(raw.note, ''),
  };
}

/**
 * Regra §2.1: ideia sem legenda e sem link é lixo acidental — não entra no
 * acervo nem na importação de um backup.
 */
export function migrateIdea(raw: unknown): IdeaRecord | null {
  if (!isObj(raw) || typeof raw.id !== 'string' || !raw.id) return null;
  const caption = str(raw.caption, '');
  const sourceUrl = optionalStr(raw.sourceUrl);
  if (!caption.trim() && !sourceUrl) return null;
  const format =
    typeof raw.format === 'string' && IDEA_FORMATS.includes(raw.format as IdeaFormat)
      ? (raw.format as IdeaFormat)
      : null;
  const uses = Array.isArray(raw.uses)
    ? raw.uses
        .map(migrateIdeaUse)
        .filter((u): u is IdeaUseRecord => u !== null)
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    : [];
  return {
    schemaVersion: SCHEMA_VERSION,
    id: raw.id,
    caption,
    sourceUrl,
    thumbId: typeof raw.thumbId === 'string' && raw.thumbId ? raw.thumbId : null,
    format,
    state: raw.state === 'editando' ? 'editando' : 'acervo',
    createdAt: str(raw.createdAt, new Date(0).toISOString()),
    uses,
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
