/**
 * Unidade do motor do selo — só o que é puro.
 *
 * `layout()` precisa de um contexto 2D real, então a geometria é coberta pelo
 * golden (tests/visual.spec.ts) e por tests/dimensions.spec.ts.
 */
import { describe, expect, it } from 'vitest';
import { D, G, H, HF, M0, NF, P, R, THEMES } from '../src/engine/seal/constants';
import { DEFAULT_SEAL, handleTxt } from '../src/engine/seal/config';
import { sealFileName } from '../src/engine/render';

describe('constantes congeladas', () => {
  it('geometria base bate com o reference/seal.html', () => {
    expect({ H, P, D, G, R, M0 }).toEqual({ H: 64, P: 8, D: 48, G: 11, R: 9, M0: 16 });
  });

  it('fontes batem com o original', () => {
    const FONT =
      '-apple-system,"SF Pro Display","SF Pro Text","Helvetica Neue",Inter,Arial,sans-serif';
    expect(NF).toBe('700 21px ' + FONT);
    expect(HF).toBe('400 14px ' + FONT);
  });

  it('temas batem com o original', () => {
    expect(THEMES).toEqual({
      claro: { r: 244, g: 244, b: 246, n: '#111216', h: '#6c6c74' },
      escuro: { r: 18, g: 18, b: 24, n: '#ffffff', h: '#b4b4c0' },
      azul: { r: 10, g: 26, b: 130, n: '#ffffff', h: '#c6d0ff' },
    });
  });

  it('estado inicial bate com o original', () => {
    expect(DEFAULT_SEAL).toMatchObject({
      name: 'HitsForró',
      handle: '@hitsforro',
      verified: true,
      shadow: true,
      theme: 'claro',
      alpha: 0.94,
      width: 300,
      quality: 4,
    });
  });
});

describe('handleTxt()', () => {
  it('prefixa @ quando falta', () => {
    expect(handleTxt({ ...DEFAULT_SEAL, handle: 'hitsforro' })).toBe('@hitsforro');
  });

  it('não duplica @', () => {
    expect(handleTxt(DEFAULT_SEAL)).toBe('@hitsforro');
  });

  it('vazio continua vazio', () => {
    expect(handleTxt({ ...DEFAULT_SEAL, handle: '   ' })).toBe('');
  });
});

describe('nome do arquivo exportado', () => {
  it('segue o slug do original, inclusive sem acento', () => {
    // "HitsForró" → "hitsforr" no original; a largura é a do canvas exportado
    expect(sealFileName(DEFAULT_SEAL, 1387)).toBe('selo-hitsforr-1387px.png');
  });

  it('nome vazio cai em "selo" (e o prefixo se repete, como no original)', () => {
    expect(sealFileName({ ...DEFAULT_SEAL, name: '' }, 640)).toBe('selo-selo-640px.png');
    expect(sealFileName({ ...DEFAULT_SEAL, name: '🛸' }, 640)).toBe('selo-selo-640px.png');
  });

  it('hífens das pontas são aparados', () => {
    expect(sealFileName({ ...DEFAULT_SEAL, name: 'Ação & Cia' }, 500)).toBe('selo-a-o-cia-500px.png');
  });
});
