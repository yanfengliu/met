/**
 * What is cut in the stone of the seated king (./hall-pharaoh.ts), drawn on the hall's sheet (./hall-print.ts): columns of signs between ruled lines, as P1 shows
 * them on his pillar and the back of his seat, the pleats of his headcloth, and the label beside him. The signs are common ones in no order; they say nothing.
 */
import { seededRandom } from '../lib/organic.js';
import type { Cell, On } from './hall-pictures.js';

type Ink = CanvasRenderingContext2D;
const part = (x: number, y: number, w: number, h: number): Cell => ({ x: 1728 + x, y: 1024 + y, w, h });

/** The grounds' brightness: a face that wears one is tinted lighter by as much. */
export const GROUND = 0.8;
/** Panels of columns, 320 pixels to a metre: the seat's lower back, its upper back either side of the pillar, the pillar, and a strip for the seat's front. */
export const SIGNS = { seat: part(0, 0, 320, 208), left: part(0, 208, 107, 96), pillar: part(107, 208, 106, 304), right: part(213, 208, 107, 96), front: part(0, 304, 48, 208) } as const;
export const LABEL = part(214, 306, 106, 60);
/** Upright grooves, `every` pixels apart. The sheet under them, from y 1427 down, holds the dishes of the cases beside the Grand Staircase. */
export const PLEATS = { x: 324, y: 1344, w: 620, h: 80, every: 8 } as const;

/** Signs in a box one unit wide and high, y down. */
const DRAWN: readonly ((ctx: Ink) => void)[] = [
  // A sun, water, a reed leaf, a basket, a mouth and a loaf.
  (ctx) => { ctx.arc(0.5, 0.5, 0.3, 0, 2 * Math.PI); ctx.moveTo(0.58, 0.5); ctx.arc(0.5, 0.5, 0.08, 0, 2 * Math.PI); },
  (ctx) => { for (let k = 0; k <= 8; k++) ctx.lineTo(0.06 + 0.11 * k, k % 2 === 0 ? 0.58 : 0.42); },
  (ctx) => { ctx.moveTo(0.42, 0.95); ctx.lineTo(0.42, 0.3); ctx.quadraticCurveTo(0.45, 0.05, 0.62, 0.06); ctx.quadraticCurveTo(0.68, 0.4, 0.44, 0.72); },
  (ctx) => { ctx.moveTo(0.08, 0.4); ctx.lineTo(0.92, 0.4); ctx.quadraticCurveTo(0.8, 0.72, 0.5, 0.72); ctx.quadraticCurveTo(0.2, 0.72, 0.08, 0.4); },
  (ctx) => { ctx.moveTo(0.06, 0.5); ctx.quadraticCurveTo(0.5, 0.2, 0.94, 0.5); ctx.quadraticCurveTo(0.5, 0.8, 0.06, 0.5); },
  (ctx) => { ctx.moveTo(0.24, 0.66); ctx.arc(0.5, 0.66, 0.26, Math.PI, 0); ctx.closePath(); },
  // A bird, a looped cross, a sceptre, a house, a forearm and a feather.
  (ctx) => { ctx.moveTo(0.86, 0.86); ctx.quadraticCurveTo(0.3, 0.72, 0.28, 0.34); ctx.arc(0.36, 0.22, 0.12, Math.PI * 0.8, Math.PI * 2.3); ctx.quadraticCurveTo(0.74, 0.5, 0.86, 0.86); ctx.moveTo(0.52, 0.76); ctx.lineTo(0.5, 0.97); ctx.lineTo(0.36, 0.97); },
  (ctx) => { ctx.moveTo(0.5, 0.95); ctx.lineTo(0.5, 0.48); ctx.bezierCurveTo(0.2, 0.2, 0.36, 0.04, 0.5, 0.04); ctx.bezierCurveTo(0.64, 0.04, 0.8, 0.2, 0.5, 0.48); ctx.moveTo(0.22, 0.52); ctx.lineTo(0.78, 0.52); },
  (ctx) => { ctx.moveTo(0.36, 0.97); ctx.lineTo(0.48, 0.86); ctx.lineTo(0.62, 0.97); ctx.moveTo(0.48, 0.86); ctx.lineTo(0.5, 0.16); ctx.lineTo(0.3, 0.24); ctx.moveTo(0.5, 0.16); ctx.lineTo(0.72, 0.06); },
  (ctx) => { ctx.moveTo(0.34, 0.74); ctx.lineTo(0.12, 0.74); ctx.lineTo(0.12, 0.3); ctx.lineTo(0.88, 0.3); ctx.lineTo(0.88, 0.74); ctx.lineTo(0.66, 0.74); },
  (ctx) => { ctx.moveTo(0.1, 0.36); ctx.lineTo(0.1, 0.58); ctx.lineTo(0.7, 0.58); ctx.lineTo(0.92, 0.46); ctx.lineTo(0.72, 0.47); ctx.lineTo(0.24, 0.46); },
  (ctx) => { ctx.moveTo(0.44, 0.96); ctx.lineTo(0.44, 0.2); ctx.bezierCurveTo(0.44, 0.02, 0.76, 0.06, 0.66, 0.24); ctx.quadraticCurveTo(0.64, 0.6, 0.44, 0.76); },
];

