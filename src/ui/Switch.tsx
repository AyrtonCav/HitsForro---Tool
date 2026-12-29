import { useId } from 'react';

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/**
 * `.switch-row` do DS: a linha inteira é o alvo de 52, o rótulo nunca muda e o
 * estado é a posição do pino (`role="switch"` + `aria-checked`).
 */
export function Switch({ label, checked, onChange, disabled = false }: Props) {
  const id = useId();
  const toggle = () => {
    if (!disabled) onChange(!checked);
  };

  return (
    <div
      className={`switch-row${disabled ? ' disabled' : ''}`}
      onClick={toggle}
      role="presentation"
    >
      <span className="lbl" id={id}>
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        disabled={disabled}
        className={`switch${checked ? ' on' : ''}${disabled ? ' is-disabled' : ''}`}
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
      />
    </div>
  );
}
