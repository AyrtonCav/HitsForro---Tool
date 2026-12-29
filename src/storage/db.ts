/**
 * Único ponto de acesso ao IndexedDB. Nenhum componente importa `idb-keyval`.
 * Ver ARQUITETURA.md §7.
 *
 * O banco é aberto aqui, com as quatro stores lógicas criadas no upgrade. É de
 * propósito: `idb-keyval.createStore` abre o banco com versão 1 e declara uma
 * store só — quatro lojas na mesma base nunca subiriam juntas.
 *
 * Toda leitura passa por `migrate.ts` antes de virar objeto da aplicação.
 */
import { clear, del, get, keys, set, type UseStore } from 'idb-keyval';
import {
  migrateBrand,
  migrateIdea,
  migratePreset,
  type AssetRecord,
  type BrandRecord,
  type IdeaRecord,
  type PresetRecord,
} from './migrate';

const DB_NAME = 'hits-forro-studio';
// v2 (SPEC-03): `ideas` e `meta`. O upgrade cria só o que falta, então a base
// de quem já usava o app sobe sem perder nada.
const DB_VERSION = 2;
const STORES = ['brand', 'presets', 'assets', 'session', 'ideas', 'meta'] as const;
type StoreName = (typeof STORES)[number];

let opening: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('não foi possível abrir o banco'));
  });
}

async function store(name: StoreName): Promise<UseStore> {
  if (!opening) opening = openDb();
  const db = await opening;
  return <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => T | PromiseLike<T>) =>
    new Promise<T>((resolve, reject) => {
      const tx = db.transaction(name, mode);
      let value!: T;
      // addEventListener, não `tx.oncomplete`: o `promisifyRequest` do
      // idb-keyval escreve em `transaction.oncomplete` e a escrita some.
      tx.addEventListener('complete', () => resolve(value));
      tx.addEventListener('error', () => reject(tx.error ?? new Error('transação falhou')));
      tx.addEventListener('abort', () => reject(tx.error ?? new Error('transação abortada')));
      Promise.resolve(fn(tx.objectStore(name))).then(
        (result) => {
          value = result;
        },
        (err) => {
          reject(err);
          try {
            tx.abort();
          } catch {
            // transação já encerrada
          }
        },
      );
    });
}

const BRAND_KEY = 'current';

// ─── marca ──────────────────────────────────────────────────────────────────
export async function readBrand(): Promise<BrandRecord | null> {
  return migrateBrand(await get(BRAND_KEY, await store('brand')));
}

export async function writeBrand(brand: BrandRecord): Promise<void> {
  await set(BRAND_KEY, brand, await store('brand'));
}

// ─── presets ────────────────────────────────────────────────────────────────
export async function listPresets(): Promise<PresetRecord[]> {
  const s = await store('presets');
  const ids = (await keys(s)) as string[];
  const all = await Promise.all(ids.map((id) => get(id, s)));
  return all
    .map(migratePreset)
    .filter((p): p is PresetRecord => p !== null)
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export async function readPreset(id: string): Promise<PresetRecord | null> {
  return migratePreset(await get(id, await store('presets')));
}

export async function writePreset(preset: PresetRecord): Promise<void> {
  await set(preset.id, preset, await store('presets'));
}

export async function removePreset(id: string): Promise<void> {
  await del(id, await store('presets'));
}

// ─── assets (logos) ─────────────────────────────────────────────────────────
export async function readAsset(id: string): Promise<AssetRecord | null> {
  const a = (await get(id, await store('assets'))) as AssetRecord | undefined;
  if (!a || !(a.blob instanceof Blob)) return null;
  return a;
}

export async function writeAsset(asset: AssetRecord): Promise<void> {
  await set(asset.id, asset, await store('assets'));
}

export async function removeAsset(id: string): Promise<void> {
  await del(id, await store('assets'));
}

export async function listAssets(): Promise<AssetRecord[]> {
  const s = await store('assets');
  const ids = (await keys(s)) as string[];
  const all = await Promise.all(ids.map((id) => get(id, s)));
  return all.filter((a): a is AssetRecord => !!a && a.blob instanceof Blob);
}

// ─── ideias ─────────────────────────────────────────────────────────────────
export async function listIdeas(): Promise<IdeaRecord[]> {
  const s = await store('ideas');
  const ids = (await keys(s)) as string[];
  const all = await Promise.all(ids.map((id) => get(id, s)));
  return all
    .map(migrateIdea)
    .filter((i): i is IdeaRecord => i !== null)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
}

export async function readIdea(id: string): Promise<IdeaRecord | null> {
  return migrateIdea(await get(id, await store('ideas')));
}

export async function writeIdea(idea: IdeaRecord): Promise<void> {
  await set(idea.id, idea, await store('ideas'));
}

export async function deleteIdea(id: string): Promise<void> {
  await del(id, await store('ideas'));
}

// ─── meta (datas de manutenção) ─────────────────────────────────────────────
export interface MetaRecord {
  lastBackupAt: string | null;
}

const META_KEY = 'meta';

export async function readMeta(): Promise<MetaRecord> {
  const raw = (await get(META_KEY, await store('meta'))) as Partial<MetaRecord> | undefined;
  return {
    lastBackupAt: typeof raw?.lastBackupAt === 'string' ? raw.lastBackupAt : null,
  };
}

export async function writeLastBackupAt(iso: string): Promise<void> {
  const current = await readMeta();
  await set(META_KEY, { ...current, lastBackupAt: iso }, await store('meta'));
}

// ─── manutenção de assets ───────────────────────────────────────────────────
/**
 * Remove um asset só quando nada mais aponta para ele — nem uma ideia, nem a
 * logo da marca. É a limpeza de miniatura órfã da SPEC-03.
 */
export async function removeAssetIfOrphan(id: string): Promise<void> {
  const [ideas, brand] = await Promise.all([listIdeas(), readBrand()]);
  if (brand?.logoAssetId === id) return;
  if (ideas.some((i) => i.thumbId === id)) return;
  await removeAsset(id);
}

/** Soma dos blobs guardados — a tela de ajustes avisa quando passa de 80 MB. */
export async function assetBytes(): Promise<number> {
  const assets = await listAssets();
  return assets.reduce((sum, a) => sum + a.blob.size, 0);
}

// ─── sessão (último estado de cada estúdio) ─────────────────────────────────
export async function readSession<T>(studio: 'card' | 'seal'): Promise<T | null> {
  const s = (await get(studio, await store('session'))) as { config?: T } | undefined;
  return s && typeof s === 'object' && s.config ? s.config : null;
}

export async function writeSession(studio: 'card' | 'seal', config: unknown): Promise<void> {
  await set(studio, { schemaVersion: 1, config }, await store('session'));
}

// ─── manutenção ─────────────────────────────────────────────────────────────
export async function wipeEverything(): Promise<void> {
  await Promise.all(STORES.map(async (name) => clear(await store(name))));
}
