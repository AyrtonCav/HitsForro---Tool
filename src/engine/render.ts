/**
 * Contrato público do motor. Ver ARQUITETURA.md §5.1.
 *
 * Este arquivo — e tudo abaixo dele em `engine/` — não importa React, Zustand,
 * Tailwind nem nada de `src/ui` ou `src/features`.
 */
import { M } from './card/constants';
import type { CardConfig, Quality as CardQuality } from './card/config';
import { cardLayout, drawCard } from './card/draw';
import { makeCanvas } from './shared/canvas';

export type { CardConfig, CardVersion } from './card/config';
export type { Quality } from './card/config';

export interface RenderResult {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

/** Tamanho do PNG do cartão em `scale = 1`. */
export function measureCard(cfg: CardConfig): { w: number; h: number } {
  const L = cardLayout(cfg);
  return { w: L.S.w + 2 * L.m + 2 * L.Mx, h: L.h + 2 * M };
}

/**
 * `renderToCanvas` do cartão: canvas novo, `setTransform(scale, …)` e desenho.
 * Idêntico ao `draw()` original, que é o contrato de pixels.
 */
export function renderCard(
  cfg: CardConfig,
  scale: CardQuality = 2,
  logo: HTMLImageElement | null = null,
): RenderResult {
  const L = cardLayout(cfg);
  const width = Math.round((L.S.w + 2 * L.m + 2 * L.Mx) * scale);
  const height = Math.round((L.h + 2 * M) * scale);
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(scale, 0, 0, scale, (L.Mx + L.m) * scale, M * scale);
  drawCard(ctx, cfg, scale, logo);
  return { canvas, width, height };
}

export function toBlob(res: RenderResult): Promise<Blob> {
  return new Promise((resolve, reject) => {
    res.canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('toBlob devolveu null'))),
      'image/png',
    );
  });
}

/** Nome do arquivo exportado — inalterado em relação ao original. */
export function cardFileName(cfg: CardConfig): string {
  return 'cartao-hits-forro-v' + cfg.version + '.png';
}
