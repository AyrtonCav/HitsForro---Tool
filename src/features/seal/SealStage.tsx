import { useEffect, useLayoutEffect, useRef } from 'react';
import { measureSeal, renderSealScaled, type SealConfig } from '../../engine/render';
import { useSealPreview } from './useSealPreview';

interface Props {
  cfg: SealConfig;
  logo: HTMLImageElement | null;
}

/**
 * Palco 9:16 com a pílula na escala real de um vídeo de 1080 de largura.
 *
 * A largura em CSS é `width * stageWidth / 1080` (o `pillCss` do original), e
 * o arrasto limita x e y a 0–1.
 */
export function SealStage({ cfg, logo }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { x, y, bg, bgUrl, setPos } = useSealPreview();
  const dragging = useRef(false);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const render = () => {
      const z = measureSeal(cfg);
      const stageW = stage.clientWidth || 320;
      const pillCss = (cfg.width * stageW) / 1080;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const cssW = (z.w * pillCss) / z.layoutW;
      const res = renderSealScaled(cfg, (cssW * dpr) / z.w, logo);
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

    render();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(render);
    ro.observe(stage);
    return () => ro.disconnect();
  }, [cfg, logo]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const move = (e: PointerEvent) => {
      if (!dragging.current) return;
      const r = stageRef.current!.getBoundingClientRect();
      setPos(
        Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
        Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
      );
    };
    const down = (e: PointerEvent) => {
      dragging.current = true;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
    };
    const up = () => {
      dragging.current = false;
      canvas.style.cursor = 'grab';
    };

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
  }, [setPos]);

  return (
    <div className="stage-holder">
      <div
        ref={stageRef}
        className={`stage${bg === 'xad' ? ' checker' : ''}${bg === 'demo' ? ' stage-demo' : ''}`}
        style={bg === 'img' && bgUrl ? { background: `url(${bgUrl}) center/cover` } : undefined}
      >
        <canvas
          ref={canvasRef}
          style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
          role="img"
          aria-label="Selo posicionado sobre o vídeo"
        />
      </div>
    </div>
  );
}
