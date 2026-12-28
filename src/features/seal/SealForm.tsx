import type { ReactNode } from 'react';
import type { SealConfig, SealQuality, SealTheme } from '../../engine/seal/config';
import { useBrand } from '../brand/BrandProvider';
import { Slider } from '../../ui/Slider';
import { Switch } from '../../ui/Switch';

function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="mb-2.5 block">
      <span className="mb-1 block text-[13px] text-[var(--mut)]">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  'w-full rounded-[10px] border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-[16px] text-[var(--ink)] outline-none focus-visible:border-[var(--acc)]';

const THEMES: { value: SealTheme; label: string }[] = [
  { value: 'claro', label: 'Claro (como a referência)' },
  { value: 'escuro', label: 'Escuro' },
  { value: 'azul', label: 'Azul da marca' },
];

const QUALITIES: { value: SealQuality; label: string }[] = [
  { value: 4, label: 'Máxima (4× — melhor qualidade)' },
  { value: 2, label: 'Alta (2×)' },
  { value: 1, label: 'Exata (1× — tamanho do vídeo)' },
];

interface Props {
  cfg: SealConfig;
  patch: (patch: Partial<SealConfig>) => void;
}

export function SealForm({ cfg, patch }: Props) {
  const { brand, setName, setHandle, setLogo } = useBrand();

  return (
    <>
      <Field label="Nome da página">
        <input
          type="text"
          value={brand.name}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="@ do perfil">
        <input
          type="text"
          value={brand.handle}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setHandle(e.target.value)}
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2.5">
        <Field label="Estilo">
          <select
            value={cfg.theme}
            onChange={(e) => patch({ theme: e.target.value as SealTheme })}
            className={inputClass}
          >
            {THEMES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
        <div>
          <span className="mb-1 block text-[13px] text-[var(--mut)]">Logo</span>
          <label className={`${inputClass} block cursor-pointer text-center font-semibold`}>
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
        </div>
      </div>

      <div className="mt-2">
        <Slider
          id="alpha"
          label="Transparência do fundo do selo"
          value={Math.round(cfg.alpha * 100)}
          min={50}
          max={100}
          step={1}
          unit="%"
          onChange={(v) => patch({ alpha: v / 100 })}
        />
        <Slider
          id="seal-width"
          label="Largura do selo no vídeo (px, vídeo de 1080 de largura)"
          value={cfg.width}
          min={160}
          max={700}
          step={1}
          unit="px"
          onChange={(width) => patch({ width })}
        />
      </div>

      <div className="mt-1">
        <Switch
          id="ver"
          label="Selo de verificado"
          checked={cfg.verified}
          onChange={(verified) => patch({ verified })}
        />
        <Switch
          id="shd"
          label="Sombra sutil"
          checked={cfg.shadow}
          onChange={(shadow) => patch({ shadow })}
        />
      </div>

      <Field label="Resolução do PNG">
        <select
          value={String(cfg.quality)}
          onChange={(e) => patch({ quality: Number(e.target.value) as SealQuality })}
          className={inputClass}
        >
          {QUALITIES.map((q) => (
            <option key={q.value} value={q.value}>
              {q.label}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}
