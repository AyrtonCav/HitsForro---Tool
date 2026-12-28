import type { ReactNode } from 'react';
import type { CardConfig } from '../../engine/card/config';
import { useBrand } from '../brand/BrandProvider';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { Slider } from '../../ui/Slider';
import { Switch } from '../../ui/Switch';
import { CARD_SLIDERS } from './CARD_SLIDERS';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mb-3 block last:mb-0">
      <span className="mb-1.5 block text-[13px] text-[var(--mut)]">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  'w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-[var(--ink)] outline-none focus-visible:border-[var(--acc)]';

interface Props {
  cfg: CardConfig;
  patch: (patch: Partial<CardConfig>) => void;
  restoreDefaults: () => void;
}

export function CardForm({ cfg, patch, restoreDefaults }: Props) {
  const { brand, setName, setHandle } = useBrand();

  return (
    <>
      <Panel title="Conteúdo">
        <Field label="Texto (pode usar emojis)">
          <textarea
            value={cfg.text}
            rows={3}
            onChange={(e) => patch({ text: e.target.value })}
            className={`${inputClass} min-h-[88px] resize-y`}
          />
        </Field>
        <Field label="Nome da página">
          <input
            type="text"
            value={brand.name}
            autoCapitalize="characters"
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </Field>
        {cfg.version === 2 && (
          <Field label="Usuário">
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
        )}
      </Panel>

      <Panel title="Aparência">
        <Switch
          id="rd"
          label="Cantos arredondados"
          checked={cfg.rounded}
          onChange={(rounded) => patch({ rounded })}
        />
        <Switch
          id="bd"
          label="Selo de verificado"
          checked={cfg.badge}
          onChange={(badge) => patch({ badge })}
        />
        <Switch
          id="sh"
          label="Sombra suave"
          checked={cfg.shadow}
          onChange={(shadow) => patch({ shadow })}
        />
        <Switch
          id="fb"
          label="Margem branca até a borda do vídeo"
          checked={cfg.fullBleed}
          onChange={(fullBleed) => patch({ fullBleed })}
        />
      </Panel>

      <Panel
        title="Ajuste fino"
        action={
          <Button variant="ghost" onClick={restoreDefaults} className="px-0 py-1 text-sm">
            Restaurar padrão
          </Button>
        }
      >
        {CARD_SLIDERS.map((s) => (
          <Slider
            key={s.id}
            id={s.id}
            label={s.label}
            value={cfg[s.id]}
            min={s.min}
            max={s.max}
            step={s.step}
            unit={s.unit}
            // A margem lateral não faz sentido com a margem indo até a borda
            disabled={s.id === 'sideMargin' && cfg.fullBleed}
            onChange={(value) => patch({ [s.id]: value })}
          />
        ))}
      </Panel>
    </>
  );
}
