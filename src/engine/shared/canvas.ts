/**
 * Utilidades de canvas.
 *
 * CÓPIA LITERAL do motor do `reference/card.html` (rr) e do
 * `reference/seal.html` (hq). Congelado — ver ARQUITETURA.md §5.2.
 */

/**
 * `rr()` do cartão: caminho de retângulo arredondado, com o raio limitado a
 * metade da largura/altura. O `rr()` do selo não tem esse clamp, mas a única
 * chamada dele é `rr(c,0,0,L.w,H,H/2)` com `H/2 === r`, onde o clamp é no-op —
 * por isso os dois usam esta implementação.
 */
export function rr(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  c.beginPath();
  r = Math.min(r, w / 2, h / 2);
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

let SC: Record<string, HTMLCanvasElement> = {};

/**
 * `hq()` do selo: downscaling progressivo por metades até `px`.
 *
 * O `SC = {}` a cada chamada é um bug do original (o cache nunca acumula) e
 * faz parte do comportamento copiado: ele ainda devolve canvas memoizado em
 * chamadas consecutivas idênticas.
 */
export function imageHQ(img: HTMLImageElement, px: number): HTMLCanvasElement {
  px = Math.max(1, Math.round(px));
  const key = px + '|' + img.src.length + '|' + img.naturalWidth;
  if (SC[key]) return SC[key];
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  let src: HTMLImageElement | HTMLCanvasElement = img;
  let cw = w;
  let ch = h;
  while (cw / 2 >= px) {
    const nw = Math.floor(cw / 2);
    const nh = Math.floor(ch / 2);
    const t = document.createElement('canvas');
    t.width = nw;
    t.height = nh;
    const tc = t.getContext('2d')!;
    tc.imageSmoothingEnabled = true;
    tc.imageSmoothingQuality = 'high';
    tc.drawImage(src, 0, 0, nw, nh);
    src = t;
    cw = nw;
    ch = nh;
  }
  const o = document.createElement('canvas');
  o.width = px;
  o.height = Math.round((px * h) / w);
  const oc = o.getContext('2d')!;
  oc.imageSmoothingEnabled = true;
  oc.imageSmoothingQuality = 'high';
  oc.drawImage(src, 0, 0, o.width, o.height);
  SC = {};
  SC[key] = o;
  return o;
}
