import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Screen } from '../../app/Screen';
import { AppBar } from '../../ui/AppBar';
import { AutoTextarea } from '../../ui/AutoTextarea';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/Toast';
import { hasContent } from './model';
import { makeThumb, type Thumb } from './thumb';
import { useIdeas } from './useIdeas';
import { ThumbPicker } from './ThumbPicker';

/** Captura: legenda, link e miniatura. Um dos dois primeiros basta. */
export function IdeaNew({ nav }: { nav: ReactNode }) {
  const create = useIdeas((s) => s.create);
  const setView = useIdeas((s) => s.setView);
  const [caption, setCaption] = useState('');
  const [source, setSource] = useState('');
  const [thumb, setThumb] = useState<Thumb | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const ready = hasContent({ caption, sourceUrl: source });

  const pickThumb = async (file: File) => {
    try {
      const next = await makeThumb(file);
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      previewRef.current = URL.createObjectURL(next.blob);
      setThumb(next);
      setPreview(previewRef.current);
    } catch {
      toast('Não foi possível ler essa imagem.');
    }
  };

  const clearThumb = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setThumb(null);
    setPreview(null);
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
    <Screen
      bar={
        <AppBar
          nav={nav}
          right={
            <button type="button" className="link-btn ink" onClick={() => setView({ kind: 'list' })}>
              Cancelar
            </button>
          }
        />
      }
      actions={
        <button
          type="button"
          className="btn-primary"
          disabled={!ready}
          onClick={() => void save()}
        >
          Salvar ideia
        </button>
      }
    >
      <ThumbPicker src={preview} onFile={(file) => void pickThumb(file)} onClear={clearThumb} />

      <Field label="Legenda base" htmlFor="new-caption">
        <AutoTextarea
          id="new-caption"
          value={caption}
          placeholder="Cole aqui a legenda da ideia"
          onChange={(e) => setCaption(e.target.value)}
        />
      </Field>

      <Field label="Link de origem" htmlFor="new-url">
        <input
          id="new-url"
          type="url"
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="https://instagram.com/reel/…"
          value={source}
          onChange={(e) => setSource(e.target.value)}
        />
      </Field>

      <p className="presets-note">
        Salve com a legenda, o link ou os dois. A miniatura é escolhida da galeria — o app não
        busca nada da URL.
      </p>
    </Screen>
  );
}
