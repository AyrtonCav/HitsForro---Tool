/**
 * Teste de regressão do port — o contrato de pixels.
 *
 * Para cada caso de `tests/golden/cases.json`: monta a config, chama o motor em
 * `src/engine/`, e compara com o golden gerado a partir de `reference/*.html`
 * com diff máximo de 0 pixels.
 *
 * Falhou? O port está errado. Conserte o port, nunca o golden.
 */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

declare global {
  interface Window {
    __ready?: boolean;
    __engine?: {
      renderCard: (cfg: unknown, scale: number, logo: HTMLImageElement | null) => Rendered;
      renderSeal: (cfg: unknown, scale: number, logo: HTMLImageElement | null) => Rendered;
    };
    __loadImage?: (src: string) => Promise<HTMLImageElement>;
  }
}

interface Rendered {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

const ROOT = process.cwd();
const GOLDEN_DIR = path.join(ROOT, 'tests', 'golden');
const OUT_DIR = path.join(GOLDEN_DIR, 'out');

interface Case {
  id: string;
  label: string;
  kind: 'card' | 'seal';
  config: Record<string, unknown>;
  golden: string;
  width: number;
  height: number;
}

const { cases } = JSON.parse(fs.readFileSync(path.join(GOLDEN_DIR, 'cases.json'), 'utf8')) as {
  cases: Case[];
};

function decode(dataUrl: string): PNG {
  return PNG.sync.read(Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
}

// O motor do selo entra num commit próprio; até lá só os casos de cartão rodam.
const ACTIVE: Case['kind'][] = ['card'];

for (const c of cases.filter((x) => ACTIVE.includes(x.kind))) {
  test(`${c.id} · ${c.label}`, async ({ page }) => {
    await page.goto('/tests/harness/engine.html');
    await page.waitForFunction(() => window.__ready === true);

    const got = await page.evaluate(
      async ({ kind, config }) => {
        const eng = window.__engine!;
        const load = window.__loadImage!;
        const cfg = { ...config } as Record<string, unknown>;
        const quality = cfg.quality as number;
        const logo = await load(
          kind === 'card' ? '/tests/fixtures/logo-card.png' : '/tests/fixtures/logo-seal.png',
        );
        const res =
          kind === 'card' ? eng.renderCard(cfg, quality, logo) : eng.renderSeal(cfg, quality, logo);
        return res.canvas.toDataURL('image/png');
      },
      { kind: c.kind, config: c.config },
    );

    const actual = decode(got);
    const expected = PNG.sync.read(fs.readFileSync(path.join(GOLDEN_DIR, c.golden)));

    expect({ w: actual.width, h: actual.height }, 'dimensões do PNG').toEqual({
      w: expected.width,
      h: expected.height,
    });
    expect({ w: actual.width, h: actual.height }, 'dimensões de cases.json').toEqual({
      w: c.width,
      h: c.height,
    });

    const diff = new PNG({ width: expected.width, height: expected.height });
    const pixels = pixelmatch(
      actual.data,
      expected.data,
      diff.data,
      expected.width,
      expected.height,
      { threshold: 0, includeAA: true },
    );

    if (pixels > 0) {
      fs.mkdirSync(OUT_DIR, { recursive: true });
      fs.writeFileSync(path.join(OUT_DIR, `${c.id}.actual.png`), PNG.sync.write(actual));
      fs.copyFileSync(path.join(GOLDEN_DIR, c.golden), path.join(OUT_DIR, `${c.id}.expected.png`));
      fs.writeFileSync(path.join(OUT_DIR, `${c.id}.diff.png`), PNG.sync.write(diff));
    }

    expect(pixels, `${pixels} px diferentes — artefatos em tests/golden/out/`).toBe(0);
  });
}
