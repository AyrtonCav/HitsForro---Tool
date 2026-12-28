/**
 * Dimensões do PNG em todas as qualidades.
 *
 * O golden fixa um `q` por caso; aqui a garantia é a outra metade do contrato:
 * o PNG exportado tem exatamente o mesmo tamanho do original em 1×, 2× e 3×
 * (cartão) e 1×, 2× e 4× (selo). Compara o motor com a própria página de
 * referência, não com um número escrito à mão.
 */
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CardConfig, SealConfig } from '../src/engine/render';

const ROOT = process.cwd();
const refUrl = (file: string) =>
  pathToFileURL(path.join(ROOT, 'reference', file)).href;

const CARD: CardConfig = {
  version: 1,
  text: 'Bora pro forró! 🔥',
  name: 'HITS FORRÓ',
  user: '@hitsforro',
  rounded: true,
  badge: true,
  shadow: true,
  fullBleed: false,
  width: 980,
  avatar: 142,
  nameFont: 43,
  sideMargin: 0,
  nameSpacing: 0,
  textFont: 48,
  textSpacing: 3.5,
  lineHeight: 117,
  vPadding: 14,
  blockGap: 5,
};

const SEAL: SealConfig = {
  name: 'HitsForró',
  handle: '@hitsforro',
  verified: true,
  shadow: true,
  theme: 'claro',
  alpha: 0.94,
  width: 300,
  quality: 4,
  clip: false,
  logoAssetId: null,
};

test('cartão: dimensões idênticas em 1×, 2× e 3×', async ({ page }) => {
  await page.goto(refUrl('card.html'));
  await page.waitForFunction(
    () => typeof LOGO !== 'undefined' && LOGO.complete && LOGO.naturalWidth > 0,
  );

  const reference: Record<string, { w: number; h: number }> = {};
  for (const q of [1, 2, 3]) {
    reference[q] = await page.evaluate(
      ({ cfg, scale }) => {
        const $ = (id: string) => document.getElementById(id) as HTMLInputElement;
        document
          .querySelector('#seg button[data-v="1"]')!
          .dispatchEvent(new MouseEvent('click', { bubbles: true }));
        $('txt').value = cfg.text;
        $('nome').value = cfg.name;
        $('usr').value = cfg.user;
        $('rd').checked = cfg.rounded;
        $('bd').checked = cfg.badge;
        $('sh').checked = cfg.shadow;
        $('fb').checked = cfg.fullBleed;
        $('w').value = String(cfg.width);
        $('av').value = String(cfg.avatar);
        $('nf').value = String(cfg.nameFont);
        $('sm').value = String(cfg.sideMargin);
        $('ns').value = String(cfg.nameSpacing);
        $('tf').value = String(cfg.textFont);
        $('ls').value = String(cfg.textSpacing);
        $('lh').value = String(cfg.lineHeight);
        $('pv').value = String(cfg.vPadding);
        $('gp').value = String(cfg.blockGap);
        $('q').value = String(scale);
        draw();
        return { w: cv.width, h: cv.height };
      },
      { cfg: CARD, scale: q },
    );
  }

  await page.goto('/tests/harness/engine.html');
  await page.waitForFunction(() => window.__ready === true);
  const ours = await page.evaluate(async (cfg) => {
    const logo = await window.__loadImage!('/tests/fixtures/logo-card.png');
    const out: Record<string, { w: number; h: number }> = {};
    for (const q of [1, 2, 3]) {
      const res = window.__engine!.renderCard(cfg, q, logo);
      out[q] = { w: res.width, h: res.height };
    }
    return out;
  }, CARD as unknown as Record<string, unknown>);

  expect(ours).toEqual(reference);
});

test('selo: dimensões idênticas em 1×, 2× e 4×', async ({ page }) => {
  await page.goto(refUrl('seal.html'));
  await page.waitForFunction(() => window.__ref && window.__ref.state.logo);

  const reference: Record<string, { w: number; h: number }> = {};
  for (const q of [1, 2, 4]) {
    reference[q] = await page.evaluate((scale) => {
      const st = window.__ref!.state;
      st.name = 'HitsForró';
      st.handle = '@hitsforro';
      st.ver = true;
      st.shd = true;
      st.theme = 'claro';
      st.alpha = 0.94;
      st.w = 300;
      st.q = scale;
      st.clip = false;
      const z = window.__ref!.size();
      const s = (st.w * st.q) / z.L.w;
      return { w: Math.round(z.w * s), h: Math.round(z.h * s) };
    }, q);
  }

  await page.goto('/tests/harness/engine.html');
  await page.waitForFunction(() => window.__ready === true);
  const ours = await page.evaluate(async (cfg) => {
    const logo = await window.__loadImage!('/tests/fixtures/logo-seal.png');
    const out: Record<string, { w: number; h: number }> = {};
    for (const q of [1, 2, 4]) {
      const res = window.__engine!.renderSeal(cfg, q, logo);
      out[q] = { w: res.width, h: res.height };
    }
    return out;
  }, SEAL as unknown as Record<string, unknown>);

  expect(ours).toEqual(reference);
});
