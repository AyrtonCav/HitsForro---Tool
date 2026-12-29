import { useState } from 'react';
import type { PresetRecord } from '../../storage/migrate';
import { ActionRow } from '../../ui/ActionRow';
import { BarButton } from '../../ui/ActionBar';
import { Chip } from '../../ui/Chip';
import { Field } from '../../ui/Field';
import { SectionHead } from '../../ui/SectionHead';
import { Sheet } from '../../ui/Sheet';
import { toast } from '../../ui/Toast';
import { PresetRow } from './PresetRow';

interface Props {
  kind: 'card' | 'seal';
  presets: PresetRecord[];
  /** O que está sendo salvo, em uma frase. */
  hint: string;
  onSave: (name: string) => Promise<void>;
  onApply: (preset: PresetRecord) => boolean;
  onRemove: (id: string) => Promise<void>;
  onReset: () => void;
  onClose: () => void;
}

/**
 * A folha "Salvar preset" (frame C) com a lista do estúdio: um campo, uma
 * frase dizendo exatamente o que se guarda, e o tipo marcado pela origem.
 */
export function PresetsSheet({
  kind,
  presets,
  hint,
  onSave,
  onApply,
  onRemove,
  onReset,
  onClose,
}: Props) {
  const [name, setName] = useState('');

  const save = async () => {
    if (!name.trim()) {
      toast('Dê um nome ao preset.');
      return;
    }
    await onSave(name);
    setName('');
    toast(`Preset “${name.trim()}” salvo.`);
  };

  const reset = () => {
    onReset();
    toast('Estúdio resetado.');
    onClose();
  };

  return (
    <Sheet
      title="Presets"
      onClose={onClose}
      actions={
        <>
          <BarButton variant="secondary" onClick={onClose}>
            Cancelar
          </BarButton>
          <BarButton onClick={() => void save()}>Salvar preset</BarButton>
        </>
      }
    >
      <Field label="Nome do preset" htmlFor="preset-name" variant="wrap" hint={hint}>
        <input
          className="input"
          id="preset-name"
          type="text"
          value={name}
          placeholder="Ex.: Cartão escuro 02"
          onChange={(e) => setName(e.target.value)}
        />
      </Field>

      <div className="chip-select">
        <Chip label="Cartão" active={kind === 'card'} disabled={kind !== 'card'} />
        <Chip label="Selo" active={kind === 'seal'} disabled={kind !== 'seal'} />
      </div>

      <SectionHead title="Salvos" meta={presets.length > 0 ? `${presets.length}` : undefined} />
      {presets.length === 0 ? (
        <p className="hint">Nenhum preset ainda.</p>
      ) : (
        presets.map((preset) => (
          <PresetRow
            key={preset.id}
            preset={preset}
            onApply={() => {
              if (onApply(preset)) {
                toast(`Preset “${preset.name}” aplicado.`);
                onClose();
              }
            }}
            onRemove={() => void onRemove(preset.id)}
          />
        ))
      )}

      <div className="spacer" />
      <ActionRow icon="trash" label="Resetar estúdio" danger onClick={reset} />
      <div className="spacer" />
    </Sheet>
  );
}
