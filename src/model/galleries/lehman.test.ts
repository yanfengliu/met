/**
 * The Lehman Wing's works as placed by hand (lehman.ts), in the complete building without the galleries' step. placement.test.ts reads rooms whose walls run
 * with the axes; the wing's run at 45°, so here each work's own turned box is sampled: every record shown once or left out by name, each in its own gallery,
 * on its floor, case or wall, clear of the building's fabric, the doors, the marked routes and the other works.
 * Red with a picture moved 1.5 m along its wall into its neighbour, with a chest turned a quarter round, and with a dish raised 0.1 m off its shelf.
 */
import { Box3, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { SEQUENCE } from '../../build/sequence.js';
import { Timeline } from '../../build/timeline.js';
import { clearAt } from '../collection/clearances.js';
import { CASE } from '../roche-south/lehman-cases.js';
import { FOUNTAIN_BASE_Y } from '../roche-south/lehman-court-plan.js';
import { HUNG } from '../roche-south/lehman-hang.js';
import { DOORS, ROOM_FLOOR_Y } from '../roche-south/lehman-room-plan.js';
import { clear, openings } from './arrange.js';
import { displayOf, extent } from './display.js';
import { galleries } from './index.js';
import { inLehman, LEHMAN_LEFT, LEHMAN_PLACEMENTS } from './lehman.js';
import { LEVELS } from './levels.js';
import { GALLERY_OBJECTS } from './objects.js';
import { inside, Site } from './site.js';
import { galleryDisplaySteps } from './steps.js';

const records = new Map(GALLERY_OBJECTS.filter((e) => inLehman(e.gallery)).map((e) => [e.id, e]));
const rooms = new Map(galleries().map((g) => [g.number, g]));

const works = LEHMAN_PLACEMENTS.map((at) => {
  const entry = records.get(at.id);
  const gallery = rooms.get(entry?.gallery ?? '');
  if (!entry || !gallery) throw new Error(`No record or room for object ${String(at.id)}`);
  const display = displayOf(entry);
  const local = extent(display);
  if (at.centre !== undefined && display.entry.display === 'wall') local.translate(new Vector3(0, at.centre - (local.min.y + local.max.y) / 2, 0));
  // A frame may lap over its picture's edge: what shows is read.
  const lap = HUNG.find((h) => h.id === at.id)?.canvas.map((c, i) => Math.max(0, (local.max.getComponent(i) - local.min.getComponent(i) - c) / 2)) ?? [0, 0];
  local.expandByVector(new Vector3(-(lap[0] ?? 0), -(lap[1] ?? 0), 0));
  const place = new Matrix4().makeRotationY(at.facing).setPosition(at.x, at.floor, at.z);
  return { at, gallery, display, local, place, back: place.clone().invert() };
});
/** Points of a work's own box, 15 mm inside its faces. */
const samples = (box: Box3, n = 4): Vector3[] => {
  const b = box.clone().expandByScalar(-0.015);
  const at = (lo: number, hi: number, k: number): number => (hi > lo ? lo + ((hi - lo) * k) / (n - 1) : (lo + hi) / 2);
  const out: Vector3[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) out.push(new Vector3(at(b.min.x, b.max.x, i), at(b.min.y, b.max.y, j), at(b.min.z, b.max.z, k)));
  return out;
};

/** Whether a point on a room's wall is clear of its doors and their frames, 0.145 m wide: a door's line runs 0.2 m behind the walls' faces. */
const besideDoors = (p: Vector3): boolean => DOORS.every(({ a, b }) => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(a[0] + t * dx - p.x, a[1] + t * dz - p.z) > 0.28;
});

describe('the works of the Robert Lehman Wing', () => {
  it('shows or leaves out every record of its galleries once', () => {
    expect([...LEHMAN_PLACEMENTS.map((p) => p.id), ...LEHMAN_LEFT].sort((a, b) => a - b)).toEqual([...records.keys()].sort((a, b) => a - b));
  });

  it('puts each in its gallery, on its floor, case or wall, clear of fabric, doors, routes and other works', () => {
    const site = new Site(new Timeline(SEQUENCE.filter((s) => !galleryDisplaySteps.includes(s))));
    const failures: string[] = [];
    for (const { at, gallery, display, local, place } of works) {
      const flag = (why: string): void => { failures.push(`${gallery.number}/${String(at.id)} ${why}`); };
      const room = site.room(gallery);
      const doors = openings(gallery);
      const hung = display.entry.display === 'wall';
      const tiny = (p: Vector3, r: number): Box3 => new Box3(p.clone().subScalar(r), p.clone().addScalar(r));
      const points = samples(local).map((p) => p.applyMatrix4(place));
      if (points.some((p) => !inside(gallery, p.x, p.z))) flag('outside its room');
      if (points.some((p) => room.intersects(tiny(p, 0.004)))) flag('inside the building');
      const low = points.filter((p) => p.y < at.floor + local.min.y + 0.02);
      const cased = Math.abs(at.floor - ROOM_FLOOR_Y) > 0.9 && gallery.number !== '963';
      // The rooms' doors are narrower than the map's openings by their frames, and tapestries hang close beside them.
      const free = (p: Vector3): boolean => hung && Number(gallery.number) < 961 ? besideDoors(p) && clearAt(p.x, p.z, at.floor, 0.1) : clear(tiny(new Vector3(p.x, at.floor + 0.5, p.z), 0.01), at.floor, doors, hung);
      if (!cased && !points.every(free)) flag('in a door or a route');
      if (hung) {
        // The wall stands within 2 cm behind each corner.
        const corners = [local.min.x + 0.02, local.max.x - 0.02].flatMap((x) => [local.min.y + 0.02, local.max.y - 0.02].map((y) => new Vector3(x, y, -0.02).applyMatrix4(place)));
        if (corners.some((p) => !room.intersects(tiny(p, 0.001)))) flag('no wall behind it');
      } else if (cased || at.floor === FOUNTAIN_BASE_Y) {
        // Its foot stands on a surface: just under it is solid. The fountain's round foot is read at its middle, its basin reaches past the block.
        const under = cased ? low : [new Vector3(at.x, at.floor, at.z)];
        if (under.some((p) => !room.intersects(new Box3(new Vector3(p.x - 0.001, at.floor - 0.004, p.z - 0.001), new Vector3(p.x + 0.001, at.floor + 0.002, p.z + 0.001))))) flag('unsupported');
        if (cased && ![CASE.base, CASE.block, CASE.shelf + 0.006].some((h) => Math.abs(at.floor - ROOM_FLOOR_Y - h) < 1e-6)) flag('on no row of a case');
      } else {
        const level = LEVELS[gallery.floor].find((h) => Math.abs(h - at.floor) < 0.06);
        if (level === undefined || low.some((p) => Math.abs((site.floorAt(p.x, p.z, level) ?? -99) - at.floor) > 0.005)) flag('off the floor');
      }
    }
    works.forEach((a, i) => {
      for (const b of works.slice(i + 1)) {
        const apart = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > 6;
        if (!apart && (samples(a.local, 5).some((p) => b.local.containsPoint(p.applyMatrix4(a.place).applyMatrix4(b.back))) || samples(b.local, 5).some((p) => a.local.containsPoint(p.applyMatrix4(b.place).applyMatrix4(a.back))))) {
          failures.push(`${String(a.at.id)} overlaps ${String(b.at.id)}`);
        }
      }
    });
    expect(failures).toEqual([]);
  });
});
