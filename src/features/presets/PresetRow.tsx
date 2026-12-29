import { Icon } from '../../ui/Icon';
import type { PresetRecord } from '../../storage/migrate';

function meta(preset: PresetRecord): string {
  const width = (preset.config as { width?: number }).width ?? 0;
  const date = new Date(preset.createdAt).toLocaleDateString('pt-BR');
  return `${width} px · ${date}`;
}

/** Uma linha de preset: aplicar e excluir em 34, com alvo de 44. */
export function PresetRow({
  preset,
  onApply,
  onRemove,
}: {
  preset: PresetRecord;
  onApply: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="preset">
      <span className="p-t">
        <span className="p-n">{preset.name}</span>
        <span className="p-d">{meta(preset)}</span>
      </span>
      <span className="p-a">
        <button type="button" className="mini-btn" onClick={onApply}>
          Aplicar
        </button>
        <button
          type="button"
          className="mini-btn icon"
          aria-label={`Excluir ${preset.name}`}
          onClick={onRemove}
        >
          <Icon name="trash" />
        </button>
      </span>
    </div>
  );
}
