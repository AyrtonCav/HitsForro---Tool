/**
 * Único ponto de acesso ao IndexedDB. Nenhum componente importa `idb-keyval`.
 * Ver ARQUITETURA.md §7.
 *
 * Toda leitura passa por `migrate.ts` antes de virar objeto da aplicação.
 */
import { clear, createStore, del, get, keys, set } from 'idb-keyval';
import { migrateBrand, migratePreset, type BrandRecord, type PresetRecord } from './migrate';
import type { AssetRecord } from './migrate';

const DB = 'hits-forro-studio';

const brandStore = createStore(DB, 'brand');
const presetStore = createStore(DB, 'presets');
const assetStore = createStore(DB, 'assets');
const sessionStore = createStore(DB, 'session');

const BRAND_KEY = 'current';

// ─── marca ──────────────────────────────────────────────────────────────────
export async function readBrand(): Promise<BrandRecord | null> {
  return migrateBrand(await get(BRAND_KEY, brandStore));
}

export async function writeBrand(brand: BrandRecord): Promise<void> {
  await set(BRAND_KEY, brand, brandStore);
}

// ─── presets ────────────────────────────────────────────────────────────────
export async function listPresets(): Promise<PresetRecord[]> {
  const ids = (await keys(presetStore)) as string[];
  const all = await Promise.all(ids.map((id) => get(id, presetStore)));
  return all
    .map(migratePreset)
    .filter((p): p is PresetRecord => p !== null)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function readPreset(id: string): Promise<PresetRecord | null> {
  return migratePreset(await get(id, presetStore));
}

export async function writePreset(preset: PresetRecord): Promise<void> {
  await set(preset.id, preset, presetStore);
}

export async function removePreset(id: string): Promise<void> {
  await del(id, presetStore);
}

// ─── assets (logos) ─────────────────────────────────────────────────────────
export async function readAsset(id: string): Promise<AssetRecord | null> {
  const a = (await get(id, assetStore)) as AssetRecord | undefined;
  if (!a || !(a.blob instanceof Blob)) return null;
  return a;
}

export async function writeAsset(asset: AssetRecord): Promise<void> {
  await set(asset.id, asset, assetStore);
}

export async function removeAsset(id: string): Promise<void> {
  await del(id, assetStore);
}

export async function listAssets(): Promise<AssetRecord[]> {
  const ids = (await keys(assetStore)) as string[];
  const all = await Promise.all(ids.map((id) => get(id, assetStore)));
  return all.filter((a): a is AssetRecord => !!a && a.blob instanceof Blob);
}

// ─── sessão (último estado de cada estúdio) ─────────────────────────────────
export async function readSession<T>(studio: 'card' | 'seal'): Promise<T | null> {
  const s = (await get(studio, sessionStore)) as { config?: T } | undefined;
  return s && typeof s === 'object' && s.config ? s.config : null;
}

export async function writeSession(studio: 'card' | 'seal', config: unknown): Promise<void> {
  await set(studio, { schemaVersion: 1, config }, sessionStore);
}

// ─── manutenção ─────────────────────────────────────────────────────────────
export async function wipeEverything(): Promise<void> {
  await Promise.all([
    clear(brandStore),
    clear(presetStore),
    clear(assetStore),
    clear(sessionStore),
  ]);
}
