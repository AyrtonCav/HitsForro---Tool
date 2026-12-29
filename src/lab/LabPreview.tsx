import { useLayoutEffect, useRef } from 'react';
import { M } from '../engine/card/constants';
import type { CardConfig } from '../engine/card/config';
import { measureCard, renderCard } from '../engine/render';

/**
 * Como a margem transparente do PNG aparece na prévia.
 *
 * - `crop`  — marcas de corte nos cantos da área branca, apontando para fora.
 * - `frame` — retângulo tracejado exatamente onde o PNG termina.
 * - `none`  — só o cartão.
 */
export type Guide = 'crop' | 'frame' | 'none';

interface Props {
  cfg: CardConfig;
  logo: HTMLImageElement | null;
  guide?: Guide;
}

/**
 * Prévia do laboratório: o canvas é exatamente o PNG (o motor já inclui a
 * margem), escalado pela largura disponível. As guias são desenhadas por cima,
 * no canvas, lidas de `--lp-guide` — nenhuma cor literal no componente.
 */
export function LabPreview({ cfg, logo, guide = 'crop' }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const draw = () => {
      const cssW = wrap.clientWidth;
      if (!cssW) return;

      const dim = measureCard(cfg);
      const scale = cssW / dim.w;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const res = renderCard(cfg, 1, logo);
      const pxW = Math.max(1, Math.round(dim.w * scale * dpr));
      const pxH = Math.max(1, Math.round(dim.h * scale * dpr));
      if (canvas.width !== pxW) canvas.width = pxW;
      if (canvas.height !== pxH) canvas.height = pxH;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, pxW, pxH);
      ctx.drawImage(res.canvas, 0, 0, pxW, pxH);

      const color = getComputedStyle(wrap).getPropertyValue('--lp-guide').trim();
      // sem margem não há o que marcar: em fullBleed o branco vai até a borda
      if (guide === 'none' || !color || cfg.fullBleed) return;

      const inset = M * scale * dpr;
      const lw = Math.max(1, Math.round(dpr));
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;

      if (guide === 'frame') {
        ctx.setLineDash([4 * dpr, 3 * dpr]);
        ctx.strokeRect(inset + lw / 2, inset + lw / 2, pxW - 2 * inset - lw, pxH - 2 * inset - lw);
      } else {
        const t = 10 * dpr;
        const corners: [number, number, number, number][] = [
          [inset, inset, -1, -1],
          [pxW - inset, inset, 1, -1],
          [inset, pxH - inset, -1, 1],
          [pxW - inset, pxH - inset, 1, 1],
        ];
        ctx.beginPath();
        for (const [cx, cy, sx, sy] of corners) {
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + sx * t, cy);
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx, cy + sy * t);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [cfg, logo, guide]);

  return (
    <div ref={wrapRef} className="lp">
      <canvas ref={canvasRef} aria-label="Prévia do cartão" />
    </div>
  );
}
