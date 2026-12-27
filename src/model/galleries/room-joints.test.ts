/**
 * Before trimming, 1,009 pairs of flat room finishes overlapped, including the jamb between 544 and 545. Read the actual pieces after placement.
 * Bounds: faces looking the same way within half a millimetre, excluding the curved work and other steps' masonry.
 */
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { WEST_LAMPS } from '../core/vaux-west-lights.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { COURT_DOORS, COURT_WALL, COURT_X0, courtOpenings } from '../roche-south/kravis.js';
import { RoomJoints } from './room-joints.js';
import { doorsOf } from './room-openings.js';
import { CEILING, FACE, FLOOR } from './room-shapes.js';
import { galleryRoomsStep } from './room-shell.js';
import { BUILT, KIND, MARK, code, insets, pair } from './room-table.js';

interface Panel {
  at: number;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}
const intersection = (a: Panel, b: Panel): number =>
  Math.max(0, Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0)) * Math.max(0, Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0));
const covered = (faces: Panel[], panel: Panel): number =>
  faces.reduce((sum, p) => sum + (Math.abs(p.at - panel.at) < 1e-7 ? intersection(panel, p) : 0), 0);

describe('joints of the flat gallery finishes', () => {
  it('covers the doorway jamb and all floor rectangles once, with no doubled faces or slivers anywhere', () => {
    const directions = new Map<string, Panel[]>();
    const point = new Vector3();
    const box = new Box3();
    let narrowest = Infinity;
    for (const { geometry, matrix } of collectStep(galleryRoomsStep).pieces) {
      if (geometry !== FACE && geometry !== FLOOR && geometry !== CEILING) continue;
      const pos = geometry.getAttribute('position');
      box.makeEmpty();
      for (let i = 0; i < pos.count; i++) box.expandByPoint(point.fromBufferAttribute(pos, i).applyMatrix4(matrix));
      const normal = point.fromBufferAttribute(geometry.getAttribute('normal'), 0).transformDirection(matrix);
      const [axis, u, v] = Math.abs(normal.x) > 0.5 ? ['x', 'z', 'y'] as const : Math.abs(normal.y) > 0.5 ? ['y', 'x', 'z'] as const : ['z', 'x', 'y'] as const;
      const key = axis + (normal[axis] > 0 ? '+' : '-');
      const faces = directions.get(key) ?? [];
      const { min, max } = box;
      narrowest = Math.min(narrowest, max[u] - min[u], max[v] - min[v]);
      faces.push({ at: min[axis], u0: min[u], u1: max[u], v0: min[v], v1: max[v] });
      directions.set(key, faces);
    }
    expect(directions.size).toBe(6);
    expect(narrowest).toBeGreaterThanOrEqual(0.004 - 1e-7);
    const overlaps: [string, Panel, Panel][] = [];
    for (const [key, faces] of directions) {
      faces.sort((a, b) => a.at - b.at);
      for (const [i, a] of faces.entries()) {
        for (let j = i - 1; j >= 0; j--) {
          const b = faces[j];
          if (!b || a.at - b.at > 0.0005) break;
          if (intersection(a, b) > 1e-8) overlaps.push([key, a, b]);
        }
      }
    }
    expect(overlaps).toEqual([]);

    const jamb = { at: -18.08, u0: -106.412, u1: -105.988, v0: 4.11, v1: 6.7 };
    expect(covered(directions.get('x+') ?? [], jamb)).toBeCloseTo(intersection(jamb, jamb), 8);
    const floors = directions.get('y+') ?? [];
    const gaps: string[] = [];
    for (const { name, floor, parts } of BUILT.values()) {
      for (const [u0, v0, u1, v1] of parts) {
        const p = { at: floor + (name === '549' || name === '550' ? 0.004 : 0.008), u0, v0, u1, v1 };
        if (Math.abs(covered(floors, p) - intersection(p, p)) > 1e-7) gaps.push(name);
      }
    }
    expect(gaps).toEqual([]);

    // A ceiling fitted to the lowest tread of 521 used to cut the landing off at chest height.
    // Keep the full height below both rows of spots, the stair lights and the three arches to the Lehman Wing.
    const ceilings = directions.get('y-') ?? [];
    const blocked = (x: number, y: number, z: number): boolean =>
      ceilings.some((p) => p.u0 < x && x < p.u1 && p.v0 < z && z < p.v1 && MAIN_FLOOR_Y < p.at && p.at < y);
    expect.soft(WEST_LAMPS.filter(({ x, y, z }) => blocked(x, y, z))).toHaveLength(0);
    for (const x of [-10, 10]) expect.soft(blocked(x, MAIN_FLOOR_Y + 6.3, -128.3), String(x)).toBe(false);
    const lintels = directions.get('z+') ?? [];
    for (const x of [-5.8, 0, 5.8]) {
      const cut = lintels.some((p) => Math.abs(p.at + 135.03) < 0.02 && p.u0 < x && x < p.u1 && p.v0 < MAIN_FLOOR_Y + 5.79 && p.v1 > MAIN_FLOOR_Y);
      expect.soft(cut, String(x)).toBe(false);
    }

    // The level ceiling used to cross the crowns of the arches, above the rays that read the doorways.
    const court = COURT_X0 - COURT_WALL;
    for (const { name, z0, z1, sill, crown } of courtOpenings()) {
      const z = (z0 + z1) / 2;
      const above = (directions.get('y-') ?? []).filter((p) => p.u0 < court - 0.25 && p.u1 > court - 0.25 && p.v0 < z && p.v1 > z && p.at > MAIN_FLOOR_Y + sill);
      expect(above.length, name).toBeGreaterThan(0);
      expect(Math.min(...above.map((p) => p.at)), name).toBeGreaterThan(MAIN_FLOOR_Y + crown);
    }
    const ways = doorsOf('549').filter(({ axis, at }) => axis === 'x' && at === court);
    expect(ways.map(({ from, to }) => [from, to])).toEqual(COURT_DOORS.map(({ z0, z1 }) => [z0, z1]));
  });

  it('leaves the two-storey passage open to the sloping glass and returns the ribs to the slab', () => {
    const plaster = new MeshBasicMaterial({ side: DoubleSide });
    const shell = collectStep(galleryRoomsStep).pieces.flatMap(({ geometry, matrix }) => {
      const p = new Vector3().setFromMatrixPosition(matrix);
      if (p.x > -130 || p.z < -100 || p.z > -35) return [];
      const wall = new Mesh(geometry, plaster);
      wall.matrixWorld.copy(matrix);
      return [wall];
    });
    // A strip at the top and a low lintel used to cross this opening between 360 and 354.
    const seam = -68.11;
    for (const dz of [-8, -0.3, -0.07, 0.07, 0.3, 8]) {
      const z = seam + dz;
      const up = (x: number) => new Raycaster(new Vector3(x, 6, z), new Vector3(0, 1, 0), 0, 5).intersectObjects(shell, false)[0]?.point.y;
      expect.soft(up(-147.16), `glass ${String(z)}`).toBeUndefined();
      expect.soft(up(-145.12), `edge ${String(z)}`).toBeCloseTo(8.3, 1);
      for (const y of [8.55, 10.8, 12.08]) {
        const ray = new Raycaster(new Vector3(-147.16, y, z), new Vector3(1, 0, 0), 0, 3);
        expect.soft(ray.intersectObjects(shell, false)[0]?.point.x, `fascia ${String(y)} ${String(z)}`).toBeCloseTo(-145.49, 2);
      }
    }
    plaster.dispose();
  });

  it('keeps the head heights on the original jambs when the local X runs backwards', () => {
    const joints = new RoomJoints();
    joints.face(1, 'x', 0, 1, 0, 8, 0, 3, MARK.start | MARK.end, [2.5, 2.75]);
    joints.face(2, 'x', 0, 1, 3, 5, -5, 8, MARK.over);
    const { pieces } = collectStep({ ...galleryRoomsStep, build: (kit) => { joints.draw(kit); } });
    const colours = new Map(pieces.map(({ matrix, colour }) => [matrix.elements[14], colour]));
    expect(colours.get(1.5)).toEqual(code(1, KIND.face | MARK.end, pair(0, 250), 0));
    expect(colours.get(6.5)).toEqual(code(1, KIND.face | MARK.start, pair(275, 0), 0));
  });

  it('measures insets from the new edges and leaves cuts beyond a wall open', () => {
    const joints = new RoomJoints();
    const sides = [20, 20, 20, 20] as const;
    joints.level('floor', 1, KIND.floor, 0, 0, 0, 4, 4, sides);
    joints.level('floor', 1, KIND.floor | MARK.over, 0, -0.1, 1, 0.12, 3);
    joints.level('ceiling', 1, KIND.ceiling, 0, 0, 0, 4, 4, sides, 1);
    joints.level('ceiling', 2, KIND.ceiling, 0, -4, 0, 0.5, 4, sides, 1);
    const { pieces } = collectStep({ ...galleryRoomsStep, build: (kit) => { joints.draw(kit); } });
    const colours = pieces.map(({ colour }) => colour);
    expect(colours).toHaveLength(6);
    expect(colours).toContainEqual(code(1, KIND.floor | MARK.over, 0, insets([-1, -1, -1, -1])));
    expect(colours).toContainEqual(code(1, KIND.floor, 0, insets([8, -1, 20, -1])));
    expect(colours).toContainEqual(code(1, KIND.ceiling, 1, insets([-1, 20, 20, 20])));
  });
});
