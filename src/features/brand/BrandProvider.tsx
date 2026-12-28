import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { readAsset, readBrand, removeAsset, writeAsset, writeBrand } from '../../storage/db';
import { SCHEMA_VERSION, type BrandRecord } from '../../storage/migrate';
import { BUILT_IN_LOGO, DEFAULT_HANDLE, DEFAULT_NAME, type LogoKind } from './defaults';
import { useImage } from './useImage';

interface BrandContextValue {
  brand: BrandRecord;
  ready: boolean;
  /** Imagem já carregada, pronta para o motor. */
  imageFor: (kind: LogoKind) => HTMLImageElement | null;
  srcFor: (kind: LogoKind) => string;
  setName: (name: string) => void;
  setHandle: (handle: string) => void;
  setLogo: (file: File) => Promise<void>;
  clearLogo: () => Promise<void>;
}

const BrandContext = createContext<BrandContextValue | null>(null);

const seed = (): BrandRecord => ({
  schemaVersion: SCHEMA_VERSION,
  name: DEFAULT_NAME,
  handle: DEFAULT_HANDLE,
  logoAssetId: null,
});

export function BrandProvider({ children }: { children: ReactNode }) {
  const [brand, setBrand] = useState<BrandRecord>(seed);
  const [assetUrl, setAssetUrl] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const stored = await readBrand();
      const next = stored ?? seed();
      if (!stored) await writeBrand(next);
      let url: string | null = null;
      if (next.logoAssetId) {
        const asset = await readAsset(next.logoAssetId);
        if (asset) url = URL.createObjectURL(asset.blob);
      }
      if (!alive) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      setBrand(next);
      setAssetUrl(url);
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const srcFor = useCallback(
    (kind: LogoKind) => assetUrl ?? BUILT_IN_LOGO[kind],
    [assetUrl],
  );

  const cardSrc = srcFor('card');
  const sealSrc = srcFor('seal');
  const cardImage = useImage(cardSrc);
  const sealImage = useImage(sealSrc);

  const persist = useCallback((next: BrandRecord) => {
    setBrand(next);
    void writeBrand(next);
  }, []);

  const setName = useCallback((name: string) => persist({ ...brand, name }), [brand, persist]);
  const setHandle = useCallback(
    (handle: string) => persist({ ...brand, handle }),
    [brand, persist],
  );

  const setLogo = useCallback(
    async (file: File) => {
      const bitmap = await createImageBitmap(file).catch(() => null);
      const id = crypto.randomUUID();
      await writeAsset({
        schemaVersion: SCHEMA_VERSION,
        id,
        name: file.name,
        blob: file,
        w: bitmap?.width ?? 0,
        h: bitmap?.height ?? 0,
      });
      bitmap?.close();
      const previous = brand.logoAssetId;
      const url = URL.createObjectURL(file);
      setAssetUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return url;
      });
      persist({ ...brand, logoAssetId: id });
      if (previous) await removeAsset(previous).catch(() => undefined);
    },
    [brand, persist],
  );

  const clearLogo = useCallback(async () => {
    const previous = brand.logoAssetId;
    setAssetUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    persist({ ...brand, logoAssetId: null });
    if (previous) await removeAsset(previous).catch(() => undefined);
  }, [brand, persist]);

  const value = useMemo<BrandContextValue>(
    () => ({
      brand,
      ready,
      srcFor,
      imageFor: (kind) => (kind === 'card' ? cardImage : sealImage),
      setName,
      setHandle,
      setLogo,
      clearLogo,
    }),
    [brand, ready, srcFor, cardImage, sealImage, setName, setHandle, setLogo, clearLogo],
  );

  return <BrandContext.Provider value={value}>{children}</BrandContext.Provider>;
}

export function useBrand(): BrandContextValue {
  const ctx = useContext(BrandContext);
  if (!ctx) throw new Error('useBrand precisa estar dentro de <BrandProvider>');
  return ctx;
}
