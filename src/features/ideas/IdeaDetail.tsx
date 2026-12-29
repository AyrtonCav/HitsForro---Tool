import { useEffect, useRef, useState } from 'react';
import type { IdeaRecord, IdeaUseRecord } from '../../storage/migrate';
import type { RouteId } from '../../app/routes';
import { ActionBar, BarButton } from '../../ui/ActionBar';
import { ActionRow } from '../../ui/ActionRow';
import { AutoTextarea } from '../../ui/AutoTextarea';
import { Chip } from '../../ui/Chip';
import { Dialog } from '../../ui/Dialog';
import { Field } from '../../ui/Field';
import { Icon } from '../../ui/Icon';
import { LinkRow } from '../../ui/LinkRow';
import { SectionLabel } from '../../ui/SectionHead';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { Sheet } from '../../ui/Sheet';
import { TopBar } from '../../ui/TopBar';
import { toast } from '../../ui/Toast';
import { useCardConfig } from '../card/useCardConfig';
import { FORMAT_OPTIONS, shortDate, todayIso, useLabel } from './model';
import { makeThumb } from './thumb';
import { useIdeas } from './useIdeas';
import { useThumb } from './useThumb';

interface Props {
  idea: IdeaRecord;
  onNavigate: (id: RouteId) => void;
  onBack: () => void;
}

const STATES = [
  { value: 'acervo', label: 'No acervo' },
  { value: 'editando', label: 'Em edição' },
] as const;

/**
 * Detalhe (frame 8). A legenda base e o link salvam sozinhos (debounce curto,
 * com flush ao sair) — não existe segundo botão primário na tela. O destrutivo
 * é linha vermelha no fim, longe do polegar e da ação primária.
 */
