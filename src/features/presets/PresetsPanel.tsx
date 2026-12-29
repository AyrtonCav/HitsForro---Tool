import { useState } from 'react';
import type { PresetRecord } from '../../storage/migrate';
import { Field } from '../../ui/Field';
import { toast } from '../../ui/Toast';

interface Props {
  presets: PresetRecord[];
  dirty: boolean;
  onSave: (name: string) => Promise<void>;
  onApply: (preset: PresetRecord) => boolean;
  onRemove: (id: string) => Promise<void>;
}

/** Lista de presets do estúdio: salvar, aplicar e excluir. */
export function PresetsPanel({ presets, dirty, onSave, onApply, onRemove }: Props) {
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

  return (
    <div>
      <div className="presets-new">
        <Field label="Nome do preset" htmlFor="preset-name">
          <input
            id="preset-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <button type="button" className="link-btn ink" onClick={() => void save()}>
          Salvar
        </button>
      </div>

      <p className="presets-note">
        {dirty
          ? 'A configuração atual não está em nenhum preset.'
          : 'A configuração atual está salva em um preset.'}
      </p>

      {presets.length === 0 ? (
        <p className="presets-note">Nenhum preset ainda.</p>
      ) : (
        <ul className="presets-list">
          {presets.map((p) => (
            <li key={p.id} className="presets-item">
              <span className="presets-name">
                {p.name}
                <em>{new Date(p.createdAt).toLocaleDateString('pt-BR')}</em>
              </span>
              <button type="button" className="link-btn ink" onClick={() => onApply(p)}>
                Aplicar
              </button>
              <button type="button" className="link-btn" onClick={() => void onRemove(p.id)}>
                Excluir
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
