/**
 * The paintings in the lit cases over the Great Hall's ends (./hall-ends.ts), drawn in code on the hall's sheet (./hall-print.ts): hanging scrolls on silk mounts
 * and framed album leaves, as P1 shows them, small and dark on the bright cloth. Ink hills, bamboo, a plum branch and brush writing that spells nothing: all of
 * them are made up.
 */
import { seededRandom } from '../lib/organic.js';

/** A rectangle of the sheet, in its pixels from the top left. */
export interface Cell {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
type Ink = CanvasRenderingContext2D;
/** Draws one cell with the origin at its corner and nothing spilling over its edges. */
export type On = (ctx: Ink, place: Cell, ground: string, draw: (w: number, h: number) => void) => void;
type Painting = (ctx: Ink, w: number, h: number, random: () => number) => void;

export const SCROLLS: readonly Cell[] = [{ x: 1726, y: 1028, w: 158, h: 376 }, { x: 1888, y: 1028, w: 158, h: 376 }, { x: 1570, y: 2, w: 106, h: 252 }, { x: 1680, y: 2, w: 106, h: 252 }];
export const LEAVES: readonly Cell[] = [0, 1, 2, 3].map((k) => ({ x: 950 + 192 * k, y: 1347, w: 188, h: 186 }));

const ink = (a: number): string => `rgba(38, 34, 30, ${a.toFixed(3)})`;

/** Hills one before the other, each darker, that sink into mist at their feet; a few trees and a pavilion on the nearest shore. */
const hills: Painting = (ctx, w, h, random) => {
  for (let k = 0; k < 5; k++) {
    const [foot, tall] = [h * (0.42 + 0.13 * k), h * (0.34 - 0.045 * k)];
    const [a, c, e] = [random() * 6, 2 + 2 * random(), random() * 6];
    const wash = ctx.createLinearGradient(0, foot - tall, 0, foot);
    wash.addColorStop(0, ink(0.2 + 0.13 * k));
    wash.addColorStop(1, ink(0));
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.moveTo(0, foot);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const rise = 0.5 + 0.34 * Math.sin(a + c * t * 2) + 0.12 * Math.sin(e + 17 * t) + 0.05 * Math.sin(43 * t + a);
      ctx.lineTo(t * w, foot - tall * Math.max(0.05, rise));
    }
    ctx.lineTo(w, foot);
    ctx.fill();
  }
  for (let k = 0; k < 9; k++) {
    const [x, y] = [w * (0.08 + 0.5 * random()), h * (0.88 + 0.06 * random())];
    ctx.fillStyle = ink(0.75);
    ctx.fillRect(x, y - h * 0.07, 1.4, h * 0.07);
    ctx.fillStyle = ink(0.4);
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 5 + 7 * random(), y - h * (0.05 + 0.035 * random()), 6, 2.4);
  }
  ctx.fillStyle = ink(0.8);
  ctx.fillRect(w * 0.68, h * 0.87, w * 0.16, 2.4);
  for (const x of [0.71, 0.8]) ctx.fillRect(w * x, h * 0.87, 1.4, h * 0.035);
};

/** Canes of bamboo and their leaves. */
const bamboo: Painting = (ctx, w, h, random) => {
  for (let k = 0; k < 3; k++) {
    const x = w * (0.28 + 0.2 * k);
    ctx.fillStyle = ink(0.5 + 0.14 * k);
    for (let y = h; y > h * 0.12; y -= h * 0.13) ctx.fillRect(x + (h - y) * 0.05, y - h * 0.122, 2.6 + k * 0.5, h * 0.115);
  }
  for (let k = 0; k < 46; k++) {
    ctx.save();
    ctx.translate(w * (0.2 + 0.6 * random()), h * (0.1 + 0.66 * random()));
    ctx.rotate(0.6 + 1.9 * random());
    ctx.fillStyle = ink(0.35 + 0.5 * random());
    ctx.beginPath();
    ctx.ellipse(w * 0.08, 0, w * 0.09, 1.9, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }
};

/** A branch of plum across the sheet, with red and white blossom. */
const plum: Painting = (ctx, w, h, random) => {
  ctx.strokeStyle = ink(0.85);
  ctx.lineCap = 'round';
  const at = (t: number): readonly [number, number] => [w * (0.04 + 0.86 * t), h * (0.86 - 0.68 * t + 0.08 * Math.sin(t * 9))];
  const line = (from: readonly [number, number], to: readonly [number, number], wide: number): void => {
    ctx.lineWidth = wide;
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
  };
  for (let k = 0; k < 14; k++) line(at(k / 14), at((k + 1) / 14), 5.5 - 0.32 * k);
  for (let k = 0; k < 13; k++) {
    const from = at(0.12 + 0.85 * random());
    const to = [from[0] + w * (0.28 * random() - 0.08), from[1] - h * (0.06 + 0.2 * random())] as const;
    line(from, to, 1.4);
    for (let i = 0; i < 4; i++) {
      const s = random();
      ctx.fillStyle = random() < 0.6 ? '#b4412f' : '#f7efe2';
      ctx.beginPath();
      ctx.arc(from[0] + (to[0] - from[0]) * s + 5 * random() - 2.5, from[1] + (to[1] - from[1]) * s + 5 * random() - 2.5, 2.2 + 1.8 * random(), 0, 2 * Math.PI);
      ctx.fill();
    }
  }
};

/** Columns of brush strokes. */
const writing: Painting = (ctx, w, h, random) => {
  ctx.strokeStyle = ink(0.88);
  ctx.lineCap = 'round';
  const [columns, rows] = [3, 8];
  const size = Math.min(w / columns, h / rows) * 0.62;
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows - (c === 0 ? 3 : 0); r++) {
      const [x, y] = [w * ((c + 0.5) / columns), h * ((r + 0.5) / rows)];
      for (let k = 0; k < 5; k++) {
        const flat = random() < 0.55;
        const [dx, dy] = [(random() - 0.5) * size, (random() - 0.5) * size];
        ctx.lineWidth = 1 + 1.6 * random();
        ctx.beginPath();
        ctx.moveTo(x + dx - (flat ? size * 0.4 : 0), y + dy - (flat ? 0 : size * 0.4));
        ctx.lineTo(x + dx + (flat ? size * 0.4 : size * 0.2 * (random() - 0.5)), y + dy + (flat ? -size * 0.08 : size * 0.4));
        ctx.stroke();
      }
    }
  }
};

