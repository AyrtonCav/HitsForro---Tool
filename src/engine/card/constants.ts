/**
 * Constantes medidas de design do cartão — copiadas do `reference/card.html`.
 * Nenhum número aqui pode ser arredondado, aproximado ou renomeado sem que o
 * golden test continue com diff zero. Ver ARQUITETURA.md §5.3.
 */
import type { CardVersion, DefEntry, VsEntry } from './config';

export const INK = '#252525';

/** Margem fixa do PNG (px de design, fora da área branca). */
export const M = 36;

/**
 * `VS` do original. Repare que a v2 **não tem `rg`** e a v1 não tem
 * `ag/uf/ul/us`: esses campos ficam `undefined` na versão original e nenhum
 * caminho de desenho da versão correspondente os lê.
 */
export const VS: Record<CardVersion, VsEntry> = {
  1: {
    w: 1001,
    pad: [18, 14, 18, 15],
    gap: 15,
    av: 142,
    avr: 63,
    r: 28,
    nf: 41,
    nl: 51,
    ns: 0,
    bs: 38,
    bg: 12,
    rg: 5,
    tf: 45,
    tl: 0.03,
    tlh: 53,
  },
  2: {
    w: 968,
    pad: [15, 22, 15, 22],
    gap: 12,
    av: 110,
    avr: 55,
    r: 28,
    ag: 13,
    nf: 34,
    nl: 38,
    ns: 0.04,
    bs: 33,
    bg: 8,
    uf: 32,
    ul: 38,
    us: 0.03,
    tf: 45,
    tl: 0.03,
    tlh: 55,
  },
};

/** Padrões dos sliders ("Restaurar padrão" e troca de versão). */
export const DEF: Record<CardVersion, DefEntry> = {
  1: { w: 980, av: 142, nf: 43, tf: 48, ls: 3.5, pv: 14, gp: 5, lh: 117, ns: 0, sm: 0 },
  2: { w: 900, av: 95, nf: 35, tf: 47, ls: 3.5, pv: 8, gp: 10, lh: 118, ns: 1.5, sm: 0 },
};

const OUTER_D =
  'M19.998 3.094 14.638 0l-2.972 5.15H5.432v6.354L0 14.64 3.094 20 0 25.359l5.432 3.137v5.905h5.975L14.638 40l5.36-3.094L25.358 40l3.232-5.6h6.162v-6.01L40 25.359 36.905 20 40 14.641l-5.248-3.03v-6.46h-6.419L25.358 0l-5.36 3.094Z';
const CHECK_D =
  'M27.413 14.319l2.254 2.287-11.43 11.5-6.835-6.93 2.244-2.258 4.587 4.581 9.18-9.18Z';

// Path2D não existe fora do browser (Vitest roda em Node), então os caminhos
// são criados sob demanda. O resultado é o mesmo objeto em todos os renders.
let outerPath: Path2D | null = null;
let checkPath: Path2D | null = null;

export function OUTER(): Path2D {
  if (!outerPath) outerPath = new Path2D(OUTER_D);
  return outerPath;
}

export function CHECK(): Path2D {
  if (!checkPath) checkPath = new Path2D(CHECK_D);
  return checkPath;
}
