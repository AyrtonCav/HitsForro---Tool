import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { SealQuality, SealTheme } from '../../engine/seal/config';
import { measureSealExport, renderSeal, sealFileName, toBlob } from '../../engine/render';
import { migrateSealConfig } from '../../storage/migrate';
import { useStudioSession } from '../../storage/session';
import { useBrand } from '../brand/BrandProvider';
import { savePng } from '../export/savePng';
import { PngResult, type ExportedPng } from '../export/PngResult';
import { PresetsPanel } from '../presets/PresetsPanel';
import { usePresets } from '../presets/usePresets';
import { AppBar } from '../../ui/AppBar';
import { Field } from '../../ui/Field';
import { Slider } from '../../ui/Slider';
import { Switch } from '../../ui/Switch';
import { Tabs } from '../../ui/Tabs';
import { TextChoice } from '../../ui/TextChoice';
import { toast } from '../../ui/Toast';
import { Screen } from '../../app/Screen';
import { SealPreview } from './SealPreview';
import { SealStage } from './SealStage';
import { useSealConfig } from './useSealConfig';
import { useSealPreview, type PreviewMode, type StageBg } from './useSealPreview';

type SealTab = 'marca' | 'estilo' | 'medida' | 'presets';

const TABS: readonly { id: SealTab; label: string }[] = [
  { id: 'marca', label: 'Marca' },
  { id: 'estilo', label: 'Estilo' },
  { id: 'medida', label: 'Medida' },
  { id: 'presets', label: 'Presets' },
];

const MODES: readonly { value: PreviewMode; label: string }[] = [
  { value: 'pilula', label: 'Pílula' },
  { value: 'video', label: 'Vídeo' },
];

const THEMES: { value: SealTheme; label: string }[] = [
  { value: 'claro', label: 'Claro (como a referência)' },
  { value: 'escuro', label: 'Escuro' },
  { value: 'azul', label: 'Azul da marca' },
];

const BGS: { value: StageBg; label: string }[] = [
  { value: 'demo', label: 'Exemplo' },
  { value: 'xad', label: 'Xadrez' },
  { value: 'img', label: 'Meu frame' },
];

const QUALITIES = [
  { value: '1', label: '1×', ariaLabel: '1× exata, tamanho do vídeo' },
  { value: '2', label: '2×', ariaLabel: '2× alta' },
  { value: '4', label: '4×', ariaLabel: '4× máxima' },
];

export function SealStudio({ nav }: { nav: ReactNode }) {
  const { config, patch, applyConfig } = useSealConfig();
  const { brand, srcFor, imageFor, setName, setHandle, setLogo, clearLogo } = useBrand();
  const { bg, bgUrl, mode, setBg, setBgUrl, setMode } = useSealPreview();
  const [tab, setTab] = useState<SealTab>('marca');
  const [result, setResult] = useState<ExportedPng | null>(null);
  const bgFile = useRef<HTMLInputElement | null>(null);

  useStudioSession({
    studio: 'seal',
    config,
    apply: applyConfig,
    migrate: migrateSealConfig,
  });

  const presets = usePresets({ kind: 'seal', config, applyConfig });

  // marca global: nome e @ são os mesmos nos dois estúdios
  const cfg = useMemo(
    () => ({ ...config, name: brand.name, handle: brand.handle }),
    [config, brand.name, brand.handle],
  );

  const logo = imageFor('seal');
  const size = measureSealExport(cfg);

  const onExport = async () => {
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
  };

  const stage =
    mode === 'pilula' ? (
      <>
        <SealPreview cfg={cfg} logo={logo} />
        <p className="readout">
          <span>
            {size.w} × {size.h} px
          </span>
          <span>{cfg.shadow ? 'margem transparente' : 'sem margem'}</span>
        </p>
      </>
    ) : (
      <>
        <SealStage cfg={cfg} logo={logo} />
        <div className="stage-tools">
          <TextChoice
            label="Fundo do palco"
            value={bg}
            options={BGS}
            onChange={(next) => {
              if (next === 'img' && !bgUrl) {
                bgFile.current?.click();
                return;
              }
              setBg(next);
            }}
          />
          <button type="button" className="link-btn" onClick={() => bgFile.current?.click()}>
            Enviar imagem
          </button>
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
        </div>
        <p className="readout">
          <span>
            {size.w} × {size.h} px
          </span>
          <span>{cfg.width} px no vídeo</span>
        </p>
        <p className="stage-hint">Arraste o selo para posicionar.</p>
      </>
    );

  return (
    <Screen
      bar={<AppBar nav={nav} right={<TextChoice label="Prévia" value={mode} options={MODES} onChange={setMode} />} />}
      stage={stage}
      tabs={
        <Tabs label="Grupo de controles" panelId="seal-panel" value={tab} items={TABS} onChange={setTab} />
      }
      panelId="seal-panel"
      after={<PngResult result={result} />}
      actions={
        <>
          <TextChoice
            label="Resolução do PNG"
            value={String(cfg.quality)}
            options={QUALITIES}
            onChange={(q) => patch({ quality: Number(q) as SealQuality })}
          />
          <button type="button" className="btn-primary" onClick={() => void onExport()}>
            Salvar PNG
          </button>
        </>
      }
    >
      {tab === 'marca' && (
        <>
          <Field label="Nome da página" htmlFor="seal-name">
            <input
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
              id="seal-handle"
              type="text"
              value={brand.handle}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setHandle(e.target.value)}
            />
          </Field>
          <div className="brand-row">
            <img src={srcFor('seal')} alt="Logo atual" className="brand-logo" />
            <label className="link-btn ink">
              Trocar logo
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
              <button type="button" className="link-btn" onClick={() => void clearLogo()}>
                Usar logo padrão
              </button>
            )}
          </div>
        </>
      )}

      {tab === 'estilo' && (
        <>
          <div className="section-head">
            <span>Estilo da pílula</span>
          </div>
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              className="pick"
              aria-pressed={cfg.theme === t.value}
              onClick={() => patch({ theme: t.value })}
            >
              <span>{t.label}</span>
              <span className="pick-dot" aria-hidden="true" />
            </button>
          ))}

          <Slider
            id="seal-alpha"
            label="Transparência do fundo do selo"
            value={Math.round(cfg.alpha * 100)}
            min={50}
            max={100}
            step={1}
            unit="%"
            onChange={(v) => patch({ alpha: v / 100 })}
          />

          <div className="section-head" style={{ marginTop: 14 }}>
            <span>Sobre a pílula</span>
          </div>
          <Switch
            id="seal-ver"
            label="Selo de verificado"
            checked={cfg.verified}
            onChange={(verified) => patch({ verified })}
          />
          <Switch
            id="seal-shd"
            label="Sombra sutil"
            checked={cfg.shadow}
            onChange={(shadow) => patch({ shadow })}
          />
        </>
      )}

      {tab === 'medida' && (
        <>
          <Slider
            id="seal-width"
            label="Largura do selo (vídeo de 1080 de largura)"
            value={cfg.width}
            min={160}
            max={700}
            step={1}
            unit="px"
            onChange={(width) => patch({ width })}
          />
          <p className="presets-note">O PNG sai com {size.w} × {size.h} px.</p>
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
