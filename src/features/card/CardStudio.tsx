import { useMemo, useState } from 'react';
import { DEFAULT_CARD, withDef } from '../../engine/card/config';
import { M } from '../../engine/card/constants';
import { cardFileName, measureCard, renderCard, toBlob, type Quality } from '../../engine/render';
import type { RouteId } from '../../app/routes';
import { TABS } from '../../app/nav';
import { migrateCardConfig } from '../../storage/migrate';
import { writeSession } from '../../storage/db';
import { forgetSession, useStudioSession } from '../../storage/session';
import { useBrand } from '../brand/BrandProvider';
import { savePng } from '../export/savePng';
import { PngResult, type ExportedPng } from '../export/PngResult';
import { PresetsSheet } from '../presets/PresetsSheet';
import { usePresets } from '../presets/usePresets';
import { ActionBar, BarButton, QualityButton } from '../../ui/ActionBar';
import { AutoTextarea } from '../../ui/AutoTextarea';
import { Collapse } from '../../ui/Collapse';
import { Field } from '../../ui/Field';
import { Icon } from '../../ui/Icon';
import { MenuSheet } from '../../ui/MenuSheet';
import { SectionHead } from '../../ui/SectionHead';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { Slider } from '../../ui/Slider';
import { Switch } from '../../ui/Switch';
import { TabBar } from '../../ui/TabBar';
import { TopBar } from '../../ui/TopBar';
import { toast } from '../../ui/Toast';
import { CARD_SLIDERS } from './CARD_SLIDERS';
import { CardPreview } from './CardPreview';
import { useCardConfig } from './useCardConfig';

const VERSIONS = [
  { value: '1', label: '01', ariaLabel: 'Versão 1' },
  { value: '2', label: '02', ariaLabel: 'Versão 2' },
];

/** Acima disto a prévia vira a faixa de 52 no topo (frame 1). */
const DOCKED_AFTER = 190;

export function CardStudio({ onNavigate }: { onNavigate: (id: RouteId) => void }) {
  const { config, quality, patch, setVersion, restoreDefaults, setQuality, applyConfig } =
    useCardConfig();
  const { brand, imageFor, setName, setHandle } = useBrand();
  const [docked, setDocked] = useState(false);
  const [openFine, setOpenFine] = useState(false);
  const [sheet, setSheet] = useState<'presets' | null>(null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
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

  const changed = CARD_SLIDERS.filter((s) => cfg[s.id] !== defaults[s.id]).length;

  const qualityOptions = ([1, 2, 3] as Quality[]).map((q) => ({
    value: String(q) as string,
    label: `${q}×`,
    sub: `${Math.round(dim.w * q)} × ${Math.round(dim.h * q)}${
      q === 2 ? ' · recomendado' : q === 3 ? ' · arquivo maior' : ''
    }`,
  }));

  const onSave = async () => {
    if (busy) return;
    setBusy(true);
    try {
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
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <TopBar
        title="Cartão"
        right={
          <>
            <button
              type="button"
              className="iconbtn sm"
              aria-label="Mais opções"
              onClick={() => setSheet('presets')}
            >
              <Icon name="dots" />
            </button>
            <button
              type="button"
              className="iconbtn"
              aria-label="Ajustes"
              onClick={() => onNavigate('ajustes')}
            >
              <Icon name="gear" />
            </button>
          </>
        }
      />

      <div className="scroll" onScroll={(e) => setDocked(e.currentTarget.scrollTop > DOCKED_AFTER)}>
        <div className={`docked${docked ? ' show' : ''}`} aria-hidden={!docked}>
          <span className="d-thumb" />
          <span className="d-meta">
            Cartão · {outW} × {outH}
          </span>
          <span className="d-q">{quality}×</span>
        </div>

        <div className="preview">
          <CardPreview cfg={cfg} logo={logo} />
          <div className="readout">
            <span className="r-left">
              <span className="r-dot" aria-hidden="true" />
              {outW} × {outH} px
            </span>
            <span>{cfg.fullBleed ? 'sem margem' : `margem ${M} px`}</span>
          </div>
        </div>

        <div className="group">
          <div className="row-inline">
            <span className="field-label">Versão</span>
            <SegmentedControl
              monoed
              label="Versão do cartão"
              value={String(config.version)}
              options={VERSIONS}
              disabled={busy}
              onChange={(v) => setVersion(v === '1' ? 1 : 2)}
            />
          </div>

          <Field label="Texto" htmlFor="card-text" hint="Pode usar emojis.">
            <AutoTextarea
              className="input multiline"
              id="card-text"
              value={cfg.text}
              onChange={(e) => patch({ text: e.target.value })}
            />
          </Field>

          <Field label="Nome da página" htmlFor="card-name">
            <input
              className="input"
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
                className="input"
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

          <SectionHead title="Aparência" />

          <Switch
            label="Cantos arredondados"
            checked={cfg.rounded}
            disabled={busy}
            onChange={(rounded) => patch({ rounded })}
          />
          <Switch
            label="Selo de verificado"
            checked={cfg.badge}
            disabled={busy}
            onChange={(badge) => patch({ badge })}
          />
          <Switch
            label="Sombra suave"
            checked={cfg.shadow}
            disabled={busy}
            onChange={(shadow) => patch({ shadow })}
          />
          <Switch
            label="Margem branca até a borda"
            checked={cfg.fullBleed}
            disabled={busy}
            onChange={(fullBleed) => patch({ fullBleed })}
          />

          <div className="spacer" />

          <Collapse
            title="Ajuste fino"
            count={changed}
            open={openFine}
            onToggle={() => setOpenFine((v) => !v)}
            onRestore={restoreDefaults}
          />

          {openFine &&
            CARD_SLIDERS.map((s) => (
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
                disabled={busy || (s.id === 'sideMargin' && cfg.fullBleed)}
                onChange={(value) => patch({ [s.id]: value })}
              />
            ))}

          <div className="spacer-lg" />
        </div>
      </div>

      <PngResult result={result} />

      <ActionBar>
        <QualityButton
          quality={quality}
          open={menu}
          disabled={busy}
          onOpen={() => setMenu(true)}
        />
        <BarButton loading={busy} onClick={() => void onSave()}>
          {busy ? 'Gerando…' : 'Salvar PNG'}
        </BarButton>
      </ActionBar>

      <TabBar
        value="cartao"
        items={TABS}
        onChange={(id) => {
          if (id !== 'cartao') onNavigate(id);
        }}
      />

      {menu && (
        <MenuSheet
          title="Resolução do PNG"
          value={String(quality)}
          options={qualityOptions}
          onSelect={(v) => {
            setQuality(Number(v) as Quality);
            setMenu(false);
          }}
          onClose={() => setMenu(false)}
        />
      )}

      {sheet === 'presets' && (
        <PresetsSheet
          kind="card"
          presets={presets.presets}
          hint={`Guarda a configuração atual do cartão: versão 0${config.version}, ${changed} ${
            changed === 1 ? 'ajuste fora do padrão' : 'ajustes fora do padrão'
          }.`}
          onSave={presets.save}
          onApply={presets.apply}
          onRemove={presets.remove}
          onReset={() => {
            useCardConfig.getState().resetStudio();
            void writeSession('card', DEFAULT_CARD);
            // sem isto, voltar para o estúdio reaplicaria a sessão antiga
            forgetSession('card');
            toast('Estúdio do cartão resetado.');
          }}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  );
}
