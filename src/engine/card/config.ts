/**
 * CardConfig + derive() — tradução direta de `cur()` no `reference/card.html`.
 *
 * Regra 3 da arquitetura: um formato de config serve para save, preset, backup
 * e URL. Regra 4: só o que muda o PNG entra aqui (qualidade de export é
 * parâmetro de render, não de config).
 */
import { DEF, VS } from './constants';

export type CardVersion = 1 | 2;
export type Quality = 1 | 2 | 3;

export interface CardConfig {
  version: CardVersion;
  // conteúdo
  text: string;
  name: string;
  user: string;
  // aparência
  rounded: boolean;
  badge: boolean;
  shadow: boolean;
  fullBleed: boolean;
  // ajuste fino
  width: number;
  avatar: number;
  nameFont: number;
  sideMargin: number;
  nameSpacing: number;
  textFont: number;
  textSpacing: number;
  lineHeight: number;
  vPadding: number;
  blockGap: number;
}

/** Base de design (`VS` no original). */
export interface VsEntry {
  w: number;
  pad: [number, number, number, number];
  gap: number;
  av: number;
  avr: number;
  r: number;
  nf: number;
  nl: number;
  ns: number;
  bs: number;
  bg: number;
  rg?: number;
  tf: number;
  tl: number;
  tlh: number;
  ag?: number;
  uf?: number;
  ul?: number;
  us?: number;
}

/** Valores dos sliders no padrão (`DEF` no original). */
export interface DefEntry {
  w: number;
  av: number;
  nf: number;
  tf: number;
  ls: number;
  pv: number;
  gp: number;
  lh: number;
  ns: number;
  sm: number;
}

/** Tudo o que o desenho precisa, calculado a cada render e nunca salvo. */
export interface Derived {
  w: number;
  pad: [number, number, number, number];
  gap: number;
  av: number;
  avr: number;
  r: number;
  nf: number;
  nl: number;
  ns: number;
  bs: number;
  bg: number;
  rg: number;
  tf: number;
  tl: number;
  tlh: number;
  ag: number;
  uf: number;
  ul: number;
  us: number;
}

/** Conteúdo e toggles iniciais — o que o `resetSl()` do original não mexe. */
const BASE_CARD: CardConfig = {
  version: 2,
  text: 'A nova geração nunca vai entender a sensação de ouvir uma música como essa... 🥹🎵',
  name: 'HITS FORRÓ',
  user: '@hitsforro',
  rounded: true,
  badge: true,
  shadow: false,
  fullBleed: false,
  width: 900,
  avatar: 95,
  nameFont: 35,
  sideMargin: 0,
  nameSpacing: 1.5,
  textFont: 47,
  textSpacing: 3.5,
  lineHeight: 118,
  vPadding: 8,
  blockGap: 10,
};

/**
 * `resetSl()` do original: reaplica `DEF[version]` nos sliders e mantém
 * conteúdo e toggles. É o comportamento de "Restaurar padrão" e da troca de
 * versão (que no original chama `resetSl()`).
 */
export function withDef(version: CardVersion, cfg: CardConfig): CardConfig {
  const D = DEF[version];
  return {
    ...cfg,
    version,
    width: D.w,
    avatar: D.av,
    nameFont: D.nf,
    textFont: D.tf,
    textSpacing: D.ls,
    vPadding: D.pv,
    blockGap: D.gp,
    lineHeight: D.lh,
    nameSpacing: D.ns,
    sideMargin: D.sm || 0,
  };
}

export const DEFAULT_CARD: CardConfig = withDef(2, BASE_CARD);

/**
 * `cur()` do original. A ordem das contas é a do arquivo congelado —
 * `tlh` faz `Math.round(tf * lh / 100)`, não `tf * (lh / 100)`.
 */
export function derive(cfg: CardConfig): Derived {
  const B = VS[cfg.version];
  const av = cfg.avatar;
  const nf = cfg.nameFont;
  const tf = cfg.textFont;
  const k = nf / B.nf;
  return {
    w: cfg.width,
    pad: [cfg.vPadding, B.pad[1], cfg.vPadding, B.pad[3]],
    gap: cfg.version === 2 ? cfg.blockGap : B.gap,
    // No original, `VS[2]` não tem `rg` e a v2 nunca lê o campo — só a v1 lê,
    // e ali ele é o slider "Espaço entre perfil e texto".
    rg: cfg.version === 1 ? cfg.blockGap : (B.rg ?? 0),
    av,
    avr: (B.avr * av) / B.av,
    r: B.r,
    nf,
    nl: B.nl * k,
    ns: cfg.nameSpacing / 100,
    bs: B.bs * k,
    bg: B.bg * k,
    tf,
    tl: cfg.textSpacing / 100,
    tlh: Math.round((tf * cfg.lineHeight) / 100),
    ag: B.ag ?? 0,
    uf: (B.uf ?? 0) * k,
    ul: (B.ul ?? 0) * k,
    us: B.us ?? 0,
  };
}
