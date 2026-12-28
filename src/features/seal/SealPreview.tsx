import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { measureSeal, renderSealScaled, type SealConfig } from '../../engine/render';

interface Props {
  cfg: SealConfig;
  logo: HTMLImageElement | null;
}

/**
 * Prévia ampliada da pílula. Mesma conta do `paint()` original: largura CSS
 * limitada pela coluna (200–420 px, até 1.35× o selo), canvas em pixels de
 * dispositivo e desenho na escala `cssW * dpr / layoutW`.
 */
export function SealPreview({ cfg, logo }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [avail, setAvail] = useState(360);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => setAvail(Math.max(200, Math.min(420, el.clientWidth - 36)));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const z = measureSeal(cfg);
    const cssW = Math.min(avail, z.w * 1.35);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const res = renderSealScaled(cfg, (cssW * dpr) / z.w, logo);
    canvas.width = res.width;
    canvas.height = res.height;
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${(cssW * z.h) / z.w}px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, res.width, res.height);
    ctx.drawImage(res.canvas, 0, 0);
  }, [cfg, logo, avail]);

  return (
    <div ref={wrapRef} className="checker mb-3.5 rounded-xl p-4.5">
      <canvas ref={canvasRef} className="mx-auto block" aria-label="Prévia do selo" />
    </div>
  );
}
