import { useState } from 'react';
import type { PresetRecord } from '../../storage/migrate';
import { Button } from '../../ui/Button';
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
      <div className="flex gap-2">
        <input
          type="text"
          value={name}
          placeholder="Nome do preset"
          onChange={(e) => setName(e.target.value)}
          className="min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-[var(--ink)] outline-none focus-visible:border-[var(--acc)]"
        />
        <Button variant="primary" onClick={save} className="px-3.5">
          Salvar como preset
        </Button>
      </div>

      <p className="mt-1.5 text-xs text-[var(--mut)]">
        {dirty
          ? 'A configuração atual não está em nenhum preset.'
          : 'A configuração atual está salva em um preset.'}
      </p>

      {presets.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--mut)]">Nenhum preset ainda.</p>
      ) : (
        <ul className="mt-3 divide-y divide-[var(--line)]">
          {presets.map((p) => (
            <li key={p.id} className="flex items-center gap-2 py-2">
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{p.name}</div>
                <div className="text-xs text-[var(--mut)]">
                  {new Date(p.createdAt).toLocaleDateString('pt-BR')}
                </div>
              </div>
              <Button variant="secondary" onClick={() => onApply(p)} className="px-3 py-1.5 text-sm">
                Aplicar
              </Button>
              <Button
                variant="ghost"
                onClick={() => void onRemove(p.id)}
                className="px-2 py-1.5 text-sm"
              >
                Excluir
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
