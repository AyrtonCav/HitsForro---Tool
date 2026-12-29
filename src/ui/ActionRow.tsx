import { Icon, type IconName } from './Icon';

interface Props {
  icon: IconName;
  label: string;
  danger?: boolean;
  onClick: () => void;
}

/** `.action-row`: ação de tela inteira, com chevron. Destrutiva em vermelho. */
export function ActionRow({ icon, label, danger = false, onClick }: Props) {
  return (
    <button
      type="button"
      className={`action-row${danger ? ' danger' : ''}`}
      onClick={onClick}
    >
      <Icon name={icon} />
      {label}
      <span className="chev">
        <Icon name="chevronRight" />
      </span>
    </button>
  );
}
