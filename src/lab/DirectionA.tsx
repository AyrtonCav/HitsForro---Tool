import { useState } from 'react';
import { M } from '../engine/card/constants';
import { measureCard } from '../engine/render';
import { CARD_SLIDERS, type CardSliderSpec } from '../features/card/CARD_SLIDERS';
import { AutoTextarea } from './AutoTextarea';
import { LabPreview } from './LabPreview';
import { useLabCard } from './useLabCard';
import { useLabExport } from './useLabExport';

type Tab = 'texto' | 'estilo' | 'medidas';

const TABS: { id: Tab; label: string }[] = [
  { id: 'texto', label: 'Texto' },
  { id: 'estilo', label: 'Estilo' },
  { id: 'medidas', label: 'Medidas' },
];

const QUALITIES = [1, 2, 3] as const;

/**
 * Direção A — Prancheta.
 * Prévia fixa no topo, controles atrás de três abas, e cada ajuste fino mostra
 * onde está o valor padrão do design para comparar sem sair da tela.
 */
export function DirectionA({ logo }: { logo: HTMLImageElement | null }) {
  const { cfg, defaults, patch, setVersion, restore, quality, setQuality } = useLabCard();
  const { save, status } = useLabExport(cfg, quality, logo);
  const [tab, setTab] = useState<Tab>('medidas');
  const dim = measureCard(cfg);

  return (
    <div className="dA">
      <header className="dA-top">
        <span className="dA-brand">Cartão</span>
        <div className="dA-vers" role="group" aria-label="Versão do cartão">
          {([1, 2] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={cfg.version === v}
              onClick={() => setVersion(v)}
            >
              Versão {v}
            </button>
          ))}
        </div>
      </header>

      <div className="dA-stage">
        <LabPreview cfg={cfg} logo={logo} guide="crop" />
        <div className="dA-readout">
          <span>
            {dim.w} × {dim.h} px
          </span>
          <span>{cfg.fullBleed ? 'sem margem' : `margem ${M} px`}</span>
        </div>
      </div>

      <div className="dA-drawer">
        <div className="dA-tabs" role="tablist" aria-label="Grupo de controles">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="dA-body">
          {tab === 'texto' && (
            <>
              <div className="dA-field">
                <label htmlFor="a-text">Texto do cartão</label>
                <AutoTextarea
                  id="a-text"
                  value={cfg.text}
                  onChange={(e) => patch({ text: e.target.value })}
                />
              </div>
              <div className="dA-field">
                <label htmlFor="a-name">Nome da página</label>
                <input
                  id="a-name"
                  type="text"
                  value={cfg.name}
                  autoCapitalize="characters"
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </div>
              {cfg.version === 2 && (
                <div className="dA-field">
                  <label htmlFor="a-user">Usuário</label>
                  <input
                    id="a-user"
                    type="text"
                    value={cfg.user}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    onChange={(e) => patch({ user: e.target.value })}
                  />
                </div>
              )}
            </>
          )}

          {tab === 'estilo' && (
            <div className="dA-switches">
              <DASwitch
                id="a-rd"
                label="Cantos arredondados"
                checked={cfg.rounded}
                onChange={(rounded) => patch({ rounded })}
              />
              <DASwitch
                id="a-bd"
                label="Selo de verificado"
                checked={cfg.badge}
                onChange={(badge) => patch({ badge })}
              />
              <DASwitch
                id="a-sh"
                label="Sombra suave"
                checked={cfg.shadow}
                onChange={(shadow) => patch({ shadow })}
              />
              <DASwitch
                id="a-fb"
                label="Margem branca até a borda"
                checked={cfg.fullBleed}
                onChange={(fullBleed) => patch({ fullBleed })}
              />
            </div>
          )}

          {tab === 'medidas' && (
            <>
              <div className="dA-meas-head">
                <span>Ajuste fino</span>
                <button type="button" onClick={restore}>
                  Restaurar padrão
                </button>
              </div>
              {CARD_SLIDERS.map((s) => (
                <DASlider
                  key={s.id}
                  spec={s}
                  value={cfg[s.id]}
                  fallback={defaults[s.id]}
                  disabled={s.id === 'sideMargin' && cfg.fullBleed}
                  onChange={(value) => patch({ [s.id]: value })}
                />
              ))}
            </>
          )}
        </div>

        <div className="dA-actions">
          <div className="dA-quality" role="group" aria-label="Qualidade do PNG">
            {QUALITIES.map((q) => (
              <button
                key={q}
                type="button"
                aria-pressed={quality === q}
                onClick={() => setQuality(q)}
              >
                {q}×
              </button>
            ))}
          </div>
          <button type="button" className="dA-primary" onClick={() => void save()}>
            Salvar PNG
          </button>
        </div>
        {status && <p className="dA-status">{status}</p>}
      </div>
    </div>
  );
}

function DASwitch({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="dA-sw" htmlFor={id}>
      <span>{label}</span>
      <span className="dA-sw-box">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="dA-sw-track" aria-hidden="true" />
      </span>
    </label>
  );
}

function DASlider({
  spec,
  value,
  fallback,
  disabled,
  onChange,
}: {
  spec: CardSliderSpec;
  value: number;
  fallback: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  const pct = ((fallback - spec.min) / (spec.max - spec.min)) * 100;
  return (
    <div className={disabled ? 'dA-sl is-off' : 'dA-sl'}>
      <div className="dA-sl-top">
        <label htmlFor={`a-sl-${spec.id}`}>{spec.label}</label>
        <span className="dA-sl-val">
          {value}
          {spec.unit}
          {value !== fallback && (
            <em>
              padrão {fallback}
              {spec.unit}
            </em>
          )}
        </span>
      </div>
      <div className="dA-rail">
        <input
          id={`a-sl-${spec.id}`}
          type="range"
          min={spec.min}
          max={spec.max}
          step={spec.step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span
          className="dA-tick"
          aria-hidden="true"
          style={{ left: `calc(9px + (100% - 18px) * ${pct / 100})` }}
        />
      </div>
    </div>
  );
}
