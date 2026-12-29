import { useEffect, useRef, useState } from 'react';
import { AutoTextarea } from '../../ui/AutoTextarea';
import { BarButton } from '../../ui/ActionBar';
import { Field } from '../../ui/Field';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { toast } from '../../ui/Toast';
import { hasContent } from './model';
import { makeThumb, type Thumb } from './thumb';
import { useIdeas } from './useIdeas';

/**
 * Captura (folha A): legenda, link e miniatura. Um dos dois primeiros basta —
 * a regra aparece como nota, não como bloqueio duplo.
 */
export function NewIdeaSheet({ onClose }: { onClose: () => void }) {
  const create = useIdeas((s) => s.create);
  const [caption, setCaption] = useState('');
  const [source, setSource] = useState('');
  const [thumb, setThumb] = useState<Thumb | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const file = useRef<HTMLInputElement | null>(null);
  const previewRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const ready = hasContent({ caption, sourceUrl: source });

  const pickThumb = async (chosen: File) => {
    try {
      const next = await makeThumb(chosen);
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      previewRef.current = URL.createObjectURL(next.blob);
      setThumb(next);
      setPreview(previewRef.current);
    } catch {
      toast('Não foi possível ler essa imagem.');
    }
  };

  const save = async () => {
    const id = await create({ caption, sourceUrl: source, thumb });
    if (!id) {
      toast('Preencha a legenda ou o link.');
      return;
    }
    toast('Ideia salva.');
  };

  return (
    <Sheet
      title="Nova ideia"
      onClose={onClose}
      actions={
        <>
          <BarButton variant="secondary" onClick={onClose}>
            Cancelar
          </BarButton>
          <BarButton disabled={!ready} onClick={() => void save()}>
            Salvar ideia
          </BarButton>
        </>
      }
    >
      <Field label="Legenda" htmlFor="new-caption" variant="wrap">
        <AutoTextarea
          className="input multiline"
          id="new-caption"
          value={caption}
          placeholder="Cole aqui a legenda da ideia"
          onChange={(e) => setCaption(e.target.value)}
        />
      </Field>

      <Field label="Link do vídeo" htmlFor="new-url" variant="wrap">
        <input
          className="input"
          id="new-url"
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="instagram.com/reel/…"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />
      </Field>

      <div className="thumb-pick">
        <button
          type="button"
          className={`thumb${preview ? '' : ' reserved'}`}
          aria-label={preview ? 'Trocar miniatura' : 'Escolher miniatura'}
          onClick={() => file.current?.click()}
        >
          {preview ? <img src={preview} alt="" /> : <Icon name="plus" />}
        </button>
        <span>
          <span className="tp-t">{preview ? 'Miniatura escolhida' : 'Miniatura'}</span>
          <span className="tp-s">Opcional · da galeria</span>
        </span>
        {preview && (
          <button
            type="button"
            className="mini-btn"
            onClick={() => {
              if (previewRef.current) URL.revokeObjectURL(previewRef.current);
              previewRef.current = null;
              setThumb(null);
              setPreview(null);
            }}
          >
            Remover
          </button>
        )}
      </div>

      <p className="hint">Salvar exige legenda ou link. Um dos dois basta.</p>

      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          if (chosen) void pickThumb(chosen);
          e.target.value = '';
        }}
      />
    </Sheet>
  );
}
