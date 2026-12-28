/**
 * Globais usadas pelos testes de página:
 * - `window.__ready/__engine/__loadImage` vêm de tests/harness/engine.html
 * - `LOGO`, `cv`, `draw` e `window.__ref` existem nas páginas de reference/,
 *   que são HTML congelado e não passam pelo TypeScript.
 */

interface Rendered {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

interface EngineApi {
  renderCard: (cfg: unknown, scale: number, logo: HTMLImageElement | null) => Rendered;
  renderSeal: (cfg: unknown, scale: number, logo: HTMLImageElement | null) => Rendered;
  measureCard: (cfg: unknown) => { w: number; h: number };
  measureSeal: (cfg: unknown) => { w: number; h: number };
}

interface RefState {
  name: string;
  handle: string;
  ver: boolean;
  shd: boolean;
  theme: string;
  alpha: number;
  w: number;
  q: number;
  clip: boolean;
  logo: HTMLImageElement | null;
}

interface RefApi {
  draw: (c: CanvasRenderingContext2D, s: number) => void;
  size: () => { w: number; h: number; L: { w: number } };
  layout: () => { w: number; nw: number; M: number };
  state: RefState;
}

interface Window {
  __ready?: boolean;
  __engine?: EngineApi;
  __loadImage?: (src: string) => Promise<HTMLImageElement>;
  __ref?: RefApi;
}

declare const LOGO: HTMLImageElement;
declare const cv: HTMLCanvasElement;
declare function draw(): void;
