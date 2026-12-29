import { useState } from 'react';
import { Icon } from '../../ui/Icon';

export interface ExportedPng {
  url: string;
  filename: string;
  width: number;
  height: number;
}

/**
 * O último PNG gerado, numa linha de lista acima da barra de ação. Tocar abre
 * a imagem inteira sobre o xadrez — é a rede de segurança do iOS: se o
 * download ou o compartilhamento não abrirem, dá para segurar e salvar em Fotos
 * (frame 3).
 */
export function PngResult({ result }: { result: ExportedPng | null }) {
  const [open, setOpen] = useState(false);
  if (!result) return null;

  return (
    <>
      <button type="button" className="item item-button result-strip" onClick={() => setOpen(true)}>
        <span className="thumb">
          <img src={result.url} alt="" />
        </span>
        <span className="txt">
          <span className="cap">{result.filename}</span>
          <span className="meta">
            {result.width} × {result.height} px · toque para ver inteiro
          </span>
        </span>
        <span className="quick" aria-hidden="true">
          <Icon name="external" />
        </span>
      </button>

      {open && (
        <div className="result-overlay" role="dialog" aria-modal="true" aria-label={result.filename}>
          <div className="result-overlay-bar">
            <span>{result.filename}</span>
            <button type="button" className="btn ghost" onClick={() => setOpen(false)}>
              Fechar
            </button>
          </div>
          <div className="result-overlay-img">
            <img src={result.url} alt={result.filename} />
          </div>
          <p className="result-hint">Segure a imagem e toque em “Salvar em Fotos”.</p>
        </div>
      )}
    </>
  );
}
