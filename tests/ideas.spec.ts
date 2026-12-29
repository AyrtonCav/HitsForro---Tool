/**
 * Aceitação da SPEC-03 pela UI: acervo, uso, reuso, exclusão, miniatura,
 * backup e a ponte com o estúdio de cartão.
 *
 * Cada teste ganha um contexto limpo do navegador, então o IndexedDB começa
 * vazio — é o que permite testar "instalação limpa" de verdade.
 */
import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PNG } from 'pngjs';

/** Foto de 12 MP (4032×3024) para provar o redimensionamento da miniatura. */
const PHOTO = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hits-forro-')), 'foto.png');

test.beforeAll(() => {
  const w = 4032;
  const h = 3024;
  const png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (w * y + x) * 4;
      png.data[i] = (x * 255) / w;
      png.data[i + 1] = (y * 255) / h;
      png.data[i + 2] = 96 + ((x ^ y) & 63);
      png.data[i + 3] = 255;
    }
  }
  fs.writeFileSync(PHOTO, PNG.sync.write(png));
});

async function createIdea(
  page: Page,
  { caption, url, photo }: { caption?: string; url?: string; photo?: string },
) {
  await page.locator('.fab').click();
  if (caption) await page.locator('#new-caption').fill(caption);
  if (url) await page.locator('#new-url').fill(url);
  if (photo) {
    await page.locator('input[type=file]').setInputFiles(photo);
    // a redução para 400 px roda em canvas: salvar antes disso perderia a foto
    await page.waitForSelector('.thumb img', { timeout: 20_000 });
  }
  await page.getByRole('button', { name: 'Salvar ideia' }).click();
  await page.waitForSelector('.idea-hero');
}

async function back(page: Page) {
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.waitForSelector('.acervo-count');
}

async function assets(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('hits-forro-studio', 2);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const all = await new Promise<{ name: string; w: number; h: number; size: number }[]>(
      (resolve, reject) => {
        const req = db.transaction('assets', 'readonly').objectStore('assets').getAll();
        req.onsuccess = () =>
          resolve(
            (req.result as { name: string; w: number; h: number; blob: Blob }[]).map((a) => ({
              name: a.name,
              w: a.w,
              h: a.h,
              size: a.blob.size,
            })),
          );
        req.onerror = () => reject(req.error);
      },
    );
    db.close();
    return all;
  });
}

test('captura aceita legenda, link ou os dois — e recusa vazio', async ({ page }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await expect(page.locator('.empty')).toContainText('O acervo está vazio');

  await page.locator('.fab').click();
  await expect(page.getByRole('button', { name: 'Salvar ideia' })).toBeDisabled();

  await page.locator('#new-caption').fill('Só legenda');
  await expect(page.getByRole('button', { name: 'Salvar ideia' })).toBeEnabled();
  await page.getByRole('button', { name: 'Salvar ideia' }).click();
  await page.waitForSelector('.idea-hero');
  await back(page);

  await createIdea(page, { url: 'https://www.instagram.com/reel/SoLink/' });
  await back(page);

  await createIdea(page, { caption: 'Com os dois', url: 'https://instagram.com/p/abc/' });
  await back(page);

  await expect(page.locator('.idea-row')).toHaveCount(3);
  await expect(page.locator('.acervo-count .hero-num')).toHaveText('3');
  await expect(page.locator('.acervo-count .l1')).toHaveText('nunca usadas');
});

test('registrar uso muda o rótulo e a linha sai das nunca usadas', async ({ page }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await createIdea(page, { caption: 'Primeira ideia' });
  await back(page);
  await createIdea(page, { caption: 'Segunda ideia' });
  await back(page);

  // padrão: mais antiga primeiro
  const captions = page.locator('.idea-caption');
  await expect(captions.nth(0)).toHaveText('Primeira ideia');
  await expect(captions.nth(1)).toHaveText('Segunda ideia');

  await page.locator('.idea-row').first().getByRole('button', { name: 'Registrar uso hoje' }).click();
  await expect(page.locator('.idea-row')).toHaveCount(1);
  await expect(page.locator('.acervo-count .hero-num')).toHaveText('1');
  await expect(page.locator('.acervo-count .l1')).toHaveText('nunca usada');

  await page.getByRole('button', { name: 'Usadas', exact: true }).click();
  await expect(page.locator('.idea-row')).toHaveCount(1);
  await expect(page.locator('.idea-meta')).toContainText('1× · última');
});

test('reusar não altera a legenda base e guarda a versão publicada', async ({ page }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await createIdea(page, { caption: 'Base canônica', url: 'https://instagram.com/p/1/' });

  await page.getByRole('button', { name: 'Registrar uso' }).click();
  await page.locator('#use-caption').fill('Versão publicada, diferente');
  await page.locator('#use-note').fill('rodou no stories');
  await page.getByRole('button', { name: 'Registrar', exact: true }).click();

  await expect(page.locator('.use-alt')).toHaveText('Versão publicada, diferente');
  await expect(page.locator('.use-note')).toHaveText('rodou no stories');
  await expect(page.locator('#idea-caption')).toHaveValue('Base canônica');

  // regrava no banco e a base continua a mesma (já usada, então em "Todas")
  await back(page);
  await page.getByRole('button', { name: 'Todas', exact: true }).click();
  await page.locator('.idea-open').first().click();
  await expect(page.locator('#idea-caption')).toHaveValue('Base canônica');
  // o detalhe mostra o histórico; o "1× · última 12 mar" é da linha da lista
  await expect(page.locator('.section-label', { hasText: 'Histórico' })).toContainText('1 uso');
});

