/**
 * Backup completo em um JSON — marca, presets e logos em base64.
 *
 * Imports sempre passam por `migrate.ts`, então um backup de uma versão antiga
 * continua entrando.
 */
import {
  listAssets,
  listIdeas,
  listPresets,
  readBrand,
  wipeEverything,
  writeAsset,
  writeBrand,
  writeIdea,
  writePreset,
} from './db';
import {
  migrateBrand,
  migrateIdea,
  migratePreset,
  SCHEMA_VERSION,
  type BrandRecord,
  type IdeaRecord,
  type PresetRecord,
} from './migrate';

export interface BackupFile {
  app: 'hits-forro-studio';
  schemaVersion: number;
  exportedAt: string;
  brand: BrandRecord | null;
  presets: PresetRecord[];
  ideas: IdeaRecord[];
  /** Logos e miniaturas, todas em base64. */
  assets: { id: string; name: string; w: number; h: number; dataUrl: string }[];
}

export type ImportMode = 'replace' | 'merge';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('falha ao ler o arquivo'));
    reader.readAsDataURL(blob);
  });
}

export async function buildBackup(): Promise<BackupFile> {
  const [brand, presets, ideas, assets] = await Promise.all([
    readBrand(),
    listPresets(),
    listIdeas(),
    listAssets(),
  ]);
  return {
    app: 'hits-forro-studio',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    brand,
    presets,
    ideas,
    assets: await Promise.all(
      assets.map(async (a) => ({
        id: a.id,
        name: a.name,
        w: a.w,
        h: a.h,
        dataUrl: await blobToDataUrl(a.blob),
      })),
    ),
  };
}

export async function downloadBackup(): Promise<string> {
  const backup = await buildBackup();
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `hits-forro-backup-${stamp}.json`;

  const bridge = (window as unknown as { claude?: { use: (n: string) => Promise<{ save: (a: { filename: string; data: Blob }) => Promise<void> } | null> } }).claude;
  try {
    const downloads = bridge ? await bridge.use('downloads') : null;
    if (downloads) {
      await downloads.save({ filename, data: blob });
      return filename;
    }
  } catch {
    // segue para o download normal
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return filename;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export async function restoreBackup(
  file: File,
  mode: ImportMode,
): Promise<{ presets: number; ideas: number }> {
  const parsed = JSON.parse(await file.text()) as Partial<BackupFile>;
  if (parsed.app !== 'hits-forro-studio') {
    throw new Error('Este arquivo não é um backup do Hits Forró Studio.');
  }

  if (mode === 'replace') await wipeEverything();

  const brand = migrateBrand(parsed.brand);
  if (brand) await writeBrand(brand);

  const incoming = (parsed.presets ?? []).map(migratePreset).filter((p): p is PresetRecord => p !== null);
  const existing = mode === 'merge' ? new Set((await listPresets()).map((p) => p.id)) : new Set<string>();
  let count = 0;
  for (const preset of incoming) {
    if (existing.has(preset.id)) continue;
    await writePreset(preset);
    count++;
  }

  const incomingIdeas = (parsed.ideas ?? [])
    .map(migrateIdea)
    .filter((i): i is IdeaRecord => i !== null);
  const existingIdeas =
    mode === 'merge' ? new Set((await listIdeas()).map((i) => i.id)) : new Set<string>();
  let ideaCount = 0;
  for (const idea of incomingIdeas) {
    if (existingIdeas.has(idea.id)) continue;
    await writeIdea(idea);
    ideaCount++;
  }

  for (const asset of parsed.assets ?? []) {
    if (!asset?.dataUrl) continue;
    await writeAsset({
      schemaVersion: SCHEMA_VERSION,
      id: asset.id,
      name: asset.name ?? 'logo',
      blob: dataUrlToBlob(asset.dataUrl),
      w: asset.w ?? 0,
      h: asset.h ?? 0,
    });
  }

  return { presets: count, ideas: ideaCount };
}
