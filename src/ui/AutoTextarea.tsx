import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

/** Textarea que cresce com o conteúdo — sem caixa de rolagem dentro da gaveta. */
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
