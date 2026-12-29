import { useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_CARD, withDef } from '../../engine/card/config';
import { measureCard, renderCard, toBlob, cardFileName, type Quality } from '../../engine/render';
import { migrateCardConfig } from '../../storage/migrate';
import { useStudioSession } from '../../storage/session';
import { useBrand } from '../brand/BrandProvider';
import { savePng } from '../export/savePng';
import { PngResult, type ExportedPng } from '../export/PngResult';
import { PresetsPanel } from '../presets/PresetsPanel';
import { usePresets } from '../presets/usePresets';
import { AppBar } from '../../ui/AppBar';
import { AutoTextarea } from '../../ui/AutoTextarea';
import { Field } from '../../ui/Field';
import { Slider } from '../../ui/Slider';
import { Switch } from '../../ui/Switch';
import { Tabs } from '../../ui/Tabs';
import { TextChoice } from '../../ui/TextChoice';
import { toast } from '../../ui/Toast';
import { Screen } from '../../app/Screen';
import { CARD_SLIDERS } from './CARD_SLIDERS';
import { CardPreview } from './CardPreview';
import { useCardConfig } from './useCardConfig';

type CardTab = 'texto' | 'estilo' | 'medidas' | 'presets';

const TABS: readonly { id: CardTab; label: string }[] = [
  { id: 'texto', label: 'Texto' },
  { id: 'estilo', label: 'Estilo' },
  { id: 'medidas', label: 'Medidas' },
  { id: 'presets', label: 'Presets' },
];

const VERSIONS = [
  { value: '1', label: 'v1', ariaLabel: 'Versão 1' },
  { value: '2', label: 'v2', ariaLabel: 'Versão 2' },
];

const QUALITIES = [
  { value: '1', label: '1×', ariaLabel: '1× normal' },
  { value: '2', label: '2×', ariaLabel: '2× alta' },
  { value: '3', label: '3×', ariaLabel: '3× máxima' },
];

export function CardStudio({ nav }: { nav: ReactNode }) {
  const { config, quality, patch, setVersion, restoreDefaults, setQuality, applyConfig } =
    useCardConfig();
  const { brand, imageFor, setName, setHandle } = useBrand();
  const [tab, setTab] = useState<CardTab>('texto');
  const [result, setResult] = useState<ExportedPng | null>(null);

  useStudioSession({
    studio: 'card',
    config,
    apply: applyConfig,
    migrate: migrateCardConfig,
  });

  const presets = usePresets({ kind: 'card', config, applyConfig });

  // marca global: nome e @ são os mesmos nos dois estúdios
  const cfg = useMemo(
    () => ({ ...config, name: brand.name, user: brand.handle }),
    [config, brand.name, brand.handle],
  );

  // "padrão" de cada ajuste é o DEF da versão, aplicado pelo próprio motor
  const defaults = useMemo(() => withDef(config.version, DEFAULT_CARD), [config.version]);

  const logo = imageFor('card');
  const dim = measureCard(cfg);
  const outW = Math.round(dim.w * quality);
  const outH = Math.round(dim.h * quality);

  const onSave = async () => {
    const res = renderCard(cfg, quality, logo);
    const blob = await toBlob(res);
    const filename = cardFileName(cfg);
    const outcome = await savePng(blob, filename);
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return { url: URL.createObjectURL(blob), filename, width: res.width, height: res.height };
    });
    if (outcome === 'cancelled') toast('Compartilhamento cancelado.');
    else if (outcome === 'fallback') toast('Segure a imagem da faixa e toque em “Salvar em Fotos”.');
  };

  return (
    <Screen
      bar={
        <AppBar
          nav={nav}
          right={
            <TextChoice
              label="Versão do cartão"
              value={String(config.version)}
              options={VERSIONS}
              onChange={(v) => setVersion(v === '1' ? 1 : 2)}
            />
          }
        />
      }
      stage={
        <>
          <CardPreview cfg={cfg} logo={logo} />
          <p className="readout">
            <span>
              {outW} × {outH} px
            </span>
            <span>{cfg.fullBleed ? 'sem margem' : 'margem transparente'}</span>
          </p>
        </>
      }
      tabs={<Tabs label="Grupo de controles" panelId="card-panel" value={tab} items={TABS} onChange={setTab} />}
      panelId="card-panel"
      after={<PngResult result={result} />}
      actions={
        <>
          <TextChoice
            label="Qualidade do PNG"
            value={String(quality)}
            options={QUALITIES}
            onChange={(v) => setQuality(Number(v) as Quality)}
          />
          <button type="button" className="btn-primary" onClick={() => void onSave()}>
            Salvar PNG
          </button>
        </>
      }
    >
      {tab === 'texto' && (
        <>
          <Field label="Texto (pode usar emojis)" htmlFor="card-text">
            <AutoTextarea
              id="card-text"
              value={cfg.text}
              onChange={(e) => patch({ text: e.target.value })}
            />
          </Field>
          <Field label="Nome da página" htmlFor="card-name">
            <input
              id="card-name"
              type="text"
              value={brand.name}
              autoCapitalize="characters"
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          {cfg.version === 2 && (
            <Field label="Usuário" htmlFor="card-user">
              <input
                id="card-user"
                type="text"
                value={brand.handle}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setHandle(e.target.value)}
              />
            </Field>
          )}
        </>
      )}

      {tab === 'estilo' && (
        <div>
          <Switch
            id="card-rd"
            label="Cantos arredondados"
            checked={cfg.rounded}
            onChange={(rounded) => patch({ rounded })}
          />
          <Switch
            id="card-bd"
            label="Selo de verificado"
            checked={cfg.badge}
            onChange={(badge) => patch({ badge })}
          />
          <Switch
            id="card-sh"
            label="Sombra suave"
            checked={cfg.shadow}
            onChange={(shadow) => patch({ shadow })}
          />
          <Switch
            id="card-fb"
            label="Margem branca até a borda do vídeo"
            checked={cfg.fullBleed}
            onChange={(fullBleed) => patch({ fullBleed })}
          />
        </div>
      )}

      {tab === 'medidas' && (
        <>
          <div className="section-head">
            <span>Ajuste fino</span>
            <button type="button" className="link-btn ink" onClick={restoreDefaults}>
              Restaurar padrão
            </button>
          </div>
          {CARD_SLIDERS.map((s) => (
            <Slider
              key={s.id}
              id={`card-${s.id}`}
              label={s.label}
              value={cfg[s.id]}
              fallback={defaults[s.id]}
              min={s.min}
              max={s.max}
              step={s.step}
              unit={s.unit}
              // A margem lateral não faz sentido com a margem indo até a borda
              disabled={s.id === 'sideMargin' && cfg.fullBleed}
              onChange={(value) => patch({ [s.id]: value })}
            />
          ))}
        </>
      )}

      {tab === 'presets' && (
        <PresetsPanel
          presets={presets.presets}
          dirty={presets.dirty}
          onSave={presets.save}
          onApply={presets.apply}
          onRemove={presets.remove}
        />
      )}
    </Screen>
  );
}
