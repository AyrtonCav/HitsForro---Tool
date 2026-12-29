import { useState } from 'react';
import { M } from '../engine/card/constants';
import { measureCard } from '../engine/render';
import { CARD_SLIDERS, type CardSliderSpec } from '../features/card/CARD_SLIDERS';
import { AutoTextarea } from './AutoTextarea';
import { LabPreview } from './LabPreview';
import { useLabCard } from './useLabCard';
import { useLabExport } from './useLabExport';

const QUALITIES = [1, 2, 3] as const;

/**
 * Direção B — Documento.
 * A tela é uma folha: a prévia no topo com o retângulo da margem, e cada
 * medida abre no próprio lugar, com o número e o padrão do design à vista.
 * A interface não tem cor nenhuma — o único colorido da tela é o PNG.
 */
export function DirectionB({ logo }: { logo: HTMLImageElement | null }) {
  const { cfg, defaults, patch, setVersion, restore, quality, setQuality } = useLabCard();
  const { save, status } = useLabExport(cfg, quality, logo);
  const dim = measureCard(cfg);
  const [open, setOpen] = useState<CardSliderSpec['id'] | null>('width');

  return (
    <div className="dB">
      <header className="dB-top">
        <h1>Cartão</h1>
      </header>

      <div className="dB-plate">
        <LabPreview cfg={cfg} logo={logo} guide="frame" />
      </div>
      <p className="dB-caption">
        {dim.w} × {dim.h} px · margem transparente de {M} px
      </p>

      <div className="dB-vers" role="group" aria-label="Versão do cartão">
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

      <div className="dB-doc">
        <h2>Texto</h2>
        <AutoTextarea
          className="dB-text"
          aria-label="Texto do cartão"
          value={cfg.text}
          onChange={(e) => patch({ text: e.target.value })}
        />
        <label className="dB-field">
          <span>Nome da página</span>
          <input
            type="text"
            value={cfg.name}
            autoCapitalize="characters"
            onChange={(e) => patch({ name: e.target.value })}
          />
        </label>
        {cfg.version === 2 && (
          <label className="dB-field">
            <span>Usuário</span>
            <input
              type="text"
              value={cfg.user}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => patch({ user: e.target.value })}
            />
          </label>
        )}

        <h2>Aparência</h2>
        <div className="dB-toggles">
          <DBToggle
            id="b-rd"
            label="Cantos arredondados"
            checked={cfg.rounded}
            onChange={(rounded) => patch({ rounded })}
          />
          <DBToggle
            id="b-bd"
            label="Selo de verificado"
            checked={cfg.badge}
            onChange={(badge) => patch({ badge })}
          />
          <DBToggle
            id="b-sh"
            label="Sombra suave"
            checked={cfg.shadow}
            onChange={(shadow) => patch({ shadow })}
          />
          <DBToggle
            id="b-fb"
            label="Margem branca até a borda"
            checked={cfg.fullBleed}
            onChange={(fullBleed) => patch({ fullBleed })}
          />
        </div>
        <div className="dB-quality" role="group" aria-label="Qualidade do PNG">
          <span>Qualidade do PNG</span>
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

        <h2>Medidas</h2>
        <div className="dB-rows">
          {CARD_SLIDERS.map((s) => (
            <DBMeasure
              key={s.id}
              spec={s}
              value={cfg[s.id]}
              fallback={defaults[s.id]}
              disabled={s.id === 'sideMargin' && cfg.fullBleed}
              expanded={open === s.id}
              onToggle={() => setOpen((cur) => (cur === s.id ? null : s.id))}
              onChange={(value) => patch({ [s.id]: value })}
            />
          ))}
        </div>
        <button type="button" className="dB-restore" onClick={restore}>
          Restaurar todas as medidas
        </button>
      </div>

      <div className="dB-foot">
        <button type="button" className="dB-primary" onClick={() => void save()}>
          Salvar PNG · {quality}×
        </button>
        {status && <p className="dB-status">{status}</p>}
      </div>
    </div>
  );
}

function DBToggle({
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
    <label className="dB-toggle" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="dB-box" aria-hidden="true" />
    </label>
  );
}

function DBMeasure({
  spec,
  value,
  fallback,
  disabled,
  expanded,
  onToggle,
  onChange,
}: {
  spec: CardSliderSpec;
  value: number;
  fallback: number;
  disabled: boolean;
  expanded: boolean;
  onToggle: () => void;
  onChange: (value: number) => void;
}) {
  return (
    <div className={`dB-row${expanded ? ' is-open' : ''}${disabled ? ' is-off' : ''}`}>
      <button
        type="button"
        className="dB-row-head"
        aria-expanded={expanded}
        aria-controls={`b-body-${spec.id}`}
        onClick={onToggle}
        disabled={disabled}
      >
        <span className="dB-row-label">{spec.label}</span>
        <span className="dB-row-val">
          {value}
          {spec.unit}
        </span>
      </button>
      {expanded && (
        <div className="dB-row-body" id={`b-body-${spec.id}`}>
          <input
            type="range"
            aria-label={spec.label}
            min={spec.min}
            max={spec.max}
            step={spec.step}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(Number(e.target.value))}
          />
          <div className="dB-row-meta">
            <span>
              padrão {fallback}
              {spec.unit}
            </span>
            {value !== fallback && (
              <button type="button" onClick={() => onChange(fallback)}>
                voltar ao padrão
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
