import { useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_CARD } from '../../engine/card/config';
import { DEFAULT_SEAL } from '../../engine/seal/config';
import { downloadBackup, restoreBackup, type ImportMode } from '../../storage/backup';
import { assetBytes, readMeta, writeLastBackupAt, writeSession } from '../../storage/db';
import { forgetSession } from '../../storage/session';
import { useCardConfig } from '../card/useCardConfig';
import { useSealConfig } from '../seal/useSealConfig';
import { useBrand } from '../brand/BrandProvider';
import { AppBar } from '../../ui/AppBar';
import { Field } from '../../ui/Field';
import { TextChoice } from '../../ui/TextChoice';
import { toast } from '../../ui/Toast';
import { applyTheme, readTheme, type Theme } from '../../app/theme';

const BACKUP_HINT_DAYS = 14;
const ASSET_WARN_BYTES = 80 * 1024 * 1024;

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

const THEMES: readonly { value: Theme; label: string }[] = [
  { value: 'sistema', label: 'Sistema' },
  { value: 'claro', label: 'Claro' },
  { value: 'escuro', label: 'Escuro' },
];

export function SettingsScreen({ nav }: { nav: ReactNode }) {
  const { brand, srcFor, setName, setHandle, setLogo, clearLogo } = useBrand();
  const resetCard = useCardConfig((s) => s.resetStudio);
  const resetSeal = useSealConfig((s) => s.resetStudio);
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [bytes, setBytes] = useState<number | null>(null);

  useEffect(() => {
    void readMeta().then((meta) => setLastBackupAt(meta.lastBackupAt));
    void assetBytes().then(setBytes);
  }, []);

  const changeTheme = (next: Theme) => {
    setTheme(next);
    applyTheme(next);
  };

  const doBackup = async () => {
    const filename = await downloadBackup();
    const now = new Date().toISOString();
    await writeLastBackupAt(now);
    setLastBackupAt(now);
    setBytes(await assetBytes());
    toast(`Backup gerado: ${filename}`);
  };

  const doRestore = async (file: File, mode: ImportMode) => {
    try {
      const { presets, ideas } = await restoreBackup(file, mode);
      toast(
        `Backup restaurado (${presets} preset${presets === 1 ? '' : 's'}, ${ideas} ideia${ideas === 1 ? '' : 's'}). Recarregando…`,
      );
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
    <div className="screen">
      <AppBar nav={nav} />

      <div className="settings">
        <h2>Marca</h2>
        <Field label="Nome da página" htmlFor="set-name">
          <input
            id="set-name"
            type="text"
            value={brand.name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="@ do perfil" htmlFor="set-handle">
          <input
            id="set-handle"
            type="text"
            value={brand.handle}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setHandle(e.target.value)}
          />
        </Field>
        <div className="brand-row">
          <img src={srcFor('seal')} alt="Logo atual" className="brand-logo" />
          <label className="link-btn ink">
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
            <button type="button" className="link-btn" onClick={() => void clearLogo()}>
              Usar logo padrão
            </button>
          )}
        </div>

        <h2>Tema</h2>
        <TextChoice label="Tema" value={theme} options={THEMES} onChange={changeTheme} />

        <h2>Estúdios</h2>
        <div className="row">
          <span className="row-text">
            Cartão
            <em>Volta o cartão ao estado inicial</em>
          </span>
          <button
            type="button"
            className="link-btn ink"
            onClick={() => {
              resetCard();
              void writeSession('card', DEFAULT_CARD);
              // sem isto, voltar para o estúdio reaplicaria a sessão antiga
              forgetSession('card');
              toast('Estúdio do cartão resetado.');
            }}
          >
            Resetar
          </button>
        </div>
        <div className="row">
          <span className="row-text">
            Selo
            <em>Volta o selo ao estado inicial</em>
          </span>
          <button
            type="button"
            className="link-btn ink"
            onClick={() => {
              resetSeal();
              void writeSession('seal', DEFAULT_SEAL);
              forgetSession('seal');
              toast('Estúdio do selo resetado.');
            }}
          >
            Resetar
          </button>
        </div>

        <h2>Backup</h2>
        <p>
          O backup leva marca, presets, ideias, logos e miniaturas num único arquivo JSON. Serve
          para trocar de aparelho ou recuperar depois de limpar o navegador.
        </p>
        <p className="presets-note">
          {lastBackupAt
            ? `Último backup: ${new Date(lastBackupAt).toLocaleDateString('pt-BR')}.`
            : 'Nenhum backup ainda.'}
          {(!lastBackupAt || daysSince(lastBackupAt) >= BACKUP_HINT_DAYS) &&
            ' O Safari pode limpar o banco sob pressão de espaço — vale baixar um novo.'}
        </p>
        <p className="presets-note">
          {bytes === null ? 'Calculando o espaço guardado…' : `Logos e miniaturas ocupam ${formatBytes(bytes)}.`}
          {bytes !== null && bytes > ASSET_WARN_BYTES &&
            ' Acima de 80 MB, o backup fica pesado e demora para abrir.'}
        </p>
        <div className="row">
          <button type="button" className="btn-primary" onClick={() => void doBackup()}>
            Baixar backup
          </button>
          <label className="link-btn ink">
            Restaurar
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

        <h2>Instalar no iPhone</h2>
        <p>
          Safari → Compartilhar → “Adicionar à Tela de Início”. O app abre em tela cheia e funciona
          offline.
        </p>
      </div>
    </div>
  );
}
