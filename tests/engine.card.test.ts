/**
 * Unidade do motor do cartão — só o que é puro.
 *
 * Geometria e pixels são cobertos por tests/visual.spec.ts (Playwright), que
 * compara contra os goldens. Aqui garantimos que os números congelados e as
 * fórmulas de `derive()` não mudem por acidente.
 */
import { describe, expect, it } from 'vitest';
import { DEF, VS } from '../src/engine/card/constants';
import { DEFAULT_CARD, derive, withDef, type CardConfig } from '../src/engine/card/config';
import { cardFileName } from '../src/engine/render';

describe('constantes congeladas', () => {
  it('VS bate com o reference/card.html', () => {
    expect(VS[1]).toEqual({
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
    });
    expect(VS[2]).toEqual({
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
    });
  });

  it('DEF bate com o reference/card.html', () => {
    expect(DEF[1]).toEqual({ w: 980, av: 142, nf: 43, tf: 48, ls: 3.5, pv: 14, gp: 5, lh: 117, ns: 0, sm: 0 });
    expect(DEF[2]).toEqual({ w: 900, av: 95, nf: 35, tf: 47, ls: 3.5, pv: 8, gp: 10, lh: 118, ns: 1.5, sm: 0 });
  });
});

describe('withDef — resetSl()', () => {
  it('troca de versão reaplica o DEF da versão e mantém conteúdo', () => {
    const v1 = withDef(1, DEFAULT_CARD);
    expect(v1).toMatchObject({
      version: 1,
      width: 980,
      avatar: 142,
      nameFont: 43,
      textFont: 48,
      textSpacing: 3.5,
      vPadding: 14,
      blockGap: 5,
      lineHeight: 117,
      nameSpacing: 0,
      sideMargin: 0,
    });
    // conteúdo e toggles vêm do original, não do DEF
    expect(v1.text).toBe(DEFAULT_CARD.text);
    expect(v1.name).toBe(DEFAULT_CARD.name);
    expect(v1.badge).toBe(true);
  });

  it('voltar para v2 devolve exatamente o DEF[2]', () => {
    expect(withDef(2, withDef(1, DEFAULT_CARD))).toEqual(DEFAULT_CARD);
  });
});

describe('derive()', () => {
  const v1 = withDef(1, DEFAULT_CARD);
  const v2 = withDef(2, DEFAULT_CARD);

  it('v1: avr é proporcional ao avatar escolhido', () => {
    expect(derive(v1).avr).toBe(63);
    expect(derive({ ...v1, avatar: 71 }).avr).toBeCloseTo(63 * (71 / 142), 10);
  });

  it('v1: escala o nome por nameFont / VS.nf', () => {
    const d = derive(v1);
    const k = 43 / 41;
    expect(d.nl).toBeCloseTo(51 * k, 10);
    expect(d.bs).toBeCloseTo(38 * k, 10);
    expect(d.bg).toBeCloseTo(12 * k, 10);
    // v1 não tem campos de usuário
    expect(d.uf).toBe(0);
    expect(d.ul).toBe(0);
    expect(d.ag).toBe(0);
  });

  it('v1: blockGap vira rg, gap continua o da versão', () => {
    expect(derive(v1).rg).toBe(5);
    expect(derive({ ...v1, blockGap: 22 }).rg).toBe(22);
    expect(derive({ ...v1, blockGap: 22 }).gap).toBe(15);
  });

  it('v2: blockGap vira gap; rg não existe na v2 e não é lido', () => {
    expect(derive(v2).gap).toBe(10);
    expect(derive({ ...v2, blockGap: 31 }).gap).toBe(31);
    // VS[2] não tem `rg` no original — o valor fica 0 e a v2 nunca o usa
    expect(derive({ ...v2, blockGap: 31 }).rg).toBe(0);
  });

  it('tlh = Math.round(tf * lh / 100)', () => {
    expect(derive(v1).tlh).toBe(56); // 48 * 117 / 100 = 56.16
    expect(derive(v2).tlh).toBe(55); // 47 * 118 / 100 = 55.46
    expect(derive({ ...v1, textFont: 72, lineHeight: 180 }).tlh).toBe(130); // 129.6
  });

  it('pad troca a primeira e a terceira margem por vPadding', () => {
    expect(derive({ ...v1, vPadding: 40 }).pad).toEqual([40, 14, 40, 15]);
    expect(derive({ ...v2, vPadding: 0 }).pad).toEqual([0, 22, 0, 22]);
  });

  it('espaçamentos viram fração', () => {
    expect(derive({ ...v2, nameSpacing: 6 }).ns).toBeCloseTo(0.06, 10);
    expect(derive({ ...v2, textSpacing: -2 }).tl).toBeCloseTo(-0.02, 10);
  });
});

describe('nome do arquivo exportado', () => {
  it('é o mesmo do original, por versão', () => {
    expect(cardFileName({ ...DEFAULT_CARD, version: 1 } satisfies CardConfig)).toBe(
      'cartao-hits-forro-v1.png',
    );
    expect(cardFileName(DEFAULT_CARD)).toBe('cartao-hits-forro-v2.png');
  });
});
