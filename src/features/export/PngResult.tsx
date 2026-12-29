import { useState } from 'react';

export interface ExportedPng {
  url: string;
  filename: string;
  width: number;
  height: number;
}

/**
 * O último PNG gerado, numa faixa acima da ação. Tocar abre a imagem inteira
 * sobre o xadrez — é a rede de segurança do iOS: se o download ou o
 * compartilhamento não abrirem, dá para segurar e salvar em Fotos.
 */
export function PngResult({ result }: { result: ExportedPng | null }) {
  const [open, setOpen] = useState(false);
  if (!result) return null;

  return (
    <>
      <button type="button" className="result-strip" onClick={() => setOpen(true)}>
        <span className="result-thumb">
          <img src={result.url} alt="" />
        </span>
        <span className="result-text">
          {result.filename}
          <em>
            {result.width} × {result.height} px · toque para ver inteiro
          </em>
        </span>
      </button>

      {open && (
        <div className="result-overlay" role="dialog" aria-modal="true" aria-label={result.filename}>
          <div className="result-overlay-bar">
            <span>{result.filename}</span>
            <button type="button" className="link-btn ink" onClick={() => setOpen(false)}>
              Fechar
            </button>
          </div>
          <div className="checker result-overlay-img">
            <img src={result.url} alt={result.filename} />
          </div>
          <p className="result-hint">Segure a imagem e toque em “Salvar em Fotos”.</p>
        </div>
      )}
    </>
  );
}
