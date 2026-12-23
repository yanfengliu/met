/**
 * The blue and white dishes in the lit cases on the Great Hall's balcony (./hall-cases.ts), painted in code on the hall's sheet (./hall-print.ts): rims of
 * panels, waves or scrolling leaves round a spray of peonies, a fish or a bough, as interior-images.md #151 and #160 show them behind the glass. All of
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
/** Paints about the origin of a dish of radius 1. */
type Painting = (ctx: Ink, random: () => number) => void;

export const DISHES: readonly Cell[] = [0, 1, 2, 3].map((k) => ({ x: 950 + 192 * k, y: 1347, w: 188, h: 186 }));

const TURN = 2 * Math.PI;
const cobalt = (a: number): string => `rgba(58, 78, 112, ${a.toFixed(3)})`;

function ring(ctx: Ink, r: number, wide: number, a = 0.9): void {
  ctx.strokeStyle = cobalt(a);
  ctx.lineWidth = wide;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, TURN);
  ctx.stroke();
}

/** A blossom of round petals in two tones, with a pale heart. */
function blossom(ctx: Ink, x: number, y: number, r: number, petals: number, random: () => number): void {
  for (const [out, size, tone] of [[0.62, 0.42, 0.5], [0.34, 0.34, 0.85]] as const) {
    for (let k = 0; k < petals; k++) {
      const a = ((k + random() * 0.3) / petals) * TURN;
      ctx.fillStyle = cobalt(tone);
      ctx.beginPath();
      ctx.arc(x + r * out * Math.cos(a), y + r * out * Math.sin(a), r * size, 0, TURN);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(236, 240, 242, 0.85)';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.16, 0, TURN);
  ctx.fill();
}

/** A leaf from (x, y) along angle `a`. */
function leaf(ctx: Ink, x: number, y: number, a: number, long: number, tone: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.fillStyle = cobalt(tone);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(long * 0.5, -long * 0.34, long, 0);
  ctx.quadraticCurveTo(long * 0.5, long * 0.34, 0, 0);
  ctx.fill();
  ctx.restore();
}

/** A stem that winds round the rim with leaves to either side and a blossom here and there. */
function scrolling(ctx: Ink, r: number, waves: number, random: () => number): void {
  ctx.strokeStyle = cobalt(0.85);
  ctx.lineWidth = 0.02;
  ctx.beginPath();
  for (let k = 0; k <= 120; k++) {
    const a = (k / 120) * TURN;
    const s = r + 0.055 * Math.sin(a * waves);
    ctx.lineTo(s * Math.cos(a), s * Math.sin(a));
  }
  ctx.stroke();
  for (let k = 0; k < waves * 2; k++) {
    const a = ((k + 0.5) / (waves * 2)) * TURN;
    if (k % 2 === 0) blossom(ctx, r * Math.cos(a), r * Math.sin(a), 0.08, 6, random);
    else for (const s of [-1, 1]) leaf(ctx, r * Math.cos(a), r * Math.sin(a), a + Math.PI / 2 + s * (0.7 + 0.3 * random()), 0.12, 0.7);
  }
}

/** A spray of peonies. */
const peonies: Painting = (ctx, random) => {
  ctx.strokeStyle = cobalt(0.85);
  ctx.lineWidth = 0.025;
  for (const [x, y] of [[-0.18, -0.16], [0.2, 0.02], [-0.06, 0.24]] as const) {
    ctx.beginPath();
    ctx.moveTo(0.02, 0.44);
    ctx.quadraticCurveTo(x * 0.4, 0.2, x, y);
    ctx.stroke();
    blossom(ctx, x, y, 0.15, 8, random);
  }
  for (let k = 0; k < 14; k++) leaf(ctx, 0.5 * (random() - 0.5), 0.6 * (random() - 0.4), TURN * random(), 0.13 + 0.06 * random(), 0.45 + 0.4 * random());
};

/** A fish among water weeds. */
const fish: Painting = (ctx, random) => {
  ctx.fillStyle = cobalt(0.8);
  ctx.beginPath();
  ctx.ellipse(-0.02, 0, 0.3, 0.13, -0.3, 0, TURN);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0.22, -0.08);
  ctx.quadraticCurveTo(0.42, -0.26, 0.46, -0.02);
  ctx.quadraticCurveTo(0.36, -0.05, 0.22, -0.08);
  ctx.fill();
  ctx.strokeStyle = 'rgba(236, 240, 242, 0.7)';
  ctx.lineWidth = 0.012;
  for (let k = 0; k < 7; k++) {
    ctx.beginPath();
    ctx.arc(-0.2 + 0.07 * k, 0.055 - 0.022 * k, 0.07, -0.9, 0.7);
    ctx.stroke();
  }
  for (let k = 0; k < 16; k++) {
    const a = 0.3 + (Math.PI - 0.6) * random();
    leaf(ctx, 0.42 * Math.cos(a), 0.16 + 0.28 * Math.sin(a), -Math.PI / 2 + 0.9 * (random() - 0.5), 0.2 + 0.1 * random(), 0.35 + 0.4 * random());
  }
};

/** A gnarled bough with buds. */
const bough: Painting = (ctx, random) => {
  ctx.strokeStyle = cobalt(0.9);
  ctx.lineCap = 'round';
  const at = (t: number): readonly [number, number] => [-0.42 + 0.84 * t, 0.34 - 0.62 * t + 0.09 * Math.sin(t * 9)];
  for (let k = 0; k < 10; k++) {
    ctx.lineWidth = 0.055 - 0.004 * k;
    ctx.beginPath();
    ctx.moveTo(...at(k / 10));
    ctx.lineTo(...at((k + 1) / 10));
    ctx.stroke();
  }
  for (let k = 0; k < 11; k++) {
    const [x, y] = at(0.1 + 0.85 * random());
    const [u, v] = [x + 0.24 * (random() - 0.4), y - 0.06 - 0.16 * random()];
    ctx.lineWidth = 0.016;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
    blossom(ctx, u, v, 0.055, 5, random);
  }
};

/** Panels round the rim, each with a spray in it, parted by narrow ones. */
function panelled(ctx: Ink, random: () => number): void {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TURN;
    ctx.save();
    ctx.rotate(a);
    ctx.strokeStyle = cobalt(0.85);
    ctx.lineWidth = 0.018;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0.6, s * 0.17);
      ctx.quadraticCurveTo(0.78, s * 0.2, 0.93, s * 0.27);
      ctx.stroke();
    }
    ctx.fillStyle = cobalt(0.55);
    ctx.fillRect(0.66, 0.225, 0.2, 0.035);
    blossom(ctx, 0.78, 0, 0.075, 6, random);
    for (const s of [-1, 1]) leaf(ctx, 0.78, s * 0.05, s * 1.2, 0.13, 0.6);
    ctx.restore();
  }
}

