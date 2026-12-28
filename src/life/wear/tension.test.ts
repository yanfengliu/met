/** Check the added relief alone on evenly spaced strips. No cloth solve is needed to tell an inside elbow from the outside or a button band from the body of a shirt. */
import { expect, it } from 'vitest';
import type { Paint } from '../draw/atlas.js';
import type { V3 } from '../rig/skeleton.js';
import { figureOf } from './figures.js';
import type { Painter, TopPainters } from './paint.js';
import { Garment } from './pattern.js';
import { tensionPaint } from './tension.js';
import { TOPS } from './wardrobe.js';

const plain = (): void => undefined;
const spacing = 0.015;
function sample(name: 'sweatM' | 'hoodieM' | 'shirtW'): TopPainters {
  const { body, cut, look } = TOPS[name], garment = new Garment();
  const strip = (cols: number) => garment.strip(33, cols, true, (i) => [0, i * spacing, 0]);
  return tensionPaint({ trunk: plain, sleeve: plain, yoke: plain }, { garment, trunk: strip(72), sleeves: [strip(24), strip(24)] }, figureOf(body).body, cut, look.style);
}

function read(paint: Painter, edge: number, col: number, at: V3): Paint {
  const point: Paint = { tint: [0.4, 0.5, 0, 0], raise: 0, shade: 1 };
  paint(32 - edge / spacing, col, at, point);
  return point;
}

it('bunches the inside of a sweatshirt elbow while leaving the outside smooth and the sleeve join continuous', () => {
  const { sleeve } = sample('sweatM');
  const arm = (edge: number, col: number): Paint => read(sleeve, edge, col, [0.28, 1.16, 0]);
  const inside = Array.from({ length: 51 }, (_, i) => arm(0.25 + i * 0.002, 4));
  expect(Math.max(...inside.map((p) => p.raise))).toBeGreaterThan(0.001);
  expect(Math.min(...inside.map((p) => p.shade))).toBeLessThan(0.85);
  for (const edge of [0.265, 0.3, 0.32, 0.34]) expect(arm(edge, 16).raise).toBe(0);
  for (let i = 0; i <= 80; i++) {
    const first = arm(i * 0.005, 0), last = arm(i * 0.005, 24);
    expect(first.raise).toBeCloseTo(last.raise, 9);
    expect(first.shade).toBeCloseTo(last.shade, 9);
  }
});

it('keeps a shallow hollow at the hoodie elbow, even when its creases meet', () => {
  const { sleeve } = sample('hoodieM');
  let least = 1;
  for (let i = 0; i <= 70; i++) for (let col = 0; col < 24; col += 0.5) {
    least = Math.min(least, read(sleeve, 0.23 + i * 0.002, col, [0.28, 1.16, 0]).shade);
  }
  expect(least).toBeGreaterThan(0.64);
  expect(least).toBeLessThan(0.85);
});

it('carries relief down from a shirt armhole without drawing over its placket or changing its colours', () => {
  const { trunk } = sample('shirtW'), { armpit } = figureOf('woman').body;
  const points = Array.from({ length: 60 }, (_, i) => {
    const y = armpit - 0.002 * i;
    expect(read(trunk, y - TOPS.shirtW.cut.bottom, 36, [0, y, 0.11]).raise).toBe(0);
    return read(trunk, y - TOPS.shirtW.cut.bottom, 45, [0.1, y, 0.09]);
  });
  expect(Math.max(...points.map((p) => p.raise))).toBeGreaterThan(0.001);
  expect(Math.min(...points.map((p) => p.shade))).toBeLessThan(0.85);
  for (const point of points) expect(point.tint).toEqual([0.4, 0.5, 0, 0]);
});

it('varies the short folds between sides and leaves one long fold across each shoulder blade', () => {
  const { trunk } = sample('shirtW'), { armpit } = figureOf('woman').body;
  // Read down a vertical line on either side of the shirt, before the waist folds start.
  const profile = (x: number, z: number): number[] => Array.from({ length: 60 }, (_, i) => {
    const y = armpit - i * 0.002;
    return read(trunk, y - TOPS.shirtW.cut.bottom, 36 + Math.sign(x) * 9, [x, y, z]).shade;
  });
  const short = (x: number): number => Math.min(...profile(x, 0.09).slice(0, 26));
  expect(Math.abs(short(-0.1) - short(0.1))).toBeGreaterThan(0.04);
  for (const x of [-0.1, 0.1]) {
    const back = profile(x, -0.09);
    const folds = back.filter((shade, i) => shade < 0.92 && (back[i - 1] ?? 1) >= 0.92);
    expect(folds).toHaveLength(1);
  }
});
