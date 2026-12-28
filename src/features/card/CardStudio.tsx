import { useMemo, useState } from 'react';
import { measureCard, renderCard, toBlob, cardFileName, type Quality } from '../../engine/render';
import { migrateCardConfig } from '../../storage/migrate';
import { useStudioSession } from '../../storage/session';
import { useBrand } from '../brand/BrandProvider';
import { savePng } from '../export/savePng';
import { PngResult, type ExportedPng } from '../export/PngResult';
import { PresetsPanel } from '../presets/PresetsPanel';
import { usePresets } from '../presets/usePresets';
import { Panel } from '../../ui/Panel';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { toast } from '../../ui/Toast';
import { CardForm } from './CardForm';
import { CardPreview } from './CardPreview';
import { useCardConfig } from './useCardConfig';

const VERSIONS = [
  { value: '1' as const, label: 'Versão 01' },
  { value: '2' as const, label: 'Versão 02' },
];

const QUALITIES = [
  { value: '1', label: '1× Normal' },
  { value: '2', label: '2× Alta' },
  { value: '3', label: '3× Máxima' },
];

export function CardStudio() {
  const { config, quality, patch, setVersion, restoreDefaults, setQuality, applyConfig } =
    useCardConfig();
  const { brand, imageFor } = useBrand();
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
    else if (outcome === 'fallback') toast('Segure a imagem abaixo e toque em “Salvar em Fotos”.');
    else toast(`PNG pronto: ${filename} (${res.width} × ${res.height} px).`);
  };

  return (
    <div className="pb-[calc(96px+env(safe-area-inset-bottom,0px))]">
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-10 border-b border-[var(--line)] bg-[var(--bg)] px-3 pb-2 pt-2.5">
        <SegmentedControl
          label="Versão do cartão"
          value={String(config.version)}
          options={VERSIONS}
          onChange={(v) => setVersion(v === '1' ? 1 : 2)}
        />
        <div className="checker mt-2 rounded-xl p-2">
          <CardPreview cfg={cfg} logo={logo} />
        </div>
        <p className="mt-1.5 text-center text-xs text-[var(--mut)]">
          PNG transparente (com margem de 36 px) · {outW} × {outH} px
        </p>
      </header>

      <main className="px-3 pt-3">
        <CardForm cfg={cfg} patch={patch} restoreDefaults={restoreDefaults} />
        <Panel title="Presets">
          <PresetsPanel
            presets={presets.presets}
            dirty={presets.dirty}
            onSave={presets.save}
            onApply={presets.apply}
            onRemove={presets.remove}
          />
        </Panel>
        <PngResult result={result} />
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--line)] bg-[var(--bg)] px-3 pt-2.5 safe-b">
        <div className="mx-auto flex max-w-[560px] gap-2.5">
          <select
            aria-label="Qualidade do PNG"
            value={String(quality)}
            onChange={(e) => setQuality(Number(e.target.value) as Quality)}
            className="h-[50px] flex-none rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2.5 text-[var(--ink)]"
          >
            {QUALITIES.map((q) => (
              <option key={q.value} value={q.value}>
                {q.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onSave}
            className="h-[50px] flex-1 rounded-2xl bg-[var(--acc)] text-[17px] font-bold text-[var(--accink)]"
          >
            Salvar PNG
          </button>
        </div>
      </footer>
    </div>
  );
}
