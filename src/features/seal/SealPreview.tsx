import { useLayoutEffect, useRef } from 'react';
import { measureSeal, renderSealScaled } from '../../engine/render';
import type { SealConfig } from '../../engine/seal/config';

interface Props {
  cfg: SealConfig;
  logo: HTMLImageElement | null;
}

/**
 * Prévia ampliada da pílula sobre xadrez: o PNG é transparente, então o fundo
 * mostra a transparência. A mesma conta do `paint()` original — largura CSS
 * limitada pela coluna (até 1.35× o selo), canvas em pixels de dispositivo.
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
    };

    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [cfg, logo]);

  return (
    <div className="seal-preview">
      <div ref={wrapRef} className="seal-fit">
        <canvas ref={canvasRef} role="img" aria-label="Prévia do selo" />
      </div>
    </div>
  );
}
