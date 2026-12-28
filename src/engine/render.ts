/**
 * Contrato público do motor. Ver ARQUITETURA.md §5.1.
 *
 * Este arquivo — e tudo abaixo dele em `engine/` — não importa React, Zustand,
 * Tailwind nem nada de `src/ui` ou `src/features`.
 */
import { M } from './card/constants';
import type { CardConfig, Quality as CardQuality } from './card/config';
import { cardLayout, drawCard } from './card/draw';
import { size as sealSize, type SealConfig, type SealQuality } from './seal/config';
import { drawSeal } from './seal/draw';
import { makeCanvas } from './shared/canvas';

export type { CardConfig, CardVersion } from './card/config';
export type { Quality } from './card/config';
export type { SealConfig, SealQuality, SealTheme } from './seal/config';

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

/**
 * Tamanho do PNG do selo em unidades base (`size()` do original), junto com a
 * largura da pílula (`layoutW`) — é ela que define a escala de prévia e export.
 *
 * A logo não entra na conta: ela é recortada dentro da pílula, então não muda
 * a caixa. O parâmetro não existe aqui de propósito — quem precisa do tamanho
 * exportado usa `measureSealExport`, que já aplica a qualidade escolhida.
 */
export function measureSeal(cfg: SealConfig): { w: number; h: number; layoutW: number } {
  const z = sealSize(cfg);
  return { w: z.w, h: z.h, layoutW: z.L.w };
}

/**
 * Desenha o selo numa escala arbitrária (`s` = pixels por unidade base).
 *
 * `renderSeal` usa por baixo; a prévia usa direto, porque ela desenha numa
 * escala que vem do tamanho da tela, não da largura de vídeo escolhida.
 */
export function renderSealScaled(
  cfg: SealConfig,
  s: number,
  logo: HTMLImageElement | null,
): RenderResult {
  const z = sealSize(cfg);
  const width = Math.round(z.w * s);
  const height = Math.round(z.h * s);
  const canvas = makeCanvas(width, height);
  drawSeal(canvas.getContext('2d')!, cfg, s, logo);
  return { canvas, width, height };
}

/** `s = width * quality / layoutW` — a escala de export do original. */
function sealScale(cfg: SealConfig, scale: SealQuality): number {
  return (cfg.width * scale) / sealSize(cfg).L.w;
}

/** Tamanho do PNG do selo, sem renderizar. */
export function measureSealExport(
  cfg: SealConfig,
  scale: SealQuality = cfg.quality,
): { w: number; h: number } {
  const z = sealSize(cfg);
  const s = sealScale(cfg, scale);
  return { w: Math.round(z.w * s), h: Math.round(z.h * s) };
}

/**
 * Export do selo, exatamente como o botão do original:
 * `s = width * quality / layoutW`, canvas de `round(z * s)`.
 *
 * `scale` é o `quality` do export. O padrão vem de `cfg.quality` porque a
 * config guarda a última escolha do seletor "Resolução do PNG".
 */
export function renderSeal(
  cfg: SealConfig,
  scale: SealQuality = cfg.quality,
  logo: HTMLImageElement | null = null,
): RenderResult {
  return renderSealScaled(cfg, sealScale(cfg, scale), logo);
}

/**
 * `selo-{slug}-{largura}px.png`. O slug é o do original — inclusive o detalhe
 * de acentos caírem no `[^a-z0-9]+` e virarem hífen (que é aparado na ponta).
 */
export function sealFileName(cfg: SealConfig, exportWidth: number): string {
  const slug =
    (cfg.name || 'selo')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'selo';
  return 'selo-' + slug + '-' + exportWidth + 'px.png';
}
