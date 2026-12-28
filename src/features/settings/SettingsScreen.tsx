import { useState } from 'react';
import { DEFAULT_CARD } from '../../engine/card/config';
import { DEFAULT_SEAL } from '../../engine/seal/config';
import { downloadBackup, restoreBackup, type ImportMode } from '../../storage/backup';
import { writeSession } from '../../storage/db';
import { forgetSession } from '../../storage/session';
import { useCardConfig } from '../card/useCardConfig';
import { useSealConfig } from '../seal/useSealConfig';
import { useBrand } from '../brand/BrandProvider';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { SegmentedControl } from '../../ui/SegmentedControl';
import { toast } from '../../ui/Toast';

type Theme = 'sistema' | 'claro' | 'escuro';

const THEME_OPTIONS = [
  { value: 'sistema' as const, label: 'Sistema' },
  { value: 'claro' as const, label: 'Claro' },
  { value: 'escuro' as const, label: 'Escuro' },
];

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

const inputClass =
  'w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-[var(--ink)] outline-none focus-visible:border-[var(--acc)]';

export function SettingsScreen() {
  const { brand, srcFor, setName, setHandle, setLogo, clearLogo } = useBrand();
  const resetCard = useCardConfig((s) => s.resetStudio);
  const resetSeal = useSealConfig((s) => s.resetStudio);
  const [theme, setTheme] = useState<Theme>(readTheme);

  const changeTheme = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
  };

  const doBackup = async () => {
    const filename = await downloadBackup();
    toast(`Backup gerado: ${filename}`);
  };

  const doRestore = async (file: File, mode: ImportMode) => {
    try {
      const { presets } = await restoreBackup(file, mode);
      toast(`Backup restaurado (${presets} preset${presets === 1 ? '' : 's'}). Recarregando…`);
      setTimeout(() => location.reload(), 900);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Não foi possível restaurar o backup.');
    }
  };

  const pickRestore = (file: File) => {
    const replace = window.confirm(
      'Substituir tudo pelos dados do backup?\n\nOK = substituir · Cancelar = mesclar',
    );
    void doRestore(file, replace ? 'replace' : 'merge');
  };

  return (
    <main className="px-3 pb-10 pt-3">
      <Panel title="Marca">
        <label className="mb-3 block">
          <span className="mb-1.5 block text-[13px] text-[var(--mut)]">Nome da página</span>
          <input
            type="text"
            value={brand.name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="mb-3 block">
          <span className="mb-1.5 block text-[13px] text-[var(--mut)]">@ do perfil</span>
          <input
            type="text"
            value={brand.handle}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setHandle(e.target.value)}
            className={inputClass}
          />
        </label>
        <div className="flex items-center gap-3">
          <img src={srcFor('seal')} alt="Logo atual" className="size-12 rounded-full" />
          <label className="cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] font-semibold">
            Trocar logo
            <input
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void setLogo(file);
                e.target.value = '';
              }}
            />
          </label>
          {brand.logoAssetId && (
            <Button variant="ghost" onClick={() => void clearLogo()}>
              Usar logo padrão
            </Button>
          )}
        </div>
      </Panel>

      <Panel title="Tema">
        <SegmentedControl label="Tema" value={theme} options={THEME_OPTIONS} onChange={changeTheme} />
      </Panel>

      <Panel title="Estúdios">
        <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] py-2 first:border-t-0">
          <span>Cartão</span>
          <Button
            onClick={() => {
              resetCard();
              void writeSession('card', DEFAULT_CARD);
              // sem isto, voltar para o estúdio reaplicaria a sessão antiga
              forgetSession('card');
              toast('Estúdio do cartão resetado.');
            }}
          >
            Resetar estúdio
          </Button>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-[var(--line)] py-2">
          <span>Selo</span>
          <Button
            onClick={() => {
              resetSeal();
              void writeSession('seal', DEFAULT_SEAL);
              forgetSession('seal');
              toast('Estúdio do selo resetado.');
            }}
          >
            Resetar estúdio
          </Button>
        </div>
      </Panel>

      <Panel title="Backup">
        <p className="mb-3 text-sm text-[var(--mut)]">
          O backup leva marca, presets e logos num único arquivo JSON. Serve para trocar de
          aparelho ou recuperar depois de limpar o navegador.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => void doBackup()} className="px-3.5 py-2.5">
            Baixar backup
          </Button>
          <label className="cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--bg)] px-3.5 py-2.5 text-[15px] font-semibold">
            Restaurar backup
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) pickRestore(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </Panel>

      <Panel title="Instalar no iPhone">
        <p className="text-sm text-[var(--mut)]">
          Safari → Compartilhar → “Adicionar à Tela de Início”. O app abre em tela cheia e
          funciona offline.
        </p>
      </Panel>
    </main>
  );
}
