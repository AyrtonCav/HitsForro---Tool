import { useLayoutEffect, useRef } from 'react';
import { M } from '../../engine/card/constants';
import { measureCard, renderCard } from '../../engine/render';
import type { CardConfig } from '../../engine/card/config';

interface Props {
  cfg: CardConfig;
  logo: HTMLImageElement | null;
}

/**
 * Prévia do cartão: o canvas é exatamente o PNG (o motor já inclui a margem),
 * escalado pela largura disponível. As marcas de corte mostram onde a margem
 * transparente termina — no fullBleed não há margem e elas somem.
 */
export function CardPreview({ cfg, logo }: Props) {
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
      if (!color || cfg.fullBleed) return;

      const inset = M * scale * dpr;
      const lw = Math.max(1, Math.round(dpr));
      const t = 10 * dpr;
      const corners: [number, number, number, number][] = [
        [inset, inset, -1, -1],
        [pxW - inset, inset, 1, -1],
        [inset, pxH - inset, -1, 1],
        [pxW - inset, pxH - inset, 1, 1],
      ];
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (const [cx, cy, sx, sy] of corners) {
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + sx * t, cy);
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx, cy + sy * t);
      }
      ctx.stroke();
      ctx.restore();
    };

    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [cfg, logo]);

  return (
    <div ref={wrapRef} className="lp">
      <canvas ref={canvasRef} role="img" aria-label="Prévia do cartão" />
    </div>
  );
}