test('"em edição" independe de já ter sido publicada', async ({ page }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await createIdea(page, { caption: 'Vai para a terceira publicação' });

  const estado = page.getByRole('button', { name: 'Em edição', exact: true });
  await estado.click();
  await expect(estado).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Registrar uso' }).click();
  await page.getByRole('button', { name: 'Registrar', exact: true }).click();
  await back(page);

  await page.getByRole('button', { name: 'Em edição' }).click();
  await expect(page.locator('.idea-row')).toHaveCount(1);
  await expect(page.locator('.idea-meta')).toContainText('1× · última');
});

test('abrir no estúdio leva a legenda e a ideia continua acessível', async ({ page }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await createIdea(page, { caption: 'A nova geração nunca vai entender.' });

  await page.getByRole('button', { name: 'Abrir no estúdio de cartão' }).click();
  await page.waitForURL('**/cartao');
  await expect(page.locator('#card-text')).toHaveValue('A nova geração nunca vai entender.');

  await page.getByRole('button', { name: 'Acervo' }).click();
  await page.waitForURL('**/ideias');
  await expect(page.getByRole('button', { name: 'Voltar' })).toBeVisible();
  await expect(page.locator('#idea-caption')).toHaveValue(
    'A nova geração nunca vai entender.',
  );
});

test('miniatura de 12 MP é gravada com até 400 px e 60 KB', async ({ page }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await createIdea(page, { caption: 'Com foto grande', photo: PHOTO });

  await expect(page.locator('.idea-hero img')).toBeVisible();
  const stored = await assets(page);
  expect(stored).toHaveLength(1);
  expect(stored[0].name).toBe('miniatura');
  expect(stored[0].w).toBeLessThanOrEqual(400);
  expect(stored[0].size).toBeLessThanOrEqual(60_000);
});

test('excluir a ideia apaga os usos e a miniatura órfã', async ({ page }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await createIdea(page, { caption: 'Some depois', photo: PHOTO });

  await page.getByRole('button', { name: 'Registrar uso' }).click();
  await page.getByRole('button', { name: 'Registrar', exact: true }).click();
  await expect(page.locator('.use-date')).toHaveCount(1);

  await page.getByRole('button', { name: 'Excluir ideia' }).click();
  await page.getByRole('button', { name: /^Excluir ideia e / }).click();

  await expect(page.locator('.acervo-count')).toBeVisible();
  await expect(page.locator('.idea-row')).toHaveCount(0);
  await expect(page.locator('.acervo-count .hero-num')).toHaveText('0');
  await expect.poll(async () => (await assets(page)).length).toBe(0);
});

test('backup com ideia e miniatura volta numa instalação limpa', async ({ page, browser }) => {
  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await createIdea(page, { caption: 'Ideia do backup', url: 'https://instagram.com/p/9/', photo: PHOTO });

  await back(page);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.waitForSelector('.settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar backup' }).click();
  const file = await (await download).path();
  expect(file).toBeTruthy();
  const backup = JSON.parse(fs.readFileSync(file!, 'utf8')) as {
    ideas: { caption: string; uses: unknown[] }[];
    assets: { dataUrl: string }[];
  };
  expect(backup.ideas).toHaveLength(1);
  expect(backup.ideas[0].caption).toBe('Ideia do backup');
  expect(backup.assets.some((a) => a.dataUrl.startsWith('data:image/'))).toBe(true);
  await expect(page.locator('.settings')).toContainText('Último backup');

  // instalação limpa: outro contexto, banco vazio
  const fresh = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const clean = await fresh.newPage();
  await clean.goto('/ideias');
  await clean.waitForSelector('.acervo-count');
  await expect(clean.locator('.idea-row')).toHaveCount(0);

  await clean.goto('/ajustes');
  await clean.waitForSelector('.settings');
  clean.on('dialog', (dialog) => void dialog.accept());
  await clean.locator('input[accept="application/json,.json"]').setInputFiles(file!);
  await clean.waitForSelector('text=Backup restaurado', { timeout: 15_000 });
  // o app recarrega sozinho ~1 s depois do aviso
  await clean.waitForTimeout(1600);

  await clean.goto('/ideias');
  await clean.waitForSelector('.idea-row');
  await expect(clean.locator('.idea-caption')).toHaveText('Ideia do backup');
  await clean.locator('.idea-open').first().click();
  await expect(clean.locator('.idea-hero img')).toBeVisible();
  const restored = await assets(clean);
  expect(restored).toHaveLength(1);
  await fresh.close();
});

test('base antiga (v1, sem ideias) migra sem perder presets', async ({ page }) => {
  // o harness do motor não abre o banco, então dá para montar uma base v1 antes
  await page.goto('/tests/harness/engine.html');
  await page.evaluate(async () => {
    await new Promise<void>((resolve) => {
      const req = indexedDB.open('hits-forro-studio', 1);
      req.onupgradeneeded = () => {
        for (const name of ['brand', 'presets', 'assets', 'session']) {
          req.result.createObjectStore(name);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('presets', 'readwrite');
        tx.objectStore('presets').put(
          {
            schemaVersion: 1,
            id: 'p1',
            kind: 'card',
            name: 'Preset antigo',
            config: {},
            createdAt: '2025-01-01T00:00:00.000Z',
          },
          'p1',
        );
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
      };
    });
  });

  await page.goto('/cartao');
  await page.waitForSelector('canvas[aria-label="Prévia do cartão"]');
  await page.getByRole('button', { name: 'Mais opções' }).click();
  await expect(page.getByText('Preset antigo')).toBeVisible();

  await page.goto('/ideias');
  await page.waitForSelector('.acervo-count');
  await expect(page.locator('.acervo-count')).toContainText('0');
  await expect(page.locator('.empty')).toContainText('O acervo está vazio');
});
