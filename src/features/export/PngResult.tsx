export interface ExportedPng {
  url: string;
  filename: string;
  width: number;
  height: number;
}

/**
 * O último PNG gerado, sempre visível abaixo dos controles. É a rede de
 * segurança do iOS: se o download ou o compartilhamento não abrirem, a imagem
 * está ali para segurar e salvar em Fotos.
 */
export function PngResult({ result }: { result: ExportedPng | null }) {
  if (!result) return null;
  return (
    <section className="mb-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3.5">
      <div className="checker rounded-xl p-2">
        <img src={result.url} alt={result.filename} className="block h-auto w-full" />
      </div>
      <p className="mt-2 text-[13px] text-[var(--mut)]">
        {result.filename} · {result.width} × {result.height} px. Se o download não abriu, segure a
        imagem acima e toque em “Salvar em Fotos”.
      </p>
    </section>
  );
}
