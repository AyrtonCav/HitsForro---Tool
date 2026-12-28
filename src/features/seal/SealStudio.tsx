import { useMemo, useState } from 'react';
import { measureSealExport, renderSeal, sealFileName, toBlob } from '../../engine/render';
import { migrateSealConfig } from '../../storage/migrate';
import { useStudioSession } from '../../storage/session';
import { useBrand } from '../brand/BrandProvider';
import { savePng } from '../export/savePng';
import { PngResult, type ExportedPng } from '../export/PngResult';
import { PresetsPanel } from '../presets/PresetsPanel';
import { usePresets } from '../presets/usePresets';
import { Panel } from '../../ui/Panel';
import { toast } from '../../ui/Toast';
import { SealForm } from './SealForm';
import { SealPreview } from './SealPreview';
import { SealStage } from './SealStage';
import { useSealConfig } from './useSealConfig';
import { useSealPreview, type StageBg } from './useSealPreview';

export function SealStudio() {
  const { config, patch, applyConfig } = useSealConfig();
  const { brand, imageFor, srcFor } = useBrand();
  const { bg, bgUrl, setBg, setBgUrl } = useSealPreview();
  const [result, setResult] = useState<ExportedPng | null>(null);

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
    else if (outcome === 'fallback') toast('Segure a imagem abaixo e toque em “Salvar em Fotos”.');
    else toast(`PNG pronto: ${filename} (${res.width} × ${res.height} px).`);
  };

  return (
    <main className="px-3 pb-8 pt-3">
      <h1 className="mb-0.5 flex items-center gap-2.5 text-[22px] font-bold">
        <img src={srcFor('seal')} alt="" className="size-[34px] rounded-full" />
        Gerador de selo de perfil
      </h1>
      <p className="mb-4 text-sm text-[var(--mut)]">
        Crie o selo (logo + nome + @ + verificado) para colocar sobre os vídeos da página. Exporta
        PNG com fundo transparente.
      </p>

      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(300px,1fr))]">
        <Panel title="Selo" className="mb-0">
          <SealPreview cfg={cfg} logo={logo} />
          <SealForm cfg={cfg} patch={patch} />
          <button
            type="button"
            onClick={onExport}
            className="mt-3.5 w-full rounded-[10px] bg-[var(--acc)] px-3.5 py-3 text-[15px] font-semibold text-[var(--accink)]"
          >
            Baixar PNG transparente
          </button>
          <p className="mt-2 text-center text-xs text-[var(--mut)]">
            {size.w} × {size.h} px · {cfg.width} px no vídeo de 1080
          </p>
        </Panel>

        <Panel title="Teste sobre o vídeo" className="mb-0">
          <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Fundo do palco"
              value={bg}
              onChange={(e) => {
                const next = e.target.value as StageBg;
                if (next === 'img' && !bgUrl) {
                  document.getElementById('bg-file')?.click();
                  return;
                }
                setBg(next);
              }}
              className="min-w-0 flex-1 rounded-[10px] border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-[16px] text-[var(--ink)]"
            >
              <option value="demo">Fundo de exemplo</option>
              <option value="xad">Transparente (xadrez)</option>
              <option value="img">Meu print / frame</option>
            </select>
            <label className="cursor-pointer rounded-[10px] border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] font-semibold">
              Enviar imagem
              <input
                id="bg-file"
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
            </label>
          </div>
          <SealStage cfg={cfg} logo={logo} />
          <p className="mt-2 text-center text-xs text-[var(--mut)]">
            Arraste o selo para posicionar. A prévia mostra o tamanho proporcional a um vídeo
            1080×1920.
          </p>
        </Panel>
      </div>

      <div className="mt-3">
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
      </div>
    </main>
  );
}
