import { useLayoutEffect, useRef } from 'react';
import { M0 } from '../../engine/seal/constants';
import { measureSeal, renderSealScaled } from '../../engine/render';
import type { SealConfig } from '../../engine/seal/config';

interface Props {
  cfg: SealConfig;
  logo: HTMLImageElement | null;
}

/**
 * Prévia ampliada da pílula. Mesma conta do `paint()` original: largura CSS
 * limitada pela coluna (até 1.35× o selo), canvas em pixels de dispositivo e
 * desenho na escala `cssW * dpr / layoutW`. As marcas de corte mostram a
 * margem do PNG (16 px com sombra, nenhuma sem).
 */
export function SealPreview({ cfg, logo }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const draw = () => {
      const avail = wrap.clientWidth;
      if (!avail) return;
      const z = measureSeal(cfg);
      const cssW = Math.min(avail, z.w * 1.35);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const scale = (cssW * dpr) / z.w;
      const res = renderSealScaled(cfg, scale, logo);
      canvas.width = res.width;
      canvas.height = res.height;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${(cssW * z.h) / z.w}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, res.width, res.height);
      ctx.drawImage(res.canvas, 0, 0);

      const color = getComputedStyle(wrap).getPropertyValue('--lp-guide').trim();
      const inset = (cfg.shadow ? M0 : 0) * scale;
      if (!color || !inset) return;

      const lw = Math.max(1, Math.round(dpr));
      const t = 8 * dpr;
      const corners: [number, number, number, number][] = [
        [inset, inset, -1, -1],
        [canvas.width - inset, inset, 1, -1],
        [inset, canvas.height - inset, -1, 1],
        [canvas.width - inset, canvas.height - inset, 1, 1],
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
      <canvas ref={canvasRef} role="img" aria-label="Prévia do selo" />
    </div>
  );
}
