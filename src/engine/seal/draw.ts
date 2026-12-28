/**
 * Desenho do selo — tradução linha a linha de `draw()` no `reference/seal.html`.
 *
 * CÓDIGO CONGELADO (ARQUITETURA.md §5.2). `s` é pixels por unidade base; o
 * `translate` e o `scale` na mesma ordem do original.
 */
import { imageHQ, rr } from '../shared/canvas';
import { D, G, H, HF, NF, P, R, THEMES } from './constants';
import { handleTxt, layout, type SealConfig } from './config';

/** `seal()` — estrela de 16 pontas, raio alternando entre `r` e `r*0.84`. */
function seal(c: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const rad = i % 2 ? r * 0.84 : r;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
  c.fillStyle = '#0095f6';
  c.strokeStyle = '#0095f6';
  c.lineWidth = 2;
  c.lineJoin = 'round';
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(cx - r * 0.42, cy + r * 0.02);
  c.lineTo(cx - r * 0.1, cy + r * 0.34);
  c.lineTo(cx + r * 0.46, cy - r * 0.3);
  c.strokeStyle = '#fff';
  c.lineWidth = r * 0.24;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

export function drawSeal(
  c: CanvasRenderingContext2D,
  cfg: SealConfig,
  s: number,
  logo: HTMLImageElement | null,
): void {
  const L = layout(cfg);
  const th = THEMES[cfg.theme];
  const M = L.M;
  c.save();
  c.scale(s, s);
  c.translate(M, M);
  if (cfg.shadow) {
    c.shadowColor = 'rgba(0,0,0,.38)';
    c.shadowBlur = 9 * s;
    c.shadowOffsetY = 3 * s;
  }
  rr(c, 0, 0, L.w, H, H / 2);
  c.fillStyle = 'rgba(' + th.r + ',' + th.g + ',' + th.b + ',' + cfg.alpha + ')';
  c.fill();
  c.shadowColor = 'transparent';
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
  const lx = P;
  const ly = (H - D) / 2;
  if (logo) {
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    if (cfg.clip) {
      c.beginPath();
      c.arc(lx + D / 2, ly + D / 2, D / 2, 0, Math.PI * 2);
      c.clip();
    }
    c.drawImage(imageHQ(logo, D * s), lx, ly, D, D);
    c.restore();
  }
  const tx = P + D + G;
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.font = NF;
  c.fillStyle = th.n;
  c.fillText(cfg.name, tx, 26);
  c.font = HF;
  c.fillStyle = th.h;
  c.fillText(handleTxt(cfg), tx, 46);
  if (cfg.verified) seal(c, tx + L.nw + 6 + R, 27, R);
  c.restore();
}
