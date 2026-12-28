/**
 * Gera os golden PNGs a partir das ferramentas congeladas em reference/.
 *
 *   npm run capture
 *
 * Só deve ser executado para ADICIONAR casos à matriz. Um golden que quebrou
 * significa que o port em src/engine/ regrediu — o conserto é no port.
 *
 * Saída:
 *   tests/golden/<nome>.png        PNG de referência
 *   tests/golden/cases.json        config exata de cada caso
 *   tests/fixtures/logo-card.png   logo embutido no card.html (512×512)
 *   tests/fixtures/logo-seal.png   logo embutido no seal.html (1024×1024)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REF = path.join(ROOT, 'reference');
const GOLDEN = path.join(ROOT, 'tests', 'golden');
const FIXTURES = path.join(ROOT, 'tests', 'fixtures');

const VIEWPORT = { width: 1200, height: 900 };

// ─── matriz de casos ────────────────────────────────────────────────────────
// CardConfig: só o que muda o PNG. quality é o `sc` do original (#q).
const card = (id, label, over) => ({
  id,
  label,
  kind: 'card',
  config: {
    version: 1,
    text: 'Bora pro forró! 🔥',
    name: 'HITS FORRÓ',
    user: '@hitsforro',
    rounded: true,
    badge: true,
    shadow: false,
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
    quality: 2,
    ...over,
  },
});

// Ajuste fino na v2 usa os DEF da v2.
const V2 = {
  width: 900,
  avatar: 95,
  nameFont: 35,
  textFont: 47,
  textSpacing: 3.5,
  vPadding: 8,
  blockGap: 10,
  lineHeight: 118,
  nameSpacing: 1.5,
  sideMargin: 0,
};

const LONG_TEXT =
  'A nova geração nunca vai entender a sensação de ouvir uma música como essa e ' +
  'lembrar de tudo que viveu naquela noite de São João, com a sanfona tocando alto ' +
  'e o pé na poeira até o sol raiar, sem pressa nenhuma de ir embora.';

const seal = (id, label, over) => ({
  id,
  label,
  kind: 'seal',
  config: {
    name: 'HitsForró',
    handle: '@hitsforro',
    verified: true,
    shadow: true,
    theme: 'claro',
    alpha: 0.94,
    width: 300,
    quality: 4,
    clip: false,
    ...over,
  },
});

const CASES = [
  card('card-01-v1-curto', 'Cartão v1 · padrão, texto curto', { version: 1 }),
  card('card-02-v1-longo', 'Cartão v1 · texto longo (quebra de linha)', {
    version: 1,
    text: LONG_TEXT,
  }),
  card('card-03-v1-sem-badge', 'Cartão v1 · badge desligado', {
    version: 1,
    badge: false,
  }),
  card('card-04-v1-sombra-sem-cantos', 'Cartão v1 · sombra ligada, cantos retos', {
    version: 1,
    shadow: true,
    rounded: false,
  }),
  card('card-05-v2-padrao', 'Cartão v2 · padrão com usuário', {
    ...V2,
    version: 2,
    text: 'A nova geração nunca vai entender a sensação de ouvir uma música como essa... 🥹🎵',
  }),
  card('card-06-v2-sem-usuario', 'Cartão v2 · usuário vazio', {
    ...V2,
    version: 2,
    user: '',
    text: 'A nova geração nunca vai entender a sensação de ouvir uma música como essa... 🥹🎵',
  }),
  card('card-07-v2-emoji-acento', 'Cartão v2 · emoji + acentuação', {
    ...V2,
    version: 2,
    text: '🥹🎵 ção ãõ — coração, ilusão, canção, emoção 🎶',
  }),
  card('card-08-v2-fullbleed', 'Cartão v2 · margem até a borda', {
    ...V2,
    version: 2,
    fullBleed: true,
    text: 'Margem branca até a borda do vídeo.',
  }),

  seal('seal-09-claro-ver-sombra', 'Selo · claro, verificado + sombra, q=4', {}),
  seal('seal-10-escuro-alpha50', 'Selo · escuro, transparência 50%', {
    theme: 'escuro',
    alpha: 0.5,
  }),
  seal('seal-11-azul-sem-verificado', 'Selo · azul, sem verificado', {
    theme: 'azul',
    verified: false,
  }),
  seal('seal-12-claro-sem-sombra', 'Selo · claro, sem sombra (caixa menor)', {
    shadow: false,
  }),
];

// ─── helpers ────────────────────────────────────────────────────────────────
function pngSize(buf) {
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function writePng(file, dataUrl, expected) {
  const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  const buf = Buffer.from(b64, 'base64');
  const got = pngSize(buf);
  if (got.w !== expected.w || got.h !== expected.h) {
    throw new Error(
      `${file}: esperava ${expected.w}×${expected.h}, veio ${got.w}×${got.h}`,
    );
  }
  fs.writeFileSync(file, buf);
  return got;
}

function extractLogo(htmlFile, outFile) {
  const src = fs.readFileSync(htmlFile, 'utf8');
  const m = src.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/);
  if (!m) throw new Error(`${htmlFile}: logo base64 não encontrado`);
  fs.writeFileSync(outFile, Buffer.from(m[1], 'base64'));
  return pngSize(fs.readFileSync(outFile));
}

// ─── captura ────────────────────────────────────────────────────────────────
fs.mkdirSync(GOLDEN, { recursive: true });
fs.mkdirSync(FIXTURES, { recursive: true });

const logoCard = extractLogo(path.join(REF, 'card.html'), path.join(FIXTURES, 'logo-card.png'));
const logoSeal = extractLogo(path.join(REF, 'seal.html'), path.join(FIXTURES, 'logo-seal.png'));
console.log(`logo card  ${logoCard.w}×${logoCard.h}`);
console.log(`logo seal  ${logoSeal.w}×${logoSeal.h}`);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on('pageerror', (e) => {
  console.error('erro na página de referência:', e);
  process.exitCode = 1;
});

const url = (f) => new URL(`file:///${path.join(REF, f).replace(/\\/g, '/')}`).href;
const out = [];

for (const c of CASES) {
  if (c.kind === 'card') {
    await page.goto(url('card.html'));
    // a logo embutida é uma Image global; o avatar só desenha depois dela decodificar
    await page.waitForFunction(
      () => typeof LOGO !== 'undefined' && LOGO.complete && LOGO.naturalWidth > 0,
    );
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const res = await page.evaluate((cfg) => {
      const $ = (id) => document.getElementById(id);
      // troca de versão: o botão chama resetSl() + draw()
      document.querySelector(`#seg button[data-v="${cfg.version}"]`).click();
      $('txt').value = cfg.text;
      $('nome').value = cfg.name;
      $('usr').value = cfg.user;
      $('rd').checked = cfg.rounded;
      $('bd').checked = cfg.badge;
      $('sh').checked = cfg.shadow;
      $('fb').checked = cfg.fullBleed;
      $('w').value = cfg.width;
      $('av').value = cfg.avatar;
      $('nf').value = cfg.nameFont;
      $('sm').value = cfg.sideMargin;
      $('ns').value = cfg.nameSpacing;
      $('tf').value = cfg.textFont;
      $('ls').value = cfg.textSpacing;
      $('lh').value = cfg.lineHeight;
      $('pv').value = cfg.vPadding;
      $('gp').value = cfg.blockGap;
      $('q').value = String(cfg.quality);
      draw();
      return {
        dataUrl: cv.toDataURL('image/png'),
        width: cv.width,
        height: cv.height,
      };
    }, c.config);

    const file = path.join(GOLDEN, `${c.id}.png`);
    const size = writePng(file, res.dataUrl, { w: res.width, h: res.height });
    out.push({ ...c, golden: `${c.id}.png`, width: size.w, height: size.h });
    console.log(`${c.id.padEnd(30)} ${size.w}×${size.h}`);
  } else {
    await page.goto(url('seal.html'));
    await page.waitForFunction(() => window.__ref && window.__ref.state.logo);
    await page.evaluate(() => document.fonts.ready.then(() => true));

    const res = await page.evaluate((cfg) => {
      const st = window.__ref.state;
      st.name = cfg.name;
      st.handle = cfg.handle;
      st.ver = cfg.verified;
      st.shd = cfg.shadow;
      st.theme = cfg.theme;
      st.alpha = cfg.alpha;
      st.w = cfg.width;
      st.q = cfg.quality;
      st.clip = cfg.clip;

      const z = window.__ref.size();
      const s = st.w * st.q / z.L.w;
      const cv = document.createElement('canvas');
      cv.width = Math.round(z.w * s);
      cv.height = Math.round(z.h * s);
      window.__ref.draw(cv.getContext('2d'), s);
      return {
        dataUrl: cv.toDataURL('image/png'),
        width: cv.width,
        height: cv.height,
        layoutW: z.L.w,
        layoutH: z.h,
      };
    }, c.config);

    const file = path.join(GOLDEN, `${c.id}.png`);
    const size = writePng(file, res.dataUrl, { w: res.width, h: res.height });
    out.push({
      ...c,
      golden: `${c.id}.png`,
      width: size.w,
      height: size.h,
      layoutW: res.layoutW,
      layoutH: res.layoutH,
    });
    console.log(`${c.id.padEnd(30)} ${size.w}×${size.h}`);
  }
}

fs.writeFileSync(
  path.join(GOLDEN, 'cases.json'),
  `${JSON.stringify({ viewport: VIEWPORT, deviceScaleFactor: 1, cases: out }, null, 2)}\n`,
);

await browser.close();
console.log(`\n${out.length} goldens em tests/golden/`);
