/**
 * Miniatura da ideia: no máximo 400 px de largura e ~60 KB (SPEC-03 §3).
 *
 * Sem isso uma foto de 12 MP viraria 4 MB dentro do IndexedDB e o backup JSON
 * ficaria inviável. Se o arquivo já é pequeno, ele passa intacto — assim uma
 * miniatura PNG com transparência não vira JPEG sem necessidade.
 */
export const THUMB_MAX_W = 400;
export const THUMB_MAX_BYTES = 60_000;

const START_QUALITY = 0.82;
const MIN_QUALITY = 0.5;
const QUALITY_STEP = 0.12;

export interface Thumb {
  blob: Blob;
  w: number;
  h: number;
}

function scaleTo(bitmap: ImageBitmap, maxW: number): { w: number; h: number } {
  const w = Math.min(maxW, bitmap.width);
  const h = Math.max(1, Math.round((bitmap.height * w) / bitmap.width));
  return { w, h };
}

async function encode(bitmap: ImageBitmap, w: number, h: number, quality: number): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2D indisponível');
  // JPEG não tem alfa: sem o fundo branco a transparência vira preto.
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('toBlob devolveu null'))),
      'image/jpeg',
      quality,
    );
  });
}

export async function makeThumb(file: File): Promise<Thumb> {
  const bitmap = await createImageBitmap(file);
  try {
    if (bitmap.width <= THUMB_MAX_W && file.size <= THUMB_MAX_BYTES) {
      return { blob: file, w: bitmap.width, h: bitmap.height };
    }

    let { w, h } = scaleTo(bitmap, THUMB_MAX_W);
    let quality = START_QUALITY;
    let blob = await encode(bitmap, w, h, quality);

    while (blob.size > THUMB_MAX_BYTES && quality - QUALITY_STEP >= MIN_QUALITY) {
      quality -= QUALITY_STEP;
      blob = await encode(bitmap, w, h, quality);
    }
    // ainda grande: reduz a largura em passos de 320 px antes de aceitar
    while (blob.size > THUMB_MAX_BYTES && w > 200) {
      w = Math.max(200, Math.round(w * 0.8));
      h = Math.max(1, Math.round((bitmap.height * w) / bitmap.width));
      blob = await encode(bitmap, w, h, MIN_QUALITY);
    }

    return { blob, w, h };
  } finally {
    bitmap.close();
  }
}
