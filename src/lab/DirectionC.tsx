import { useState } from 'react';
import { M } from '../engine/card/constants';
import type { CardConfig } from '../engine/card/config';
import { measureCard } from '../engine/render';
import { CARD_SLIDERS, type CardSliderSpec } from '../features/card/CARD_SLIDERS';
import { AutoTextarea } from './AutoTextarea';
import { LabPreview } from './LabPreview';
import { useLabCard } from './useLabCard';
import { useLabExport } from './useLabExport';

type ChipKey = 'rounded' | 'badge' | 'shadow' | 'fullBleed';

const CHIPS: { key: ChipKey; label: string; full: string }[] = [
  { key: 'rounded', label: 'Cantos', full: 'Cantos arredondados' },
  { key: 'badge', label: 'Verificado', full: 'Selo de verificado' },
  { key: 'shadow', label: 'Sombra', full: 'Sombra suave' },
  { key: 'fullBleed', label: 'Margem até a borda', full: 'Margem branca até a borda' },
];

function flip(cfg: CardConfig, key: ChipKey): Partial<CardConfig> {
  switch (key) {
    case 'rounded':
      return { rounded: !cfg.rounded };
    case 'badge':
      return { badge: !cfg.badge };
    case 'shadow':
      return { shadow: !cfg.shadow };
    case 'fullBleed':
      return { fullBleed: !cfg.fullBleed };
  }
}

/**
 * Direção C — Bancada.
 * Uma tela sem rolagem: prévia em cima, os dez ajustes como uma grade de
 * instrumentos e as opções liga/desliga como teclas. Texto e nome abrem uma
 * folha sobre a grade, porque digitá-los na grade não cabe.
 */
export function DirectionC({ logo }: { logo: HTMLImageElement | null }) {
  const { cfg, patch, setVersion, restore, quality, setQuality } = useLabCard();
  const { save, status } = useLabExport(cfg, quality, logo);
  const [sheet, setSheet] = useState(false);
  const dim = measureCard(cfg);

  return (
    <div className="dC">
      <header className="dC-top">
        <span className="dC-brand">Cartão</span>
        <div className="dC-top-end">
          <button
            type="button"
            className="dC-restore"
            aria-label="Restaurar os ajustes padrão da versão"
            onClick={restore}
          >
            Restaurar padrão
          </button>
          <div className="dC-vers" role="group" aria-label="Versão do cartão">
            {([1, 2] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={cfg.version === v}
                onClick={() => setVersion(v)}
              >
                v{v}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="dC-stage">
        <LabPreview cfg={cfg} logo={logo} guide="crop" />
        <span className="dC-note">
          {dim.w} × {dim.h} px · margem {cfg.fullBleed ? 0 : M} px
        </span>
      </div>

      <div className="dC-main">
        <div className="dC-grid">
          <button type="button" className="dC-tile dC-tile--text" onClick={() => setSheet(true)}>
            <span className="dC-tile-key">Texto</span>
            <span className="dC-tile-prev">{cfg.text}</span>
          </button>
          <button type="button" className="dC-tile dC-tile--name" onClick={() => setSheet(true)}>
            <span className="dC-tile-key">Nome</span>
            <span className="dC-tile-prev">{cfg.name}</span>
          </button>

          {CARD_SLIDERS.map((s) => (
            <DCKnob
              key={s.id}
              spec={s}
              value={cfg[s.id]}
              disabled={s.id === 'sideMargin' && cfg.fullBleed}
              onChange={(value) => patch({ [s.id]: value })}
            />
          ))}
        </div>

        <div className="dC-chips" role="group" aria-label="Aparência">
          {CHIPS.map((c) => (
            <button
              key={c.key}
              type="button"
              aria-pressed={cfg[c.key]}
              aria-label={c.full}
              onClick={() => patch(flip(cfg, c.key))}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {status && <p className="dC-status">{status}</p>}
      <div className="dC-save">
        <button type="button" className="dC-save-main" onClick={() => void save()}>
          Salvar PNG
        </button>
        <button
          type="button"
          className="dC-save-q"
          aria-label={`Qualidade ${quality}× — toque para trocar`}
          onClick={() => setQuality(quality === 3 ? 1 : ((quality + 1) as 1 | 2 | 3))}
        >
          {quality}×
        </button>
      </div>

      {sheet && (
        <div className="dC-sheet" role="dialog" aria-modal="true" aria-label="Conteúdo do cartão">
          <div className="dC-sheet-head">
            <span>Conteúdo</span>
            <button type="button" onClick={() => setSheet(false)}>
              Pronto
            </button>
          </div>
          <AutoTextarea
            aria-label="Texto do cartão"
            value={cfg.text}
            onChange={(e) => patch({ text: e.target.value })}
          />
          <label className="dC-sheet-field">
            <span>Nome da página</span>
            <input
              type="text"
              value={cfg.name}
              autoCapitalize="characters"
              onChange={(e) => patch({ name: e.target.value })}
            />
          </label>
          {cfg.version === 2 && (
            <label className="dC-sheet-field">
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
        </div>
      )}
    </div>
  );
}

function DCKnob({
  spec,
  value,
  disabled,
  onChange,
}: {
  spec: CardSliderSpec;
  value: number;
  disabled: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className={`dC-tile dC-knob${disabled ? ' is-off' : ''}`}>
      <span className="dC-tile-key">{spec.label}</span>
      <span className="dC-knob-val">
        {value}
        {spec.unit}
      </span>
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
    </div>
  );
}
