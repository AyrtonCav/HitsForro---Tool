import { useEffect, useRef } from 'react';
import { renderCard, type CardConfig } from '../../engine/render';

interface Props {
  cfg: CardConfig;
  logo: HTMLImageElement | null;
}

/**
 * Prévia do cartão. Renderiza em 1× (rápido o bastante para acompanhar o
 * slider) e deixa o CSS encolher; o PNG exportado sai na qualidade escolhida.
 * Nenhuma conta de layout aqui: tudo vem do engine.
 */
export function CardPreview({ cfg, logo }: Props) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const res = renderCard(cfg, 1, logo);
    canvas.width = res.width;
    canvas.height = res.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, res.width, res.height);
    ctx.drawImage(res.canvas, 0, 0);
  }, [cfg, logo]);

  return (
    <canvas
      ref={ref}
      className="mx-auto block h-auto w-auto max-h-[26vh] max-w-full"
      aria-label="Prévia do cartão"
    />
  );
}
