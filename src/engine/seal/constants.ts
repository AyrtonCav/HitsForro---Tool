/**
 * Constantes do selo — copiadas do `reference/seal.html`.
 * Congelado. Ver ARQUITETURA.md §5.4/§5.2.
 */
import type { SealTheme } from './config';

export const FONT = '-apple-system,"SF Pro Display","SF Pro Text","Helvetica Neue",Inter,Arial,sans-serif';

export const NF = '700 21px ' + FONT;
export const HF = '400 14px ' + FONT;

/** Altura da pílula em unidades base. */
export const H = 64;
/** Padding interno esquerdo. */
export const P = 8;
/** Diâmetro da logo. */
export const D = 48;
/** Espaço entre logo e texto. */
export const G = 11;
/** Raio do selo de verificado. */
export const R = 9;
/** Margem da sombra. */
export const M0 = 16;

export interface Theme {
  r: number;
  g: number;
  b: number;
  n: string;
  h: string;
}

export const THEMES: Record<SealTheme, Theme> = {
  claro: { r: 244, g: 244, b: 246, n: '#111216', h: '#6c6c74' },
  escuro: { r: 18, g: 18, b: 24, n: '#ffffff', h: '#b4b4c0' },
  azul: { r: 10, g: 26, b: 130, n: '#ffffff', h: '#c6d0ff' },
};