/** The painter's seal. */
function seal(ctx: Ink, x: number, y: number, size: number): void {
  ctx.fillStyle = '#b3382c';
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = 'rgba(240, 226, 200, 0.8)';
  ctx.fillRect(x + size * 0.25, y + size * 0.2, size * 0.14, size * 0.6);
  ctx.fillRect(x + size * 0.55, y + size * 0.35, size * 0.25, size * 0.14);
}

/** Draws every scroll and leaf. */
export function pictures(ctx: Ink, on: On): void {
  const part = (x: number, y: number, w: number, h: number, ground: string, draw: () => void): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    draw();
    ctx.restore();
  };
  const scrolls: readonly (readonly [silk: string, band: string, paper: string, Painting])[] = [
    ['#5f6d74', '#8d7a55', '#d6c8a8', hills], ['#7d6c4e', '#4f5b4c', '#d9cdb0', bamboo], ['#6f4a45', '#a58d5f', '#ddd2b7', writing], ['#59664f', '#93805a', '#cfc09e', plum],
  ];
  scrolls.forEach(([silk, band, paper, paint], k) => {
    const place = SCROLLS[k];
    if (place === undefined) return;
    const random = seededRandom(1100 + k);
    on(ctx, place, silk, (w, h) => {
      // Woven dots in the silk, the two hanging strips at the head, and a band over and under the painting.
      ctx.fillStyle = 'rgba(255, 244, 214, 0.12)';
      for (let y = 4; y < h; y += 9) for (let x = 4 + (y % 2) * 4; x < w; x += 9) ctx.fillRect(x, y, 3, 3);
      const [x, y, pw, ph] = [w * 0.12, h * 0.25, w * 0.76, h * 0.58];
      ctx.fillStyle = band;
      for (const at of [0.34, 0.62]) ctx.fillRect(w * at, 0, w * 0.04, h * 0.19);
      ctx.fillRect(x, y - h * 0.06, pw, h * 0.06);
      ctx.fillRect(x, y + ph, pw, h * 0.04);
      part(x, y, pw, ph, paper, () => {
        paint(ctx, pw, ph, random);
        seal(ctx, pw * 0.86, ph * 0.06, pw * 0.09);
      });
    });
  });
  const leaves: readonly (readonly [paper: string, round: boolean, Painting])[] = [['#c9b48a', true, plum], ['#d3c6a5', false, hills], ['#bfa77c', true, bamboo], ['#d0c09a', false, plum]];
  leaves.forEach(([paper, round, paint], k) => {
    const place = LEAVES[k];
    if (place === undefined) return;
    const random = seededRandom(1200 + k);
    on(ctx, place, '#2f241b', (w, h) => {
      // A dark frame, a pale mount, and on it a square leaf or a round fan.
      part(w * 0.07, h * 0.07, w * 0.86, h * 0.86, '#a4957a', () => {
        const [s, m] = [w * 0.86, w * 0.09];
        ctx.beginPath();
        if (round) ctx.ellipse(s / 2, s / 2, s / 2 - m, s / 2 - m * 1.1, 0, 0, 2 * Math.PI);
        else ctx.rect(m, m * 1.2, s - 2 * m, s - 2.4 * m);
        ctx.clip();
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, s, s);
        ctx.translate(m, m);
        paint(ctx, s - 2 * m, s - 2 * m, random);
        seal(ctx, (s - 2 * m) * 0.72, (s - 2 * m) * 0.8, 9);
      });
    });
  });
}
