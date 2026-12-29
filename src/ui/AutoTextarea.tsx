import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

/**
 * Campo multilinha que cresce com o conteúdo, sem barra de rolagem interna.
 * A caixa visual é `.input.multiline`; o `height` é ajustado ao texto.
 */
export function AutoTextarea({ value, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return <textarea ref={ref} rows={1} value={value} {...rest} />;
}
