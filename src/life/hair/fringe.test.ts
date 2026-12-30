/** Measure the visible edge at half coverage. The last geometry row lies
 * beyond the strand tips and can hide an exposed underside at the temple. */
import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { SHEET_W } from '../draw/atlas.js';
import { B } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import { strands } from './locks.js';
import { hairPart } from './shell.js';
import { MIDDLE, skullOf } from './skull.js';
import { HAIR } from './styles.js';
import type { Style } from './styles.js';

function cut(style: Style) {
  const { face, edge } = FACES[style.on], skull = skullOf(face);
  const [shell] = style.shells({ skull, edge, clear: (p) => p, drape: () => rigid(B.head) });
  if (!shell) throw Error('Missing haircut');
  const read = strands(shell.locks, style.seed, 525, 190);
  const sample = { high: 0, tone: 0, shade: 0, scalp: 0, cover: 0, own: 0 };
  const tip = (turn: number) => {
    let a = 0.5, b = 1;
    for (let j = 0; j < 14; j++) {
      const v = (a + b) / 2;
      if (read(v, turn, sample).cover > 0.5) a = v;
      else b = v;
    }
    return a;
  };
  return { shell, skull, tip };
}

it('brings the close cuts within a millimetre of the skull at both temples', () => {
  for (const style of [HAIR.crew, HAIR.parted]) {
    const { shell, skull, tip } = cut(style);
    for (const side of [-1, 1]) for (let i = 12; i <= 21; i++) {
      const t = side * i / 100, p = shell.at(tip(t), t);
      const x = p[0] - MIDDLE[0], y = p[1] - MIDDLE[1], z = p[2] - MIDDLE[2];
      const r = Math.hypot(x, y, z);
      expect(Math.abs(r - skull.at([x / r, y / r, z / r]))).toBeLessThan(1);
    }
  }
});

it('sweeps the fringe across the forehead and staggers the cut', () => {
  for (const style of [HAIR.parted, HAIR.crew, HAIR.mop]) {
    const { shell, tip } = cut(style);
    const heights: number[] = [];
    let span = 0;
    for (let i = -14; i <= 14; i++) {
      const t = i / 100, v = tip(t), p = shell.at(v, t);
      heights.push(p[1]);
      span += Math.abs(p[0] - shell.at(v - 0.18, t)[0]);
    }
    // Roughly one lock width of sideways travel over the last 3 cm.
    expect(span / heights.length).toBeGreaterThan(10);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(6);
  }
});

it('keeps the bob together down both sides of the part', () => {
  const { shell } = cut(HAIR.bob);
  const { sheet } = hairPart([shell], HAIR.bob.seed, [0, 0, 0], 1, 0);
  let widest = 0, latest = 0;
  for (const right of [false, true]) for (let y = 84; y <= 180; y++) {
    let first = SHEET_W, gap = 0;
    for (let x = 0; x < 42; x++) {
      const col = right ? SHEET_W - 1 - x : x;
      if ((sheet.tint[(y * SHEET_W + col) * 4 + 3] ?? 0) >= 128) {
        first = Math.min(first, x);
        gap = 0;
      } else if (first < x) widest = Math.max(widest, ++gap);
    }
    latest = Math.max(latest, first);
  }
  expect(latest).toBeLessThanOrEqual(26);
  expect(widest).toBeLessThanOrEqual(2);
});
