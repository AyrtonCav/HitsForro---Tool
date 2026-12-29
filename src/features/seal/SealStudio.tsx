import { useRef, useState } from 'react';
import { DEFAULT_SEAL, type SealQuality, type SealTheme } from '../../engine/seal/config';
import { measureSealExport, renderSeal, sealFileName, toBlob } from '../../engine/render';
import type { RouteId } from '../../app/routes';
import { TABS } from '../../app/nav';
import { migrateSealConfig } from '../../storage/migrate';
import { writeSession } from '../../storage/db';
import { forgetSession, useStudioSession } from '../../storage/session';
import { useBrand } from '../brand/BrandProvider';
import { savePng } from '../export/savePng';
import { PngResult, type ExportedPng } from '../export/PngResult';
import { PresetsSheet } from '../presets/PresetsSheet';
import { usePresets } from '../presets/usePresets';
import { ActionBar, BarButton, QualityButton } from '../../ui/ActionBar';
import { Chip } from '../../ui/Chip';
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
import { SealPreview } from './SealPreview';
import { SealStage } from './SealStage';
import { useSealConfig } from './useSealConfig';
import { useSealPreview, type StageBg } from './useSealPreview';

const THEMES: readonly { value: SealTheme; label: string }[] = [
  { value: 'claro', label: 'Claro' },
  { value: 'escuro', label: 'Escuro' },
  { value: 'azul', label: 'Azul' },
];

const BGS: readonly { value: StageBg; label: string }[] = [
  { value: 'demo', label: 'Exemplo' },
  { value: 'xad', label: 'Transparente' },
  { value: 'img', label: 'Imagem' },
];

const QUALITIES: readonly SealQuality[] = [1, 2, 4];

export function SealStudio({ onNavigate }: { onNavigate: (id: RouteId) => void }) {
  const { config, patch, applyConfig } = useSealConfig();
  const { brand, srcFor, imageFor, setName, setHandle, setLogo, clearLogo } = useBrand();
  const { bg, bgUrl, setBg, setBgUrl } = useSealPreview();
  const presets = usePresets({ kind: 'seal', config, applyConfig });
  const [sheet, setSheet] = useState<'presets' | null>(null);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ExportedPng | null>(null);
  const bgFile = useRef<HTMLInputElement | null>(null);

  useStudioSession({
    studio: 'seal',
    config,
    apply: applyConfig,
    migrate: migrateSealConfig,
  });

  // marca global: nome e @ são os mesmos nos dois estúdios
  const cfg = { ...config, name: brand.name, handle: brand.handle };
  const logo = imageFor('seal');
  const size = measureSealExport(cfg);

  const qualityOptions = QUALITIES.map((q) => {
    const s = measureSealExport({ ...cfg, quality: q });
    return {
      value: String(q),
      label: `${q}×`,
      sub: `${s.w} × ${s.h} px`,
    };
  });

  const onExport = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = renderSeal(cfg, cfg.quality, logo);
      const blob = await toBlob(res);
      const filename = sealFileName(cfg, res.width);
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

  const pickBg = () => {
    if (!bgUrl) {
      bgFile.current?.click();
      return;
    }
    setBg('img');
  };

  return (
    <>
      <TopBar
        title="Selo"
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

      <div className="scroll">
        <SealPreview cfg={cfg} logo={logo} />

        <div className="group">
          <div className="row-inline">
            <span className="field-label">Estilo</span>
            <SegmentedControl
              label="Estilo do selo"
              value={cfg.theme}
              options={THEMES}
              disabled={busy}
              onChange={(theme) => patch({ theme })}
            />
          </div>

          <Field label="Nome da página" htmlFor="seal-name">
            <input
              className="input"
              id="seal-name"
              type="text"
              value={brand.name}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>

          <Field label="@ do perfil" htmlFor="seal-handle">
            <input
              className="input"
              id="seal-handle"
              type="text"
              value={brand.handle}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setHandle(e.target.value)}
            />
          </Field>

          <div className="row-inline">
            <span className="field-label">Logo</span>
            <span className="logo-row">
              <img src={srcFor('seal')} alt="Logo atual" className="logo-dot" />
              <label className="mini-btn">
                Trocar
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    // o original passa a recortar a logo em círculo ao trocá-la
                    void setLogo(file).then(() => patch({ clip: true }));
                    e.target.value = '';
                  }}
                />
              </label>
              {brand.logoAssetId && (
                <button type="button" className="mini-btn" onClick={() => void clearLogo()}>
                  Padrão
                </button>
              )}
            </span>
          </div>

          <Slider
            id="seal-alpha"
            label="Transparência do fundo"
            value={Math.round(cfg.alpha * 100)}
            min={50}
            max={100}
            step={1}
            unit="%"
            disabled={busy}
            onChange={(v) => patch({ alpha: v / 100 })}
          />

          <Switch
            label="Selo de verificado"
            checked={cfg.verified}
            disabled={busy}
            onChange={(verified) => patch({ verified })}
          />
          <Switch
            label="Sombra sutil"
            checked={cfg.shadow}
            disabled={busy}
            onChange={(shadow) => patch({ shadow })}
          />

          <Slider
            id="seal-width"
            label="Largura do selo no vídeo"
            value={cfg.width}
            min={160}
            max={700}
            step={1}
            unit="px"
            disabled={busy}
            hint={`Referência: vídeo de 1080 px de largura. O PNG sai com ${size.w} × ${size.h} px.`}
            onChange={(width) => patch({ width })}
          />

          <SectionHead title="Palco de teste" meta="9:16 · arraste o selo" />
          <SealStage cfg={cfg} logo={logo} />

          <div className="seg-palco">
            {BGS.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                active={bg === option.value}
                onClick={() => (option.value === 'img' ? pickBg() : setBg(option.value))}
              />
            ))}
            {bg === 'img' && bgUrl && (
              <button
                type="button"
                className="mini-btn"
                onClick={() => bgFile.current?.click()}
              >
                Trocar imagem
              </button>
            )}
          </div>

          <input
            ref={bgFile}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (bgUrl) URL.revokeObjectURL(bgUrl);
              setBgUrl(URL.createObjectURL(file));
              setBg('img');
              e.target.value = '';
            }}
          />

          <div className="spacer-lg" />
        </div>
      </div>

      <PngResult result={result} />

      <ActionBar>
        <QualityButton
          quality={cfg.quality}
          open={menu}
          disabled={busy}
          onOpen={() => setMenu(true)}
        />
        <BarButton loading={busy} onClick={() => void onExport()}>
          {busy ? 'Gerando…' : 'Salvar PNG'}
        </BarButton>
      </ActionBar>

      <TabBar
        value="selo"
        items={TABS}
        onChange={(id) => {
          if (id !== 'selo') onNavigate(id);
        }}
      />

      {menu && (
        <MenuSheet
          title="Resolução do PNG"
          value={String(cfg.quality)}
          options={qualityOptions}
          onSelect={(v) => {
            patch({ quality: Number(v) as SealQuality });
            setMenu(false);
          }}
          onClose={() => setMenu(false)}
        />
      )}

      {sheet === 'presets' && (
        <PresetsSheet
          kind="seal"
          presets={presets.presets}
          hint={`Guarda a configuração atual do selo: estilo ${cfg.theme}, ${cfg.width} px no vídeo.`}
          onSave={presets.save}
          onApply={presets.apply}
          onRemove={presets.remove}
          onReset={() => {
            useSealConfig.getState().resetStudio();
            void writeSession('seal', DEFAULT_SEAL);
            forgetSession('seal');
            toast('Estúdio do selo resetado.');
          }}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  );
}
