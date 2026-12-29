import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { RouteId } from '../../app/routes';
import type { IdeaRecord, IdeaUseRecord } from '../../storage/migrate';
import { AutoTextarea } from '../../ui/AutoTextarea';
import { AppBar } from '../../ui/AppBar';
import { Field } from '../../ui/Field';
import { Screen } from '../../app/Screen';
import { Switch } from '../../ui/Switch';
import { toast } from '../../ui/Toast';
import { useCardConfig } from '../card/useCardConfig';
import { FORMAT_OPTIONS, formatLabel, shortDate, todayIso, useLabel } from './model';
import { makeThumb } from './thumb';
import { useIdeas } from './useIdeas';
import { useThumb } from './useThumb';
import { ThumbPicker } from './ThumbPicker';

interface Props {
  idea: IdeaRecord;
  nav: ReactNode;
  go: (id: RouteId) => void;
}

/**
 * Detalhe/edição. A legenda base e o link salvam sozinhos (debounce curto, com
 * flush ao sair), para não existir um segundo botão primário na tela. Enquanto
 * o formulário de uso está aberto, a barra de ação passa a ser dele.
 */
export function IdeaDetail({ idea, nav, go }: Props) {
  const update = useIdeas((s) => s.update);
  const setThumb = useIdeas((s) => s.setThumb);
  const addUse = useIdeas((s) => s.addUse);
  const remove = useIdeas((s) => s.remove);
  const setView = useIdeas((s) => s.setView);

  const [caption, setCaption] = useState(idea.caption);
  const [source, setSource] = useState(idea.sourceUrl ?? '');
  const [notice, setNotice] = useState<string | null>(null);
  const [useOpen, setUseOpen] = useState(false);
  const formRef = useRef<HTMLDivElement | null>(null);
  const [draft, setDraft] = useState<IdeaUseRecord>(() => ({
    id: '',
    date: todayIso(),
    postUrl: null,
    captionUsed: null,
    note: '',
  }));

  const thumb = useThumb(idea.thumbId);
  const format = formatLabel(idea.format);

  const latest = useRef({ caption, source });
  latest.current = { caption, source };
  const ideaRef = useRef(idea);
  ideaRef.current = idea;

  useEffect(() => {
    const nextSource = source.trim() || null;
    if (caption === idea.caption && nextSource === idea.sourceUrl) return;
    const t = setTimeout(() => {
      void update(idea.id, { caption, sourceUrl: nextSource }).then((ok) => {
        setNotice(ok ? null : 'Uma ideia precisa de legenda ou de link.');
      });
    }, 400);
    return () => clearTimeout(t);
  }, [caption, source, idea.id, idea.caption, idea.sourceUrl, update]);

  // sair da tela logo depois de digitar não pode perder o texto
  useEffect(() => {
    return () => {
      const cur = ideaRef.current;
      const l = latest.current;
      const nextSource = l.source.trim() || null;
      if (l.caption !== cur.caption || nextSource !== cur.sourceUrl) {
        void update(cur.id, { caption: l.caption, sourceUrl: nextSource });
      }
    };
  }, [update]);

  useEffect(() => {
    if (useOpen) formRef.current?.scrollIntoView({ block: 'nearest' });
  }, [useOpen]);

  const pickThumb = async (file: File) => {
    try {
      const next = await makeThumb(file);
      await setThumb(idea.id, next);
    } catch {
      toast('Não foi possível ler essa imagem.');
    }
  };

  const openStudio = () => {
    useCardConfig.getState().patch({ text: idea.caption });
    toast('Legenda levada para o cartão.');
    go('cartao');
  };

  const submitUse = async () => {
    await addUse(idea.id, draft);
    setUseOpen(false);
    setDraft({ id: '', date: todayIso(), postUrl: null, captionUsed: null, note: '' });
    toast('Uso registrado.');
  };

  const confirmRemove = async () => {
    const n = idea.uses.length;
    const message =
      n === 0
        ? 'Excluir esta ideia?'
        : `Excluir esta ideia? ${n} ${n === 1 ? 'uso registrado será perdido' : 'usos registrados serão perdidos'}.`;
    if (!window.confirm(message)) return;
    await remove(idea.id);
    toast('Ideia excluída.');
  };

  return (
    <Screen
      bar={
        <AppBar
          nav={nav}
          right={
            <button type="button" className="link-btn ink" onClick={() => setView({ kind: 'list' })}>
              Voltar
            </button>
          }
        />
      }
      actions={
        useOpen ? (
          <>
            <button type="button" className="link-btn" onClick={() => setUseOpen(false)}>
              Cancelar
            </button>
            <button type="button" className="btn-primary" onClick={() => void submitUse()}>
              Registrar uso
            </button>
          </>
        ) : (
          <button type="button" className="btn-primary" onClick={openStudio}>
            Abrir no estúdio de cartão
          </button>
        )
      }
    >
      <ThumbPicker
        src={thumb}
        onFile={(file) => void pickThumb(file)}
        onClear={() => void setThumb(idea.id, null)}
        meta={
          <span className="idea-meta">
            {format && <span className="idea-format">{format}</span>}
            <span>{useLabel(idea)}</span>
          </span>
        }
      />

      <Field label="Legenda base" htmlFor="idea-caption">
        <AutoTextarea
          id="idea-caption"
          value={caption}
          placeholder="A legenda da ideia"
          onChange={(e) => setCaption(e.target.value)}
        />
      </Field>

      <Field label="Link de origem" htmlFor="idea-url">
        <input
          id="idea-url"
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

      {notice && <p className="presets-note">{notice}</p>}

      {idea.sourceUrl && (
        <p className="presets-note">
          <a href={idea.sourceUrl} target="_blank" rel="noreferrer" className="use-url">
            Abrir no Instagram
          </a>
        </p>
      )}

      <div className="section-head" style={{ marginTop: 20 }}>
        <span>Formato</span>
      </div>
      <div className="chips">
        {FORMAT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className="chip"
            aria-pressed={idea.format === option.value}
            onClick={() =>
              void update(idea.id, {
                format: idea.format === option.value ? null : option.value,
              })
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      <Switch
        id="idea-editing"
        label="Em edição"
        checked={idea.state === 'editando'}
        onChange={(on) => void update(idea.id, { state: on ? 'editando' : 'acervo' })}
      />

      <div className="section-head" style={{ marginTop: 20 }}>
        <span>Histórico</span>
        {!useOpen && (
          <button type="button" className="link-btn ink" onClick={() => setUseOpen(true)}>
            Registrar uso
          </button>
        )}
      </div>

      {useOpen && (
        <div className="use-form" ref={formRef}>
          <Field label="Data" htmlFor="use-date">
            <input
              id="use-date"
              type="date"
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
          </Field>
          <Field label="Link do que foi publicado" htmlFor="use-url">
            <input
              id="use-url"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="opcional"
              value={draft.postUrl ?? ''}
              onChange={(e) => setDraft({ ...draft, postUrl: e.target.value })}
            />
          </Field>
          <Field label="Legenda usada, se mudou" htmlFor="use-caption">
            <AutoTextarea
              id="use-caption"
              placeholder="a base continua intacta"
              value={draft.captionUsed ?? ''}
              onChange={(e) => setDraft({ ...draft, captionUsed: e.target.value })}
            />
          </Field>
          <Field label="Nota" htmlFor="use-note">
            <input
              id="use-note"
              type="text"
              placeholder="opcional"
              value={draft.note}
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
            />
          </Field>
        </div>
      )}

      {idea.uses.length === 0 ? (
        <p className="empty">Ainda não foi ao ar.</p>
      ) : (
        <ul className="uses">
          {idea.uses.map((use) => (
            <li key={use.id} className="use-row">
              <span className="use-date">{shortDate(use.date)}</span>
              {use.postUrl && (
                <a href={use.postUrl} target="_blank" rel="noreferrer" className="use-url">
                  {use.postUrl}
                </a>
              )}
              {use.captionUsed && <span className="use-alt">{use.captionUsed}</span>}
              {use.note && <span className="use-note">{use.note}</span>}
            </li>
          ))}
        </ul>
      )}

      <p style={{ marginTop: 26 }}>
        <button type="button" className="link-btn danger" onClick={() => void confirmRemove()}>
          Excluir ideia
        </button>
      </p>
    </Screen>
  );
}
