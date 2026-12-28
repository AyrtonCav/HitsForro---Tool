/**
 * Medição, segmentação e desenho de texto.
 *
 * CÓPIA LITERAL do motor do `reference/card.html`. Nomes, operadores, ordem de
 * operações e fallbacks são parte do contrato de pixels — ver ARQUITETURA.md §5.2.
 * Não reescreva. Não importa React, Zustand nem nada de src/ui.
 *
 * A única diferença estrutural é que o contexto de desenho é recebido por
 * parâmetro (o original fechava sobre um `ctx` global). O contexto de medição
 * (`mc`) continua sendo um canvas separado, como no original.
 */

export const FONT =
  '-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro",system-ui,"Helvetica Neue",Arial,sans-serif';

let mc: CanvasRenderingContext2D | null = null;

/** Contexto de medição — o `mc` do original. */
export function measureCtx(): CanvasRenderingContext2D {
  if (!mc) mc = document.createElement('canvas').getContext('2d')!;
  return mc;
}

/** `w + " " + fs + "px " + F` do original. */
function fontOf(w: number | string, fs: number): string {
  return w + ' ' + fs + 'px ' + FONT;
}

/** `setF(w,fs)` — define a fonte no contexto de desenho e no de medição. */
export function setFont(ctx: CanvasRenderingContext2D, w: number | string, fs: number): void {
  const f = fontOf(w, fs);
  ctx.font = f;
  measureCtx().font = f;
}

/** `setF` só para medição (`measureCard` precisa medir sem canvas de desenho). */
export function setMeasureFont(w: number | string, fs: number): void {
  measureCtx().font = fontOf(w, fs);
}

export function seg(s: string): string[] {
  return window.Intl && Intl.Segmenter
    ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map(
        (x) => x.segment,
      )
    : Array.from(s);
}

export function wLS(s: string, ls: number): number {
  return measureCtx().measureText(s).width + ls * seg(s).length;
}

export function drawLS(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  ls: number,
): void {
  if (!ls) {
    ctx.fillText(s, x, y);
    return;
  }
  let pre = '';
  seg(s).forEach((g, i) => {
    const px = measureCtx().measureText(pre + g).width - measureCtx().measureText(g).width;
    ctx.fillText(g, x + px + ls * i, y);
    pre += g;
  });
}

export function txt(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  top: number,
  lh: number,
  fs: number,
  ls: number,
): void {
  const m = measureCtx().measureText('Hg');
  const a = m.fontBoundingBoxAscent ?? fs * 0.95;
  const d = m.fontBoundingBoxDescent ?? fs * 0.24;
  drawLS(ctx, s, x, top + (lh - (a + d)) / 2 + a, ls);
}

export function wrap(t: string, max: number, ls: number): string[] {
  const out: string[] = [];
  t.split('\n').forEach((p) => {
    let cur = '';
    p.split(' ')
      .filter(Boolean)
      .forEach((w) => {
        const s = cur ? cur + ' ' + w : w;
        if (!cur || wLS(s, ls) <= max) cur = s;
        else {
          out.push(cur);
          cur = w;
        }
      });
    out.push(cur);
  });
  return out;
}