/** Cuts lines into the ground: their dark, and the light on their lower lips. */
function cut(ctx: Ink, wide: number, path: (ctx: Ink) => void): void {
  for (const [by, tone] of [[wide * 0.75, 'rgba(255, 255, 255, 0.24)'], [0, 'rgba(0, 0, 0, 0.36)']] as const) {
    ctx.save();
    ctx.translate(by, by);
    ctx.strokeStyle = tone;
    ctx.lineWidth = wide;
    ctx.beginPath();
    path(ctx);
    ctx.stroke();
    ctx.restore();
  }
}

/** A panel of `columns` between ruled lines, its signs one, two or three to a row. */
function panel(ctx: Ink, on: On, place: Cell, columns: number, random: () => number): void {
  const grey = Math.round(255 * GROUND);
  on(ctx, place, `rgb(${String(grey)}, ${String(grey)}, ${String(grey)})`, (w, h) => {
    const step = (w - 6) / columns;
    ctx.lineJoin = 'round';
    cut(ctx, 1.6, () => { ctx.rect(3, 4, w - 7, h - 9); for (let k = 1; k < columns; k++) { ctx.moveTo(3 + step * k, 4); ctx.lineTo(3 + step * k, h - 5); } });
    for (let k = 0; k < columns; k++) {
      let y = 9;
      while (y < h - 22) {
        // Two low signs one over the other, two tall ones side by side, or a single one.
        const pair = random() < 0.4;
        const size = Math.min(step * (pair ? 0.46 : 0.72), h - 8 - y);
        for (let i = 0; i < (pair ? 2 : 1); i++) {
          const sign = DRAWN[Math.floor(random() * DRAWN.length)];
          if (sign === undefined) continue;
          ctx.save();
          ctx.translate(3 + step * (k + (pair ? 0.03 + 0.48 * i : 0.14)), y);
          cut(ctx, 1.9, (c) => { c.scale(size, size); sign(c); c.scale(1 / size, 1 / size); });
          ctx.restore();
        }
        y += size * 0.94 + 2;
      }
    }
  });
}

export function signs(ctx: Ink, on: On): void {
  const random = seededRandom(1853);
  panel(ctx, on, SIGNS.seat, 5, random);
  panel(ctx, on, SIGNS.left, 2, random);
  panel(ctx, on, SIGNS.right, 2, random);
  panel(ctx, on, SIGNS.pillar, 2, random);
  panel(ctx, on, SIGNS.front, 1, random);
  on(ctx, LABEL, '#ece7da', (w) => {
    ctx.fillStyle = 'rgba(60, 54, 46, 0.85)';
    ctx.font = 'bold 9px "Helvetica Neue", Helvetica, Arial, sans-serif';
    ctx.fillText('Seated King', 8, 15);
    ctx.fillStyle = 'rgba(60, 54, 46, 0.5)';
    for (let k = 0; k < 6; k++) ctx.fillRect(8, 22 + 5.6 * k, (w - 16) * (k === 5 ? 0.55 : 0.88 + 0.1 * random()), 1.6);
  });
  const grey = Math.round(255 * GROUND);
  on(ctx, PLEATS, `rgb(${String(grey)}, ${String(grey)}, ${String(grey)})`, (w, h) => {
    for (let x = 0; x < w; x += PLEATS.every) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(x + 2, 0, 2, h);
    }
  });
}
