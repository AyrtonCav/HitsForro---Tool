import { useEffect, useRef, useState } from 'react';
import { downloadBackup, restoreBackup, type ImportMode } from '../../storage/backup';
import { assetBytes, readMeta, writeLastBackupAt, writeSession } from '../../storage/db';
import { forgetSession } from '../../storage/session';
import type { PresetRecord } from '../../storage/migrate';
import { useCardConfig } from '../card/useCardConfig';
import { useSealConfig } from '../seal/useSealConfig';
import { useBrand } from '../brand/BrandProvider';
import { usePresets } from '../presets/usePresets';
import { PresetRow } from '../presets/PresetRow';
import { ActionRow } from '../../ui/ActionRow';
import { Banner } from '../../ui/Banner';
import { Field } from '../../ui/Field';
import { SectionHead, SectionLabel } from '../../ui/SectionHead';
import { TopBar } from '../../ui/TopBar';
import { toast } from '../../ui/Toast';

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

/**
 * Ajustes: tela empilhada, sem tab bar e sem ação primária — configuração não
 * tem um "salvar" no fim (frame 9). Marca no topo porque é o que alimenta os
 * dois estúdios de uma vez.
 */
export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { brand, srcFor, setName, setHandle, setLogo, clearLogo } = useBrand();
  const cardConfig = useCardConfig((s) => s.config);
  const sealConfig = useSealConfig((s) => s.config);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(null);
  const [bytes, setBytes] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const applyCardConfig = useCardConfig((s) => s.applyConfig);
  const applySealConfig = useSealConfig((s) => s.applyConfig);

  const cardPresets = usePresets({ kind: 'card', config: cardConfig, applyConfig: applyCardConfig });
  const sealPresets = usePresets({ kind: 'seal', config: sealConfig, applyConfig: applySealConfig });

  useEffect(() => {
    void readMeta().then((meta) => setLastBackupAt(meta.lastBackupAt));
    void assetBytes().then(setBytes);
  }, []);

  // Aplicar um preset aqui precisa sobreviver à próxima abertura do estúdio,
  // que restaura a sessão salva: a sessão é reescrita na hora.
  const applyPreset = (preset: PresetRecord, kind: 'card' | 'seal') => {
    const handle = kind === 'card' ? cardPresets : sealPresets;
    if (!handle.apply(preset)) return;
    const next = kind === 'card' ? useCardConfig.getState().config : useSealConfig.getState().config;
    void writeSession(kind, next);
    forgetSession(kind);
    toast(`Preset “${preset.name}” aplicado.`);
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

  const backupStale = !lastBackupAt || daysSince(lastBackupAt) >= BACKUP_HINT_DAYS;

  return (
    <>
      <TopBar title="Ajustes" onBack={onBack} />

      <div className="scroll settings">
        <SectionLabel title="Marca" meta="preenche os dois estúdios" />
        <div className="group">
          <Field label="Nome da página" htmlFor="set-name">
            <input
              className="input"
              id="set-name"
              type="text"
              value={brand.name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="@ do perfil" htmlFor="set-handle">
            <input
              className="input"
              id="set-handle"
              type="text"
              value={brand.handle}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setHandle(e.target.value)}
            />
          </Field>
          <div className="row-inline">
            <span className="field-label">Logo</span>
            <span className="logo-row">
              <img src={srcFor('seal')} alt="Logo atual" className="logo-dot" />
              <label className="mini-btn">
                Trocar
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
                <button type="button" className="mini-btn" onClick={() => void clearLogo()}>
                  Padrão
                </button>
              )}
            </span>
          </div>
        </div>

        <SectionLabel
          title="Presets"
          meta={`${cardPresets.presets.length + sealPresets.presets.length} salvos`}
        />
        <div className="group">
          <SectionHead title="Cartão" />
          {cardPresets.presets.length === 0 ? (
            <p className="hint">Nenhum preset de cartão. Salve um pelo “⋯” do estúdio.</p>
          ) : (
            cardPresets.presets.map((preset) => (
              <PresetRow
                key={preset.id}
                preset={preset}
                onApply={() => applyPreset(preset, 'card')}
                onRemove={() => void cardPresets.remove(preset.id)}
              />
            ))
          )}
          <SectionHead title="Selo" />
          {sealPresets.presets.length === 0 ? (
            <p className="hint">Nenhum preset de selo.</p>
          ) : (
            sealPresets.presets.map((preset) => (
              <PresetRow
                key={preset.id}
                preset={preset}
                onApply={() => applyPreset(preset, 'seal')}
                onRemove={() => void sealPresets.remove(preset.id)}
              />
            ))
          )}
        </div>

        <SectionLabel title="Backup" meta="nenhum dado sai do aparelho" />
        <div className="group">
          <ActionRow icon="download" label="Exportar backup" onClick={() => void doBackup()} />
          <ActionRow icon="share" label="Importar backup" onClick={() => fileRef.current?.click()} />
          <div className="set-row">
            <span className="sl">Último backup</span>
            <span className="sv">
              {lastBackupAt ? new Date(lastBackupAt).toLocaleDateString('pt-BR') : 'nenhum ainda'}
            </span>
          </div>
          <div className="set-row">
            <span className="sl">Logos e miniaturas</span>
            <span className="sv">
              {bytes === null ? 'calculando…' : formatBytes(bytes)}
            </span>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) pickRestore(file);
              e.target.value = '';
            }}
          />
        </div>
        {backupStale && (
          <Banner>
            <b>Backup em dia não é o caso.</b> O Safari pode limpar o banco sob pressão de espaço
            {bytes !== null && bytes > ASSET_WARN_BYTES
              ? ' — e acima de 80 MB o backup fica pesado.'
              : ' — vale baixar um novo.'}
          </Banner>
        )}

        <SectionLabel title="Sobre" />
        <div className="group">
          <div className="set-row">
            <span className="sl">Versão</span>
            <span className="sv">1.0.0 · offline</span>
          </div>
        </div>

        <SectionLabel title="Instalar no iPhone" />
        <div className="group">
          <p className="hint">
            Safari → Compartilhar → “Adicionar à Tela de Início”. O app abre em tela cheia e
            funciona offline.
          </p>
        </div>

        <div className="spacer-lg" />
      </div>
    </>
  );
}
