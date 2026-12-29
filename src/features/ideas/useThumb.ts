import { useEffect, useState } from 'react';
import { readAsset } from '../../storage/db';

/**
 * URL de objeto da miniatura, memoizada por asset: a lista inteira pede a
 * mesma imagem a cada render e a leitura no IndexedDB não se repete.
 */
const cache = new Map<string, Promise<string | null>>();

export function thumbUrl(id: string): Promise<string | null> {
  let pending = cache.get(id);
  if (!pending) {
    pending = readAsset(id).then((asset) => (asset ? URL.createObjectURL(asset.blob) : null));
    cache.set(id, pending);
  }
  return pending;
}

/** Esquece (e revoga) a URL de um asset que saiu do banco. */
export function forgetThumb(id: string): void {
  const pending = cache.get(id);
  cache.delete(id);
  void pending?.then((url) => {
    if (url) URL.revokeObjectURL(url);
  });
}

export function useThumb(id: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setUrl(null);
      return;
    }
    let alive = true;
    void thumbUrl(id).then((next) => {
      if (alive) setUrl(next);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  return url;
}
