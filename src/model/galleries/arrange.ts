/**
 * Offline arrangement in a numbered gallery. The map and object records determine which room and storey.
 * The hang within a room is inferred. Keep the full piece, mount and approach clear of the building and
 * the other exhibits. Keep an explicit list of objects without a fit instead of moving them to another room.
 */
import { Box3, Vector3 } from 'three';

import { axisGap } from '../../simu/contact.js';
import { B_SOUTH_X, OUTER_WALL } from '../core/constants.js';
import { PAINTING_ROOMS, floorOf } from '../core/gallery-plan.js';
import { COURT_AXIS_Z } from '../roche-north/plan.js';
import { clearAt } from '../collection/clearances.js';
import type { PlaceholderEntry } from '../collection/types.js';
import { displayOf, extent, PANEL_DEPTH, PANEL_MARGIN, panelHeight } from './display.js';
import type { GalleryPlacement } from './display.js';
import { FLOOR_MAPS } from './index.js';
import { CENTRE, SARDIS } from './sardis-plan.js';
import { bounds, contains, inside } from './site.js';
import type { Gallery } from './index.js';
import type { Room, Site } from './site.js';
import { unshown } from './wall-work.js';

interface Opening {
  readonly x: number;
  readonly z: number;
  readonly dx: number;
  readonly dz: number;
}

/** Only the room's nearby doors matter. Some lines run the full length of a gallery. */
export function openings(g: Gallery): Opening[] {
  const b = bounds(g).expandByScalar(2);
  const result: Opening[] = [];
  for (const { type, points } of FLOOR_MAPS[g.floor].lines) {
    if (type !== 'door') continue;
    for (let i = 0; i + 3 < points.length; i += 2) {
      const x = points[i] ?? 0;
      const z = points[i + 1] ?? 0;
      const x1 = points[i + 2] ?? x;
      const z1 = points[i + 3] ?? z;
      if (Math.max(x, x1) < b.min.x || Math.min(x, x1) > b.max.x || Math.max(z, z1) < b.min.z || Math.min(z, z1) > b.max.z) continue;
      result.push({ x, z, dx: x1 - x, dz: z1 - z });
    }
  }
  return result;
}

function doorDistance(doors: readonly Opening[], x: number, z: number): number {
  let nearest = Infinity;
  for (const d of doors) {
    const t = Math.max(0, Math.min(1, ((x - d.x) * d.dx + (z - d.z) * d.dz) / (d.dx ** 2 + d.dz ** 2 || 1)));
    nearest = Math.min(nearest, Math.hypot(d.x + t * d.dx - x, d.z + t * d.dz - z));
  }
  return nearest;
}

/** Cover the footprint by 25 cm squares. Test the enclosing discs so the gaps apply to the edges too. */
export function clear(b: Box3, y: number, doors: readonly Opening[], hung: boolean): boolean {
  const nx = Math.ceil((b.max.x - b.min.x) * 4);
  const nz = Math.ceil((b.max.z - b.min.z) * 4);
  const dx = (b.max.x - b.min.x) / nx;
  const dz = (b.max.z - b.min.z) / nz;
  const r = Math.hypot(dx, dz) / 2;
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const x = b.min.x + (i + 0.5) * dx;
      const z = b.min.z + (j + 0.5) * dz;
      if (doorDistance(doors, x, z) < (hung ? 0.32 : 0.85) + r || !clearAt(x, z, y, r)) return false;
    }
  }
  return true;
}

interface Rail {
  readonly acrossX: boolean;
  readonly sign: number;
  readonly face: number;
  readonly panel: boolean;
  readonly height: number;
  lo: number;
  hi: number;
}

const along = (r: Rail, u: number, depth: number, y: number): Vector3 =>
  r.acrossX ? new Vector3(u, y, r.face + depth * r.sign) : new Vector3(r.face + depth * r.sign, y, u);
const angle = (r: Rail): number => r.acrossX ? (r.sign > 0 ? 0 : Math.PI) : r.sign * Math.PI / 2;

/** Prefer solid wall faces. Short independent picture walls can complete missing stretches along mapped edges.
 * The sign on a map edge points to the interior, as its outer ring has positive area in X,Z. */