/** Draws every dish, on the pale cloth that shows round it. */
export function pictures(ctx: Ink, on: On): void {
  const designs: readonly (readonly [Painting, rim: 'panels' | 'scroll' | 'waves'])[] = [[peonies, 'panels'], [fish, 'waves'], [bough, 'panels'], [peonies, 'scroll']];
  designs.forEach(([paint, rim], k) => {
    const place = DISHES[k];
    if (place === undefined) return;
    const random = seededRandom(1200 + k);
    on(ctx, place, '#d9deda', (w, h) => {
      ctx.translate(w / 2, h / 2);
      ctx.scale(w / 2, h / 2);
      ring(ctx, 0.965, 0.03);
      ring(ctx, 0.58, 0.02);
      if (rim === 'panels') panelled(ctx, random);
      else if (rim === 'scroll') scrolling(ctx, 0.77, 6, random);
      else for (let n = 0; n < 3; n++) for (let i = 0; i < 26; i++) {
        const a = ((i + 0.5 * (n % 2)) / 26) * TURN;
        const r = 0.66 + 0.1 * n;
        ctx.strokeStyle = cobalt(0.75);
        ctx.lineWidth = 0.02;
        ctx.beginPath();
        ctx.arc(r * Math.cos(a), r * Math.sin(a), 0.075, a - 1.3, a + 1.3);
        ctx.stroke();
      }
      paint(ctx, random);
    });
  });
}
