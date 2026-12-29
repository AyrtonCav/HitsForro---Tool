export type Theme = 'sistema' | 'claro' | 'escuro';

const THEME_KEY = 'hits-forro-theme';

export function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'claro' || v === 'escuro') return v;
  } catch {
    // localStorage pode falhar em navegação privada — cai no "sistema"
  }
  return 'sistema';
}

/** `sistema` = sem atributo: as media queries de `tokens.css` decidem. */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'sistema') delete root.dataset.theme;
  else root.dataset.theme = theme;
  try {
    if (theme === 'sistema') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // sem persistência, mas o tema vale para esta sessão
  }
}
