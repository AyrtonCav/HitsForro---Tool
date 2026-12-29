import { useLayoutEffect, useRef } from 'react';
import { measureCard, renderCard } from '../../engine/render';
import type { CardConfig } from '../../engine/card/config';

interface Props {
  cfg: CardConfig;
  logo: HTMLImageElement | null;
}

/**
 * Prévia do cartão: o canvas é exatamente o PNG (o motor já inclui a margem),
 * escalado pela largura de `.preview-canvas`. As marcas de corte em barro
 * mostram a peça; no fullBleed não há margem e elas somem.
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
    };

    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [cfg, logo]);

  return (
    <div ref={wrapRef} className="preview-canvas">
      {!cfg.fullBleed && (
        <>
          <span className="crop tl" aria-hidden="true" />
          <span className="crop tr" aria-hidden="true" />
          <span className="crop bl" aria-hidden="true" />
          <span className="crop br" aria-hidden="true" />
        </>
      )}
      <canvas ref={canvasRef} role="img" aria-label="Prévia do cartão" />
    </div>
  );
}
