import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';

/**
 * Teclado do iPhone: o Safari não encolhe o layout para o teclado, só a
 * `visualViewport`. Medir a diferença e publicar em `--kb` é o que faz a folha
 * (e a barra de ação dela) subir junto com o teclado, como no frame A.
 */
function useKeyboardInset(): void {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const apply = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--kb', `${Math.round(kb)}px`);
    };
    apply();
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
    return () => {
      vv.removeEventListener('resize', apply);
      vv.removeEventListener('scroll', apply);
      document.documentElement.style.setProperty('--kb', '0px');
    };
  }, []);
}

const CLOSE_AFTER = 90;

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** A barra da folha é a mesma das telas. */
  actions?: ReactNode;
}

/**
 * `.sheet` + `.backdrop`: sobe com alça, raio 22 no topo, teto de 92% da tela.
 * Fecha por arraste na alça, toque no fundo ou Esc.
 */
export function Sheet({ title, onClose, children, actions }: Props) {
  useKeyboardInset();
  const [dy, setDy] = useState(0);
  const drag = useRef<{ id: number; y0: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    drag.current = { id: e.pointerId, y0: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    setDy(Math.max(0, e.clientY - drag.current.y0));
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    if (dy > CLOSE_AFTER) onClose();
    else setDy(0);
  };

  return (
    <>
      <div className="backdrop" onClick={onClose} />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={dy ? { transform: `translateY(${dy}px)` } : undefined}
      >
        <div
          className="handle"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        />
        <div className="sheet-head">
          <h2>{title}</h2>
        </div>
        <div className="sheet-body">{children}</div>
        {actions && <div className="actionbar">{actions}</div>}
      </div>
    </>
  );
}
