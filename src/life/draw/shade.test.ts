import { expect, it } from 'vitest';
import { F, FIELDS } from '../sim/person.js';
import { headFrame } from '../body/head.js';
import { FACES } from '../cast/faces.js';
import { B } from '../rig/skeleton.js';
import { figureOf } from '../wear/figures.js';
import { hatPart } from '../wear/hats.js';
import { company } from '../cast/company.js';
import { girthsOf, writeNeighbours } from './shade.js';

function history(x: number, z: number, sit = 0) {
  const v = new Float64Array(FIELDS);
  v[F.x] = x;
  v[F.z] = z;
  v[F.sit] = sit;
  return v;
}

function body(x: number, z: number, sit = 0) {
  return { was: history(x, z, sit), now: history(x, z, sit), radius: 0.23, height: 1.74 };
}

it('dims only the side a neighbour shades, through a turn and a change of height', () => {
  const p = body(1, -15), q = body(2, -15), out = new Float32Array(4);
  q.now = history(1, -14);
  writeNeighbours([p, q], p, 0, out, 0);
  const [sum = 0, x, z, hall] = out;
  expect(sum).toBeGreaterThan(0.17);
  expect([x, z, hall]).toEqual([sum, 0, 1]);
  writeNeighbours([p, q], p, 0.5, out, 0);
  expect(out[1]).toBeGreaterThan(0);
  expect(out[1]).toBe(out[2]);
  writeNeighbours([p, q], p, 1, out, 0);
  expect(Array.from(out)).toEqual([sum, 0, sum, 1]);
  writeNeighbours([p, body(2, -15, 1)], p, 1, out, 0);
  expect(out[0]).toBeLessThan(0.6 * sum);
  writeNeighbours([p, body(2, -15), body(0, -15)], p, 1, out, 0);
  expect(Array.from(out)).toEqual([2 * sum, 0, 0, 1]);
});

it('leaves the plaza unchanged and crosses the doors smoothly', () => {
  const p = body(1, -2.2), out = new Float32Array(4);
  p.now = history(1, -0.2);
  for (const share of [0, 0.5, 1]) {
    writeNeighbours([p, body(4, -1)], p, share, out, 0);
    expect(out[3]).toBeCloseTo(1 - share, 5);
    expect(Array.from(out.slice(0, 3))).toEqual([0, 0, 0]);
  }
  const onSteps = body(1, 7);
  writeNeighbours([onSteps, body(1, 7.6)], onSteps, 0, out, 0);
  expect(Array.from(out)).toEqual([0, 0, 0, 0]);
});

it('keeps the shade of a cap under its visor when skull depth changes', () => {
  const g = company().members.find(({ wearing }) => wearing.hat?.[0] === 'cap')?.guise;
  if (!g) throw new Error('Nobody in a cap');
  const tip = (depth: number): number => {
    const build = { ...g.build, skull: [1, depth] as const };
    const visor = girthsOf({ ...g, build }).brim;
    if (!visor) throw new Error('Missing visor');
    return visor.at[2] + visor.reach;
  };
  expect(tip(1.06)).toBeCloseTo(1.06 * tip(1), 5);
  expect(tip(0.94)).toBeCloseTo(0.94 * tip(1), 5);
});

it('puts the front of the cap shadow on the actual lip of each visor', () => {
  let count = 0;
  for (const { guise: g, wearing } of company().members) {
    if (wearing.hat?.[0] !== 'cap') continue;
    const { figure, face } = FACES[g.face], { body } = figureOf(figure);
    const { eyes, scale } = headFrame(body), head = body.joints.p[B.head];
    const cap = hatPart('cap', face, eyes, scale)[0], brim = girthsOf(g).brim;
    if (!cap || !head || !brim) throw new Error('Missing cap or joint');
    let z = -Infinity;
    for (let i = 2; i < cap.position.length; i += 3) z = Math.max(z, cap.position[i] ?? NaN);
    const lip = (z - head[2]) * g.build.size * g.build.head * (g.build.skull?.[1] ?? 1);
    const shadow = brim.at[2] + brim.reach / Math.hypot(1, brim.rise);
    // Even the centre of the soft edge should be within the thickness of the visor.
    expect(Math.abs(shadow - lip)).toBeLessThan(0.0022);
    count++;
  }
  expect(count).toBeGreaterThan(0);
});
