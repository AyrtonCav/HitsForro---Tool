import { useCallback, useState } from 'react';
import type { CardConfig, Quality } from '../engine/card/config';
import { cardFileName, renderCard, toBlob } from '../engine/render';
import { savePng } from '../features/export/savePng';

/**
 * Export real do laboratório: mesma cadeia do app (motor → blob → share).
 * Cada direção mostra o retorno do seu jeito; o PNG gerado é o de verdade.
 */
export function useLabExport(cfg: CardConfig, quality: Quality, logo: HTMLImageElement | null) {
  const [status, setStatus] = useState<string | null>(null);

  const save = useCallback(async () => {
    const res = renderCard(cfg, quality, logo);
    const blob = await toBlob(res);
    const filename = cardFileName(cfg);
    const outcome = await savePng(blob, filename);
    setStatus(
      outcome === 'cancelled'
        ? 'Compartilhamento cancelado.'
        : outcome === 'fallback'
          ? 'Segure a imagem na tela para salvar.'
          : `${filename} · ${res.width} × ${res.height} px`,
    );
  }, [cfg, quality, logo]);

  return { save, status };
}