function rails(room: Room, y: number): Rail[] {
  const list: Rail[] = [];
  const roomBox = bounds(room.gallery);
  const add = (r: Rail): void => {
    const axis = r.acrossX ? 'x' : 'z';
    const side = r.acrossX ? 'z' : 'x';
    if (r.face < roomBox.min[side] || r.face > roomBox.max[side]) return;
    r.lo = Math.max(r.lo, roomBox.min[axis]) + 0.08;
    r.hi = Math.min(r.hi, roomBox.max[axis]) - 0.08;
    if (r.hi - r.lo >= 0.25) list.push(r);
  };
  for (const wall of room.walls) {
    if (wall.min.y > y + 0.3 || wall.max.y < y + 2.25) continue;
    for (const acrossX of [true, false]) {
      const axis = acrossX ? 'x' : 'z';
      const side = acrossX ? 'z' : 'x';
      const lo = wall.min[axis];
      const hi = wall.max[axis];
      if (hi - lo < 0.6 || wall.max[side] - wall.min[side] > 2) continue;
      for (const sign of [-1, 1]) {
        const face = (sign > 0 ? wall.max : wall.min)[side];
        add({ acrossX, sign, face, lo, hi, height: wall.max.y - y, panel: false });
      }
    }
  }
  for (const { outer } of room.gallery.parts) {
    for (let i = 0; i < outer.length; i += 2) {
      const x = outer[i] ?? 0;
      const z = outer[i + 1] ?? 0;
      const x1 = outer[(i + 2) % outer.length] ?? 0;
      const z1 = outer[(i + 3) % outer.length] ?? 0;
      const acrossX = Math.abs(x1 - x) > Math.abs(z1 - z);
      const sign = Math.sign(acrossX ? x1 - x : z - z1);
      const [a, b, c, d] = acrossX ? [x, x1, z, z1] : [z, z1, x, x1];
      if (Math.abs(c - d) > 0.2 || Math.abs(b - a) < 1.1) continue;
      const face = (sign > 0 ? Math.max(c, d) : Math.min(c, d)) + sign * 0.43;
      add({ acrossX, sign, face, lo: Math.min(a, b), hi: Math.max(a, b), height: 5.5, panel: true });
    }
  }
  return list;
}

/** The map draws these rooms 1.6 m past the wall they lie behind, Weston's front of 1888, out into the Petrie Court. Their objects stay inside it. */
const BEHIND_THE_FRONT: ReadonlySet<string> = new Set(['526', '527', '528', '529', '531', '532', '533']);
const FRONT_INNER_X = B_SOUTH_X + OUTER_WALL;

function gap(a: Box3, b: Box3): number {
  return Math.hypot(axisGap(a.min.x, a.max.x, b.min.x, b.max.x), axisGap(a.min.z, a.max.z, b.min.z, b.max.z));
}

/** The passages beside galleries 600 and 619, which the map counts to those rooms: two metres wide and less, they hold no works. */
const passagesOf = (number: string): Box3[] =>
  PAINTING_ROOMS.filter((r) => String(r.number) === number && r.id !== number).map((r) => {
    const [x0, z0, x1, z1] = floorOf(r);
    return new Box3(new Vector3(x0, -Infinity, z0), new Vector3(x1, Infinity, z1));
  });

export interface Arranged {
  readonly placements: GalleryPlacement[];
  readonly left: number[];
}