export function IdeaDetail({ idea, onNavigate, onBack }: Props) {
  const update = useIdeas((s) => s.update);
  const setThumb = useIdeas((s) => s.setThumb);
  const addUse = useIdeas((s) => s.addUse);
  const remove = useIdeas((s) => s.remove);

  const [caption, setCaption] = useState(idea.caption);
  const [source, setSource] = useState(idea.sourceUrl ?? '');
  const [notice, setNotice] = useState<string | null>(null);
  const [editLink, setEditLink] = useState(false);
  const [useOpen, setUseOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [draft, setDraft] = useState<IdeaUseRecord>(() => ({
    id: '',
    date: todayIso(),
    postUrl: null,
    captionUsed: null,
    note: '',
  }));

  const thumb = useThumb(idea.thumbId);
  const file = useRef<HTMLInputElement | null>(null);
  const [draftSource, setDraftSource] = useState(idea.sourceUrl ?? '');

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

  const pickThumb = async (chosen: File) => {
    try {
      const next = await makeThumb(chosen);
      await setThumb(idea.id, next);
    } catch {
      toast('Não foi possível ler essa imagem.');
    }
  };

  const openStudio = () => {
    useCardConfig.getState().patch({ text: idea.caption });
    toast('Legenda levada para o cartão.');
    onNavigate('cartao');
  };

  const submitUse = async () => {
    await addUse(idea.id, draft);
    setUseOpen(false);
    setDraft({ id: '', date: todayIso(), postUrl: null, captionUsed: null, note: '' });
    toast('Uso registrado.');
  };

  const confirmRemove = async () => {
    setRemoving(false);
    await remove(idea.id);
    toast('Ideia excluída.');
  };

  const n = idea.uses.length;

  return (
    <>
      <TopBar context="Acervo" onBack={onBack} />

      <div className="scroll">
        <div className="big-thumb idea-hero">
          {thumb ? (
            <img src={thumb} alt="Miniatura da ideia" />
          ) : (
            <span className="play" aria-hidden="true">
              <Icon name="play" />
            </span>
          )}
          <button
            type="button"
            className="swap"
            onClick={() => file.current?.click()}
            aria-label={thumb ? 'Trocar miniatura' : 'Escolher miniatura'}
          >
            <Icon name="camera" />
            {thumb ? 'Trocar' : 'Miniatura'}
          </button>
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
        </div>

        <SectionLabel title="Legenda base" meta="nunca é sobrescrita" />
        <div className="editable">
          <AutoTextarea
            id="idea-caption"
            value={caption}
            placeholder="A legenda da ideia"
            onChange={(e) => setCaption(e.target.value)}
          />
        </div>

        <div className="group">
          {editLink ? (
            <Field label="Link de origem" htmlFor="idea-url">
              <input
                className="input"
                id="idea-url"
                type="url"
                inputMode="url"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="https://instagram.com/reel/…"
                value={draftSource}
                onChange={(e) => setDraftSource(e.target.value)}
                onBlur={() => {
                  setSource(draftSource);
                  setEditLink(false);
                }}
              />
            </Field>
          ) : (
            <LinkRow
              url={idea.sourceUrl}
              onEdit={() => {
                setDraftSource(idea.sourceUrl ?? '');
                setEditLink(true);
              }}
            />
          )}
          {notice && <p className="hint">{notice}</p>}
        </div>

        <div className="chiprow">
          {FORMAT_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              active={idea.format === option.value}
              onClick={() =>
                void update(idea.id, {
                  format: idea.format === option.value ? null : option.value,
                })
              }
            />
          ))}
        </div>

        <div className="group">
          <div className="row-inline">
            <span className="field-label">Estado</span>
            <SegmentedControl
              label="Estado de trabalho"
              value={idea.state}
              options={STATES}
              onChange={(state) => void update(idea.id, { state })}
            />
          </div>
        </div>

        <SectionLabel title="Histórico" meta={`${n} ${n === 1 ? 'uso' : 'usos'}`} />

        {n === 0 ? (
          <p className="hint" style={{ padding: '0 20px' }}>
            Ainda não foi ao ar — {useLabel(idea)}.
          </p>
        ) : (
          <div className="timeline">
            {idea.uses.map((use) => (
              <div key={use.id} className="use">
                <span className="date use-date">{shortDate(use.date)}</span>
                <div className="body2">
                  {use.captionUsed && <div className="note use-alt">{use.captionUsed}</div>}
                  {(use.postUrl || use.note) && (
                    <div className="sub">
                      {use.postUrl && (
                        <a href={use.postUrl} target="_blank" rel="noreferrer" className="use-url">
                          {use.postUrl.replace(/^https?:\/\/(www\.)?/, '')}
                        </a>
                      )}
                      {use.note && <span className="use-note">{use.note}</span>}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="group">
          <div className="spacer" />
          <ActionRow icon="card" label="Abrir no estúdio de cartão" onClick={openStudio} />
          <ActionRow icon="trash" label="Excluir ideia" danger onClick={() => setRemoving(true)} />
          <div className="spacer" />
        </div>

        <div className="spacer-lg" />
      </div>

      <ActionBar>
        <BarButton onClick={() => setUseOpen(true)}>Registrar uso</BarButton>
      </ActionBar>

      {useOpen && (
        <Sheet
          title="Registrar uso"
          onClose={() => setUseOpen(false)}
          actions={<BarButton onClick={() => void submitUse()}>Registrar</BarButton>}
        >
          <Field label="Data" htmlFor="use-date" variant="wrap">
            <input
              className="input"
              id="use-date"
              type="date"
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
          </Field>
          <Field label="Link do que foi publicado" htmlFor="use-url" variant="wrap">
            <input
              className="input"
              id="use-url"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Opcional"
              value={draft.postUrl ?? ''}
              onChange={(e) => setDraft({ ...draft, postUrl: e.target.value })}
            />
          </Field>
          <Field
            label="Legenda usada nesta publicação"
            htmlFor="use-caption"
            variant="wrap"
            hint="A legenda base não é alterada."
          >
            <AutoTextarea
              className="input multiline"
              id="use-caption"
              placeholder="Opcional — só se diferir da base"
              value={draft.captionUsed ?? ''}
              onChange={(e) => setDraft({ ...draft, captionUsed: e.target.value })}
            />
          </Field>
          <Field label="Nota" htmlFor="use-note" variant="wrap">
            <input
              className="input"
              id="use-note"
              type="text"
              placeholder="Ex.: cortei no terceiro parágrafo"
              value={draft.note}
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
            />
          </Field>
        </Sheet>
      )}

      {removing && (
        <Dialog
          title="Excluir esta ideia?"
          message={
            n === 0
              ? 'Ela não tem registros de uso. A exclusão não pode ser desfeita.'
              : `Ela tem ${n} ${n === 1 ? 'registro de uso' : 'registros de uso'}. Todos serão apagados junto, e isso não pode ser desfeito.`
          }
          confirmLabel={n === 0 ? 'Excluir ideia' : `Excluir ideia e ${n} ${n === 1 ? 'uso' : 'usos'}`}
          onConfirm={() => void confirmRemove()}
          onCancel={() => setRemoving(false)}
        />
      )}
    </>
  );
}
