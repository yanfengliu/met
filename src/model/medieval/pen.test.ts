/**
 * The medieval galleries' own pen (./pen.ts), which loads no three.js, against the one it stands in for (../mmw/armor-mesh.ts).
 * - Every mark puts the same vertices in the same places, facing the same ways, in the same colours and finishes, and covers the same area. A tube's flat ends
 *   alone differ: they face along it, where the shared pen shades them as its side.
 * - Outlines are covered whole and once, with holes, in either direction of travel, and by triangles that face the front.
 * - The numbers the rooms take from the building (./building.ts) are its own.
 * - A mesh's bytes give back what was drawn, with three.js's bounds.
 */
import { Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';

import { CLEAR as ARCH_CLEAR, LINTEL_Y as ARCH_LINTEL } from '../core/vaux-arch.js';
import { eastCorridor as corridorOf } from '../core/vaux-east.js';
import { SIDE_LINES } from '../core/vaux-sides.js';
import { DOOR_HEAD as STAIR_DOOR_HEAD, SIDE_DOORS as STAIR_DOORS } from '../hunt/stair-galleries.js';
import { Pen as SharedPen, section as sharedSection, tone as sharedTone } from '../mmw/armor-mesh.js';
import { CLEAR, DOOR_HEAD, eastCorridor, LINTEL_Y, SIDE_DOORS, SIDE_WAY_Z } from './building.js';
import { covered } from './cover.js';
import { Pen, section, tone } from './pen.js';
import type { P2 } from './pen.js';
import { unpacked } from './stuff.js';

const ARCH: readonly P2[] = [[-1, 0], ...Array.from({ length: 13 }, (_, k): P2 => [-Math.cos((Math.PI * k) / 12), 2 + Math.sin((Math.PI * k) / 12)]), [1, 0]];
const WALL: readonly P2[] = [[-4, 0], [-3, 0], [-3, 2], [-2, 2], [-2, 0], [4, 0], [4, 5], [-4, 5]];
const MOULDING: readonly P2[] = [[0, 0], [0.1, 0.05], [0.12, 0.2], [0, 0.3]];

/** Every mark once, in turned, moved and scaled frames and in mirrors, with either pen. */
function marks(pen: Pen | SharedPen, paint: typeof tone): void {
  const [red, gold] = [paint('#a3241f', 0.3, 2 / 255), paint('#e4c272', 0.33, 0.9, 0.8)];
  pen.use(red).at(new Matrix4().makeRotationY(0.7).setPosition(3, 1, -2));
  pen.face([[0, 0, 0], [1, 0, 0], [1.2, 0.8, 0], [0, 1, 0]]);
  pen.box(-1, 0, -2, 1, 2, 3, 'yZ');
  pen.with(new Matrix4().makeScale(0.5, 0.5, 0.5).setPosition(1, 2, 3), () => {
    pen.use(gold).lathe([[0, 0], [0.3, 0.1], [0.3, 0.6], [0.1, 0.8], [0, 0.9]], 9);
    pen.lathe([[0.2, 0], [0.3, 0.4]], 7, 50, 0.3, 2);
    pen.tube([[0, 0, 0], [0.1, 0.5, 0], [0.4, 0.9, 0.2]], [0, 0.04, 0], 6);
  });
  pen.tube([[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]], 0.03, 5, true);
  pen.skin(4, 3, (i, j) => [i / 4, j / 3, 0.1 * i * j], false, (i) => { pen.use(i % 2 === 0 ? red : gold); return [0, 0]; });
  pen.use(red).skin(3, 2, (i, j) => [i / 3, 0.05 * i * i, j / 2], true);
  pen.twin(() => { pen.board(WALL, 0, 0.1); }, 'x', 0.4);
  pen.twin(() => { pen.board([...ARCH].reverse(), -0.1, 0.2, 'fb'); }, 'z');
  pen.at(null).run([[0, 0], [2, 0], [2, 3]], 1, sharedSection(MOULDING));
  pen.run([[0, 0], [2, 0], [2, 3], [0, 3]], 2, sharedSection(MOULDING), true);
}

const area = (position: ArrayLike<number>, index: ArrayLike<number>): number => {
  let sum = 0;
  const at = (k: number, a: number): number => position[3 * (index[k] ?? 0) + a] ?? 0;
  for (let k = 0; k < index.length; k += 3) {
    const [ux, uy, uz, vx, vy, vz] = [0, 1, 2].map((a) => at(k + 1, a) - at(k, a)).concat([0, 1, 2].map((a) => at(k + 2, a) - at(k, a))) as [number, number, number, number, number, number];
    sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
  }
  return sum;
};
const signed = (ring: readonly P2[]): number => ring.reduce((sum, a, k) => { const b = ring[(k + 1) % ring.length] ?? a; return sum + (a[0] * b[1] - b[0] * a[1]) / 2; }, 0);

describe('the medieval galleries’ pen', () => {
  it('makes the shared pen’s marks, and hands them over as bytes', () => {
    const [own, shared] = [new Pen(), new SharedPen()];
    marks(own, tone);
    marks(shared, sharedTone);
    expect(section(MOULDING).ring).toEqual(sharedSection(MOULDING).ring);
    const [ours, theirs] = [unpacked(own.packed()), shared.arms()];
    const read = (g: typeof ours, name: string): number[] => Array.from(g.getAttribute(name).array);
    for (const name of ['position', 'normal', 'armourFinish']) expect(read(ours, name), name).toEqual(read(theirs, name));
    // Ours keeps linear light in 16 bits, theirs its square root in 8.
    const roots = read(theirs, 'color');
    expect(Math.max(...read(ours, 'color').map((v, k) => Math.abs(Math.sqrt(v / 65535) - (roots[k] ?? 0) / 255)))).toBeLessThan(0.0021);
    expect(area(read(ours, 'position'), ours.index?.array ?? [])).toBeCloseTo(area(read(theirs, 'position'), theirs.index?.array ?? []), 6);
    expect(ours.boundingSphere?.radius).toBeCloseTo(theirs.boundingSphere?.radius ?? 0, 6);
    expect(ours.boundingBox?.min.toArray()).toEqual(theirs.boundingBox?.min.toArray());
  });

  it('gives a tube flat ends that face along it', () => {
    const pen = new Pen();
    pen.use(tone('#ffffff')).tube([[0, 0, 0], [0, 0, 1], [0, 1, 1]], [0.1, 0.1, 0.05], 8);
    const drawn = unpacked(pen.packed());
    const [at, way] = [drawn.getAttribute('position'), drawn.getAttribute('normal')];
    // Three rings of eight, then the caps.
    const caps = Array.from({ length: at.count - 24 }, (_, k) => [at.getZ(24 + k), way.getX(24 + k), way.getY(24 + k), way.getZ(24 + k)].map((v) => Math.round(v * 100) / 100 + 0));
    expect(caps.slice(0, 8)).toEqual(Array.from({ length: 8 }, () => [0, 0, 0, -1]));
    expect(caps.slice(8).map(([, x, y, z]) => [x, y, z])).toEqual(Array.from({ length: 8 }, () => [0, 1, 0]));
    expect(area(at.array, drawn.index?.array ?? [])).toBeGreaterThan(0);
  });

  it('covers an outline whole and once, less its holes', () => {
    const window = (x: number, y: number): P2[] => ARCH.map(([a, b]) => [x + 0.3 * a, y + 0.3 * b]);
    const cases: readonly (readonly (readonly P2[])[])[] = [
      [WALL], [ARCH], [[...ARCH].reverse()], [WALL, window(0, 1)], [WALL, window(0, 1), window(2, 1), window(-1, 3.4).reverse()],
      [[[0, 0], [1, 0], [2, 0], [2, 1], [0, 1]]],
    ];
    for (const [k, rings] of cases.entries()) {
      const all = rings.flat();
      const faces = covered(rings).map((face) => signed(face.map((c) => all[c] ?? [0, 0])));
      expect(Math.min(...faces), `case ${String(k)}: every triangle faces the front`).toBeGreaterThan(0);
      const [outline = 0, ...holes] = rings.map((ring) => Math.abs(signed(ring)));
      expect(faces.reduce((a, b) => a + b, 0), `case ${String(k)}: the area`).toBeCloseTo(outline - holes.reduce((a, b) => a + b, 0), 9);
    }
  });

  it('takes the building’s own numbers', () => {
    expect([CLEAR, LINTEL_Y, DOOR_HEAD]).toEqual([ARCH_CLEAR, ARCH_LINTEL, STAIR_DOOR_HEAD]);
    expect(SIDE_DOORS).toEqual(STAIR_DOORS.main);
    for (const s of [1, -1] as const) for (const k of [0, 1] as const) expect(eastCorridor(s)[k]).toBeCloseTo(corridorOf(s)[k], 9);
    expect(SIDE_WAY_Z).toBeCloseTo(((SIDE_LINES[9] ?? 0) + (SIDE_LINES[10] ?? 0)) / 2, 9);
  });
});