export function arrange(site: Site, gallery: Gallery, all: readonly PlaceholderEntry[]): Arranged {
  const entries = all.filter((e) => !unshown(e));
  const room = site.room(gallery);
  const cells = site.cells(room);
  const y = cells[0]?.y;
  if (y === undefined) return { placements: [], left: all.map((e) => e.id) };
  const passages = passagesOf(gallery.number);
  const doors = openings(gallery);
  const centre = bounds(gallery).getCenter(new Vector3());
  const runs = rails(room, y);
  const placements: GalleryPlacement[] = [];
  const used: { box: Box3; wall: boolean }[] = [];
  const displays = entries.map((entry) => {
    const d = displayOf(entry);
    const box = extent(d);
    const size = box.getSize(new Vector3());
    return { entry: d.entry, box, size };
  });
  const hung = displays.filter((d) => d.entry.display === 'wall').sort((a, b) => b.size.x - a.size.x);
  const standing = displays.filter((d) => d.entry.display !== 'wall').sort((a, b) => b.size.x * b.size.z - a.size.x * a.size.z);
  const fits = (b: Box3, wall: boolean): boolean => {
    // Keep the full span of the three Linden Hall lights clear from the
    // arcade. A free floor cell can otherwise conceal the entire window.
    if (gallery.number === '701' && b.min.z < COURT_AXIS_Z + 3.72 && b.max.z > COURT_AXIS_Z - 3.72) return false;
    if (passages.some((p) => p.intersectsBox(b))) return false;
    if (BEHIND_THE_FRONT.has(gallery.number) && b.min.x < FRONT_INNER_X) return false;
    if (used.some((u) => gap(u.box, b) < (u.wall && wall ? 0.12 : 0.82))) return false;
    if (!contains(gallery, b) || !clear(b, y, doors, wall)) return false;
    const body = b.clone();
    body.min.y += 0.001;
    return !room.intersects(body) && room.supported(b, y);
  };

  // Work outwards from the middle of each free stretch, splitting the chosen stretch around the frame.
  for (const { entry, size, box } of hung) {
    runs.sort((a, b) => Number(a.panel) - Number(b.panel) || b.hi - b.lo - (a.hi - a.lo));
    search: for (const r of runs) {
      const half = size.x / 2 + (r.panel ? PANEL_MARGIN : 0);
      const height = r.panel ? panelHeight(box) : box.max.y;
      const spare = (r.hi - r.lo) / 2 - half;
      if (height > r.height - 0.02 || spare < 0) continue;
      for (let j = 0; j <= 2 * Math.ceil(spare / 0.15); j++) {
        const u = (r.lo + r.hi) / 2 + Math.min(spare, Math.ceil(j / 2) * 0.15) * (j % 2 === 0 ? 1 : -1);
        const at = along(r, u, 0, y);
        const b = new Box3().setFromPoints([along(r, u - half, r.panel ? -PANEL_DEPTH : box.min.z, y + (r.panel ? 0 : box.min.y)), along(r, u + half, box.max.z, y + height)]);
        if (!fits(b, !r.panel)) continue;
        const eye = along(r, u, box.max.z + 0.85, y);
        const view = new Box3().setFromPoints([along(r, u - 0.25, box.max.z, y + 0.01), along(r, u + 0.25, box.max.z + 1.18, y + 2)]);
        if (!inside(gallery, eye.x, eye.z) || !room.supported(view, y) || room.intersects(view)) continue;
        placements.push({ id: entry.id, x: at.x, z: at.z, floor: y, facing: angle(r), ...(r.panel ? { panel: true } : {}) });
        used.push({ box: b, wall: true });
        const margin = half + 0.17;
        runs.push({ ...r, lo: u + margin });
        r.hi = u - margin;
        break search;
      }
    }
  }

  const candidates = cells.filter((c) => doorDistance(doors, c.x, c.z) >= 1.02 && clearAt(c.x, c.z, y, 0.18));
  for (const { entry, size } of standing) {
    // The two views along the Greek galleries put the Sardis column at
    // the crossing. Test its measured position before filling the sides.
    if (entry.id === SARDIS) {
      const { x, z } = CENTRE;
      const box = new Box3(new Vector3(x - size.z / 2, y, z - size.x / 2), new Vector3(x + size.z / 2, y + size.y, z + size.x / 2));
      if (!fits(box, false)) throw new Error('The Artemis column has lost its central position in Gallery 160');
      placements.push({ id: SARDIS, x, z, floor: y, facing: Math.PI / 2 });
      used.push({ box, wall: false });
      continue;
    }
    // Whole historic rooms are architectural fit-out, not portable objects on plinths.
    if (/^period room/i.test(entry.objectName)) continue;
    let best: { b: Box3; c: Vector3; facing: number } | undefined;
    let score = -Infinity;
    for (const c of candidates) {
      const dx = centre.x - c.x;
      const dz = centre.z - c.z;
      const toward = Math.round(Math.atan2(dx, dz) / (Math.PI / 2));
      const other = toward % 2 === 0 ? Math.sign(dx || 1) : dz < 0 ? 2 : 0;
      for (const turn of [toward, other]) {
        const sx = turn % 2 === 0 ? size.x : size.z;
        const sz = turn % 2 === 0 ? size.z : size.x;
        const b = new Box3(new Vector3(c.x - sx / 2, y, c.z - sz / 2), new Vector3(c.x + sx / 2, y + size.y, c.z + sz / 2));
        let space = 3.5;
        for (const u of used) space = Math.min(space, gap(u.box, b));
        if (space < 0.82) continue;
        const distance = Math.hypot(dx, dz);
        // Keep the room's principal aisle open. Small cases follow the side runs before occupying the middle.
        const edge = Math.max(Math.abs(dx), Math.abs(dz));
        const value = space - 0.035 * distance + (entry.display === 'vitrine' ? 0.12 * Math.min(edge, 5) : 0) - (turn === toward ? 0 : 0.18);
        if (value <= score || !fits(b, false)) continue;
        const walk = b.clone().expandByVector(new Vector3(0.38, 0, 0.38));
        walk.min.y = y + 0.015;
        walk.max.y = Math.max(walk.max.y, y + 2);
        if (room.intersects(walk)) continue;
        score = value;
        best = { b, c, facing: turn * Math.PI / 2 };
      }
    }
    if (best) {
      placements.push({ id: entry.id, x: best.c.x, z: best.c.z, floor: y, facing: best.facing });
      used.push({ box: best.b, wall: false });
    }
  }
  const done = new Set(placements.map((p) => p.id));
  return { placements, left: all.filter((e) => !done.has(e.id)).map((e) => e.id) };
}
