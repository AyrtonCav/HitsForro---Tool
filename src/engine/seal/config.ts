/**
 * SealConfig + layout() — tradução direta de `layout()`/`size()` no
 * `reference/seal.html`.
 *
 * Regra 4 da arquitetura: só o que muda o PNG entra aqui. Posição do selo no
 * palco, fundo de teste e zoom ficam na store de prévia.
 */
import { D, G, H, HF, M0, NF, P, R } from './constants';

export type SealTheme = 'claro' | 'escuro' | 'azul';
export type SealQuality = 1 | 2 | 4;

export interface SealConfig {
  name: string;
  handle: string;
  /** Selo azul de verificado (`ver`). */
  verified: boolean;
  /** Sombra sutil (`shd`). */
  shadow: boolean;
  theme: SealTheme;
  /** 0.50–1.00 */
  alpha: number;
  /** Largura da pílula num vídeo de 1080 (`w`). */
  width: number;
  /** Resolução do PNG (`q`): 1, 2 ou 4. */
  quality: SealQuality;
  /** Recorte circular da logo. */
  clip: boolean;
  logoAssetId: string | null;
}

/** Estado inicial do `reference/seal.html`. */
export const DEFAULT_SEAL: SealConfig = {
  name: 'HitsForró',
  handle: '@hitsforro',
  verified: true,
  shadow: true,
  theme: 'claro',
  alpha: 0.94,
  width: 300,
  quality: 4,
  clip: false,
  logoAssetId: null,
};

let scratch: CanvasRenderingContext2D | null = null;

/** O `scratch` do original — contexto separado, só para medir. */
function scratchCtx(): CanvasRenderingContext2D {
  if (!scratch) scratch = document.createElement('canvas').getContext('2d')!;
  return scratch;
}

export function handleTxt(cfg: SealConfig): string {
  const h = cfg.handle.trim();
  return h && h.charAt(0) !== '@' ? '@' + h : h;
}

export interface SealLayout {
  /** Largura da pílula, em unidades base. */
  w: number;
  /** Largura medida do nome — posiciona o selo de verificado. */
  nw: number;
  /** Margem em volta (16 com sombra, 0 sem). */
  M: number;
}

export function layout(cfg: SealConfig): SealLayout {
  const c = scratchCtx();
  c.font = NF;
  const nw = c.measureText(cfg.name || ' ').width;
  c.font = HF;
  const hw = c.measureText(handleTxt(cfg) || ' ').width;
  const tw = Math.max(nw + (cfg.verified ? 6 + 2 * R : 0), hw);
  return { w: P + D + G + tw + 20, nw, M: cfg.shadow ? M0 : 0 };
}

/** `size()` do original. `z.h` é a altura da caixa, não da pílula. */
export function size(cfg: SealConfig): { w: number; h: number; L: SealLayout } {
  const L = layout(cfg);
  return { w: L.w + 2 * L.M, h: H + 2 * L.M, L };
}
