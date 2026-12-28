import { useEffect, useState } from 'react';

const cache = new Map<string, Promise<HTMLImageElement>>();

/** Carrega (e memoiza) uma imagem. O motor só desenha quando `complete`. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  const hit = cache.get(src);
  if (hit) return hit;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('falha ao carregar ' + src));
    img.src = src;
  });
  cache.set(src, p);
  p.catch(() => cache.delete(src));
  return p;
}

export function useImage(src: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    let alive = true;
    loadImage(src)
      .then((i) => {
        if (alive) setImg(i);
      })
      .catch(() => {
        if (alive) setImg(null);
      });
    return () => {
      alive = false;
    };
  }, [src]);
  return img;
}
