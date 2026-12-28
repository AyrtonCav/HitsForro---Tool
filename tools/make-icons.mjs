/**
 * Gera os ícones do PWA a partir de `public/brand/logo.png`.
 *
 *   npm run icons
 *
 * O logo é um círculo com fundo transparente; o iOS não lida bem com
 * transparência no ícone da tela inicial, então cada ícone recebe um fundo
 * sólido da marca com folga de 8% (também serve como ícone maskable).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'public', 'brand', 'logo.png');
const BG = '#0b1020';
const PAD = 0.08;

const TARGETS = [
  { file: 'pwa-192.png', size: 192 },
  { file: 'pwa-512.png', size: 512 },
  { file: 'apple-touch-icon.png', size: 180 },
];

const browser = await chromium.launch();
const page = await browser.newPage();

const dataUrl = `data:image/png;base64,${fs.readFileSync(SRC).toString('base64')}`;

for (const { file, size } of TARGETS) {
  const out = await page.evaluate(
    async ({ src, size, bg, pad }) => {
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = src;
      });
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      const inner = Math.round(size * (1 - pad * 2));
      const at = Math.round((size - inner) / 2);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, at, at, inner, inner);
      return c.toDataURL('image/png');
    },
    { src: dataUrl, size, bg: BG, pad: PAD },
  );
  const buf = Buffer.from(out.slice(out.indexOf(',') + 1), 'base64');
  fs.writeFileSync(path.join(ROOT, 'public', file), buf);
  console.log(`${file.padEnd(22)} ${size}×${size} · ${(buf.length / 1024).toFixed(1)} kB`);
}

await browser.close();
