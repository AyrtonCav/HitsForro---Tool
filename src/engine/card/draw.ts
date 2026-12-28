/**
 * Desenho do cartão — tradução linha a linha de `draw()` no `reference/card.html`.
 *
 * CÓDIGO CONGELADO (ARQUITETURA.md §5.2). Ordem de operações, sinais,
 * coordenadas negativas e magic numbers são medidas de design.
 */
import { rr } from '../shared/canvas';
import { setFont, setMeasureFont, txt, wLS, wrap } from '../shared/text';
import { CHECK, INK, M, OUTER } from './constants';
import { derive, type CardConfig, type Derived } from './config';

export interface CardLayout {
  /** Derivados de `cur()`. */
  S: Derived;
  /** Linhas já quebradas, medidas com a fonte do texto. */
  lines: string[];
  /** Altura da área branca. */
  h: number;
  /** Margem lateral branca (`m` no original). */
  m: number;
  /** Margem extra do PNG (`Mx` no original): 0 em fullBleed. */
  Mx: number;
  nome: string;
  user: string;
}

/**
 * Cabeçalho de `draw()`: monta a config derivada, mede as linhas e calcula a
 * altura. Sai antes de tocar no canvas — é o que permite `measureCard()`.
 */
export function cardLayout(cfg: CardConfig): CardLayout {
  const S = derive(cfg);
  const fb = cfg.fullBleed;
  const Mx = fb ? 0 : 36;
  const m = fb ? Math.max(0, (1080 - S.w) / 2) : cfg.sideMargin;
  const text = cfg.text.trim() || ' ';
  const nome = cfg.name.trim();
  const user = cfg.version === 2 ? cfg.user.trim() : '';
  const [pt, pr, pb, pl] = S.pad;
  let lines: string[];
  let h: number;
  setMeasureFont(400, S.tf);
  if (cfg.version === 1) {
    lines = wrap(text, S.w - pl - S.av - S.gap - pr, S.tl * S.tf);
    h = pt + Math.max(S.av, S.nl + S.rg + lines.length * S.tlh) + pb;
  } else {
    lines = wrap(text, S.w - pl - pr, S.tl * S.tf);
    h = pt + Math.max(S.av, S.nl + (user ? S.ul : 0)) + S.gap + lines.length * S.tlh + pb;
  }
  return { S, lines, h, m, Mx, nome, user };
}

function avatar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  S: Derived,
  logo: HTMLImageElement | null,
): void {
  ctx.save();
  rr(ctx, x, y, S.av, S.av, S.avr);
  ctx.clip();
  if (logo && logo.complete && logo.naturalWidth) ctx.drawImage(logo, x, y, S.av, S.av);
  ctx.restore();
}

function nameRow(
  ctx: CanvasRenderingContext2D,
  nome: string,
  x: number,
  y: number,
  S: Derived,
  badge: boolean,
): void {
  setFont(ctx, 700, S.nf);
  ctx.fillStyle = INK;
  txt(ctx, nome, x, y, S.nl, S.nf, S.ns * S.nf);
  if (badge && nome) {
    const nw = wLS(nome, S.ns * S.nf);
    ctx.save();
    ctx.translate(x + nw + S.bg, y + (S.nl - S.bs) / 2);
    ctx.scale(S.bs / 40, S.bs / 40);
    ctx.fillStyle = '#0095F6';
    ctx.fill(OUTER());
    ctx.fillStyle = '#fff';
    ctx.fill(CHECK());
    ctx.restore();
  }
}

function lines_(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  S: Derived,
): void {
  setFont(ctx, 400, S.tf);
  ctx.fillStyle = INK;
  lines.forEach((l, i) => txt(ctx, l, x, y + i * S.tlh, S.tlh, S.tf, S.tl * S.tf));
}

/**
 * Corpo de `draw()` a partir do `setTransform` já aplicado pelo chamador.
 * `scale` é só o `sc` usado nos parâmetros de sombra (copiado do original).
 */
export function drawCard(
  ctx: CanvasRenderingContext2D,
  cfg: CardConfig,
  scale: number,
  logo: HTMLImageElement | null,
): void {
  const { S, lines, h, m, Mx, nome, user } = cardLayout(cfg);
  const round = cfg.rounded;
  const badge = cfg.badge;
  const sh = cfg.shadow;
  ctx.clearRect(-(Mx + m), -M, S.w + 2 * (m + Mx), h + 2 * M);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.save();
  if (sh) {
    ctx.shadowColor = 'rgba(0,0,0,.24)';
    ctx.shadowBlur = 24 * scale;
    ctx.shadowOffsetY = 6 * scale;
  }
  ctx.fillStyle = '#fff';
  rr(ctx, -m, 0, S.w + 2 * m, h, round ? S.r : 0);
  ctx.fill();
  ctx.restore();
  const [pt, , , pl] = S.pad;
  avatar(ctx, pl, pt, S, logo);
  if (cfg.version === 1) {
    const x = pl + S.av + S.gap;
    nameRow(ctx, nome, x, pt, S, badge);
    lines_(ctx, lines, x, pt + S.nl + S.rg, S);
  } else {
    const ih = S.nl + (user ? S.ul : 0);
    const rh = Math.max(S.av, ih);
    const x = pl + S.av + S.ag;
    const y = pt + (rh - ih) / 2;
    nameRow(ctx, nome, x, y, S, badge);
    if (user) {
      setFont(ctx, 600, S.uf);
      ctx.fillStyle = '#6e6e73';
      txt(ctx, user, x, y + S.nl, S.ul, S.uf, S.us * S.uf);
    }
    lines_(ctx, lines, pl, pt + rh + S.gap, S);
  }
}
