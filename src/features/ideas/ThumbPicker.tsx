import { useRef, type ReactNode } from 'react';

interface Props {
  src: string | null;
  onFile: (file: File) => void;
  onClear?: () => void;
  /** Linha de estado da ideia, alinhada à direita dos links. */
  meta?: ReactNode;
}

/** Miniatura grande com troca pela galeria. Sem campo de texto: só a imagem. */
export function ThumbPicker({ src, onFile, onClear, meta }: Props) {
  const input = useRef<HTMLInputElement | null>(null);

  return (
    <div>
      <div className="idea-hero">
        {src ? (
          <img src={src} alt="Miniatura da ideia" />
        ) : (
          <span className="idea-hero-empty">Sem miniatura</span>
        )}
      </div>
      <div className="hero-actions">
        <button type="button" className="link-btn ink" onClick={() => input.current?.click()}>
          {src ? 'Trocar miniatura' : 'Escolher miniatura'}
        </button>
        {src && onClear && (
          <button type="button" className="link-btn" onClick={onClear}>
            Remover
          </button>
        )}
        {meta}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = '';
        }}
      />
    </div>
  );
}
