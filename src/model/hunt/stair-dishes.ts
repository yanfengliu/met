/**
 * The blue-and-white dishes in the wall cases beside the Grand Staircase (./stair-galleries.ts), drawn in code on the Great Hall's sheet of prints
 * (./hall-print.ts). Five patterns of our own in the manner of Jingdezhen's export ware, none a copy of a dish on view: a peony in scrolls, panels round a
 * bird, a lotus pond, waves round a fish, and white flowers left in a blue ground.
 */
import type { Cell, On } from './hall-pictures.js';

export const DISHES: readonly Cell[] = Array.from({ length: 5 }, (_, k) => ({ x: 328 + 112 * k, y: 1427, w: 108, h: 108 }));

type Ink = Parameters<On>[0];
const [WHITE, COBALT, WASH] = ['#eef0ee', '#27407f', '#7e95c2'];
const TURN = 2 * Math.PI;

/** Draws `n` copies of a motif round the middle, each with its foot toward it, `r` out. */
function round(ctx: Ink, n: number, r: number, draw: (k: number) => void, from = 0): void {
  for (let k = 0; k < n; k++) {
    ctx.save();
    ctx.rotate(from + (k / n) * TURN);
    ctx.translate(0, -r);
    draw(k);
    ctx.restore();
  }
}
function oval(ctx: Ink, colour: string, x: number, y: number, rx: number, ry: number, turn = 0): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, TURN);
  ctx.fill();
}
function ring(ctx: Ink, colour: string, r: number, wide: number): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = wide;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TURN);
  ctx.stroke();
}
function line(ctx: Ink, colour: string, wide: number, points: readonly (readonly [number, number])[]): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = wide;
  ctx.beginPath();
  points.forEach(([x, y], k) => { if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
}
/** An open flower: petals in the wash with a darker heart. */
function flower(ctx: Ink, petals: number, r: number, light: string, dark: string): void {
  round(ctx, petals, r * 0.58, () => { oval(ctx, dark, 0, 0, r * 0.4, r * 0.5); oval(ctx, light, 0, -r * 0.05, r * 0.28, r * 0.36); });
  oval(ctx, dark, 0, 0, r * 0.26, r * 0.26);
}

const PATTERNS: readonly ((ctx: Ink) => void)[] = [
  (ctx) => {
    round(ctx, 8, 40, (k) => { if (k % 2 === 0) flower(ctx, 5, 6.5, WASH, COBALT); else { oval(ctx, COBALT, -4, 1, 5, 2, 0.6); oval(ctx, COBALT, 4, -1, 5, 2, 0.6); } });
    ring(ctx, COBALT, 29, 1.4);
    round(ctx, 6, 18, () => { oval(ctx, COBALT, 0, 0, 3, 7, 0.5); }, 0.3);
    flower(ctx, 7, 15, WASH, COBALT);
  },
  (ctx) => {
    round(ctx, 8, 40, (k) => { oval(ctx, WASH, 0, 0, 9, 9.5); oval(ctx, WHITE, 0, 0, 7.4, 8); if (k % 2 === 0) flower(ctx, 4, 5.5, WASH, COBALT); else line(ctx, COBALT, 1.6, [[-3, 6], [0, -1], [3, -6], [0, -1], [-4, -4]]); });
    round(ctx, 8, 40, () => { line(ctx, COBALT, 1.6, [[0, -9], [0, 9]]); }, TURN / 16);
    ring(ctx, COBALT, 28, 2);
    line(ctx, COBALT, 2, [[-20, 14], [-6, 8], [6, 11], [20, 4]]);
    oval(ctx, COBALT, 0, 0, 10, 5, -0.4);
    oval(ctx, WASH, -2, 1, 6, 3, -0.4);
    oval(ctx, COBALT, 9, -7, 3.4, 3.4);
    line(ctx, COBALT, 1.8, [[-8, 3], [-17, 9], [-9, 5], [-16, 1]]);
  },
  (ctx) => {
    round(ctx, 12, 41, () => { oval(ctx, COBALT, 0, 0, 2.6, 7.5, 0.55); oval(ctx, WASH, 4.5, 1, 2, 5, -0.4); });
    ring(ctx, COBALT, 30, 1.2);
    for (const [x, y, s] of [[-9, -8, 1], [9, -3, 0.85], [0, -17, 0.7]] as const) {
      line(ctx, COBALT, 1.5, [[x, y], [x * 0.6, y + 12], [x * 0.4, 20]]);
      for (const t of [-0.7, 0, 0.7]) oval(ctx, t === 0 ? WASH : COBALT, x + 5 * s * Math.sin(t), y - 3 * s * Math.cos(t), 3.2 * s, 6.5 * s, t);
    }
    for (const y of [15, 20]) line(ctx, WASH, 1.5, [[-18, y], [-10, y - 2], [-2, y], [6, y - 2], [16, y]]);
  },
  (ctx) => {
    for (const r of [46, 40, 34]) round(ctx, 18, r, () => { oval(ctx, COBALT, 0, 0, 7.4, 5.4); oval(ctx, WHITE, 0, 1.2, 5.8, 4.2); oval(ctx, WASH, 0, 2.2, 3.4, 2.6); }, r === 40 ? TURN / 36 : 0);
    oval(ctx, WHITE, 0, 0, 29, 29);
    ring(ctx, COBALT, 28, 1.6);
    oval(ctx, COBALT, 1, 0, 14, 6, 0.35);
    oval(ctx, WASH, 2, 1, 9, 3, 0.35);
    line(ctx, COBALT, 3, [[-11, -4], [-19, -11], [-17, -4], [-20, 1], [-11, -4]]);
    oval(ctx, WHITE, 10, 3, 1.3, 1.3);
  },
  (ctx) => {
    oval(ctx, COBALT, 0, 0, 49, 49);
    round(ctx, 9, 40, () => { flower(ctx, 5, 6, WHITE, WASH); });
    ring(ctx, WHITE, 29, 1.6);
    round(ctx, 5, 17, () => { oval(ctx, WHITE, 0, 0, 3.2, 8, 0.6); }, 0.6);
    flower(ctx, 6, 14, WHITE, WASH);
  },
];

/** Draws every dish face on, filling its cell. */
export function dishes(ctx: Ink, on: On): void {
  PATTERNS.forEach((draw, k) => {
    const place = DISHES[k];
    if (place === undefined) return;
    on(ctx, place, WHITE, (w, h) => {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      draw(ctx);
      // The curve from the well up to the rim takes less light above and more below.
      const curve = ctx.createLinearGradient(0, -52, 0, 52);
      curve.addColorStop(0, 'rgba(40, 50, 74, 0.34)');
      curve.addColorStop(0.5, 'rgba(40, 50, 74, 0.05)');
      curve.addColorStop(1, 'rgba(255, 255, 255, 0.3)');
      ctx.fillStyle = curve;
      ctx.beginPath();
      ctx.arc(0, 0, 54, 0, TURN);
      ctx.arc(0, 0, 29, 0, TURN, true);
      ctx.fill();
      ring(ctx, WHITE, 52, 3);
      ring(ctx, COBALT, 50, 1.2);
      ctx.restore();
    });
  });
}
