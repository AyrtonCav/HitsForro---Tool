/**
 * Cadeia completa: UI real → config → motor → PNG baixado.
 *
 * Os dois testes abaixo dirigem a interface como o dono do app faria e comparam
 * o arquivo baixado com o golden da ferramenta original. Se algum controle
 * gravar a config no lugar errado, isto quebra mesmo que o motor esteja certo.
 */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import type { Download } from '@playwright/test';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const ROOT = process.cwd();
const GOLDEN = path.join(ROOT, 'tests', 'golden');

async function readDownload(download: Download): Promise<Buffer> {
  const file = await download.path();
  if (!file) throw new Error('download sem caminho');
  return fs.readFileSync(file);
}

function diffCount(actual: Buffer, expectedFile: string): number {
  const a = PNG.sync.read(actual);
  const e = PNG.sync.read(fs.readFileSync(path.join(GOLDEN, expectedFile)));
  expect({ w: a.width, h: a.height }, 'dimensões').toEqual({ w: e.width, h: e.height });
  return pixelmatch(a.data, e.data, null, e.width, e.height, { threshold: 0, includeAA: true });
}

test('cartão: exportar pela UI reproduz o golden pixel a pixel', async ({ page }) => {
  await page.goto('/cartao');
  await page.waitForSelector('canvas[aria-label="Prévia do cartão"]');

  // nome vem da marca global; o golden foi gerado com o nome em caixa alta
  await page.getByLabel('Nome da página').fill('HITS FORRÓ');
  await page.locator('textarea').fill('Bora pro forró! 🔥');
  // trocar de versão reaplica o DEF da versão, como no original
  await page.getByRole('button', { name: 'Versão 1' }).click();

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Salvar PNG' }).click();
  const dl = await download;

  expect(dl.suggestedFilename()).toBe('cartao-hits-forro-v1.png');
  expect(diffCount(await readDownload(dl), 'card-01-v1-curto.png')).toBe(0);
});

test('selo: exportar pela UI reproduz o golden pixel a pixel', async ({ page }) => {
  await page.goto('/selo');
  await page.waitForSelector('canvas[aria-label="Prévia do selo"]');

  await page.getByLabel('Nome da página').fill('HitsForró');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Salvar PNG' }).click();
  const dl = await download;

  expect(dl.suggestedFilename()).toMatch(/^selo-hitsforr-\d+px\.png$/);
  expect(diffCount(await readDownload(dl), 'seal-09-claro-ver-sombra.png')).toBe(0);
});
