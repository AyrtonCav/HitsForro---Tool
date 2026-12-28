/**
 * "Salvar PNG" do iPhone.
 *
 * Ordem: ponte de download (quando o app roda dentro do Claude) → Web Share →
 * `<a download>` → imagem na tela com instrução de segurar para salvar.
 * O último passo é sempre oferecido pela tela, mesmo quando os outros parecem
 * ter funcionado: no Safari não dá para saber se o download concluiu.
 */
export type SaveOutcome = 'downloaded' | 'shared' | 'fallback' | 'cancelled';

interface DownloadBridge {
  use: (name: string) => Promise<{
    save: (arg: { filename: string; data: Blob }) => Promise<void>;
  } | null>;
}

function bridge(): DownloadBridge | undefined {
  return (window as unknown as { claude?: DownloadBridge }).claude;
}

export async function savePng(blob: Blob, filename: string): Promise<SaveOutcome> {
  const file = new File([blob], filename, { type: 'image/png' });

  const dl = bridge();
  if (dl) {
    try {
      const downloads = await dl.use('downloads');
      if (downloads) {
        await downloads.save({ filename, data: blob });
        return 'downloaded';
      }
    } catch (err) {
      if ((err as { code?: string })?.code === 'declined') return 'cancelled';
      // segue para os outros caminhos
    }
  }

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return 'cancelled';
    }
  }

  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return 'downloaded';
  } catch {
    return 'fallback';
  }
}
