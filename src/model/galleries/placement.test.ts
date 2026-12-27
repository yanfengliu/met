/**
 * The actual gallery step in the complete building. Every tagged piece counts, including cases and frames.
 * Partitions have no tag and are checked by their own matrices. Check the full footprint on the map, the
 * support and free volume in the old building, the marked walking routes and all the map's door segments.
 * The visitor check begins at the menu's place in each room. It does not prove a path there from the Great Hall.
 */
import { Box3, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { pickerFor } from '../../../scripts/gallery-views.js';
import { SEQUENCE } from '../../build/sequence.js';
import { Timeline } from '../../build/timeline.js';
import { gallerySpawn, visits } from '../../viewer/gallery-views.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../../walk/collision.js';
import { lookTarget } from '../../walk/look.js';
import { spawnYaw } from '../../walk/spawns.js';
import { Walker } from '../../walk/walker.js';
import { NORTHROP } from '../roche-north/plan.js';
import { CATALOGUE } from '../collection/catalogue.js';
import { WALL_GAP } from '../collection/place.js';
import { clear, openings } from './arrange.js';
import { CUBICULUM_VIEW } from './cubiculum.js';
import { ON_PEDESTALS } from '../egypt/entrance.js';
import { FLOOR } from '../medieval/tones.js';
import { DECK, ON_SHELF, ON_TABLE, PASSED } from '../medieval/works.js';
import { displayOf, panelMatrix, piecesOf } from './display.js';
import type { GalleryPlacement } from './display.js';
import { galleries } from './index.js';
import type { Gallery } from './index.js';
import { FINISH, LEVELS } from './levels.js';
import { GALLERY_OBJECTS } from './objects.js';
import { inLehman } from './lehman.js';
import { LEFT, PLACED } from './placed.js';
import { contains, inside, Site } from './site.js';
import { galleryObjectSteps } from './steps.js';

const built = new Timeline(SEQUENCE);
const rooms = new Map(galleries().map((g) => [g.number, g]));
const records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
const placed = [...PLACED.map((p) => p.id), CUBICULUM_VIEW.id, NORTHROP];
const pieces = new Map<number, Box3[]>();
const partitions = new Map<string, Box3>();
for (const step of built.steps.filter((s) => galleryObjectSteps.includes(s.def) || s.def.id === 'engelhard-loggia')) {
  const indices = step.meshes.map(() => 0);
  for (const p of built.restingPieces(step.index)) {
    const mesh = step.meshes[p.mesh];
    if (!mesh) throw new Error('Missing gallery mesh');
    const i = indices[p.mesh] ?? 0;
    indices[p.mesh] = i + 1;
    const tag = built.tagOf(mesh, i);
    if (step.def.id === 'engelhard-loggia' && tag?.id !== String(NORTHROP)) continue;
    if (tag?.kind === 'artwork') {
      const id = Number(tag.id);
      pieces.set(id, [...(pieces.get(id) ?? []), p.box]);
    } else {
      if (Array.isArray(mesh.material) || mesh.material.name !== 'gallery-partition') throw new Error('Unlabelled artwork');
      partitions.set(p.matrix.join(','), p.box);
    }
  }
}

/** Works that stand on what their room is built with, which holds them up as a floor does, and how high: four in gallery 100, and gallery 303's icons and treasures. */
const TOPS = new Map([...ON_PEDESTALS, ...ON_SHELF.map((id) => [id, FLOOR + DECK.shelf] as const), ...ON_TABLE.map((id) => [id, FLOOR + DECK.table] as const)]);

/** The whole back of a wall frame must be on one real wall face at the specified gap. */
function anchored(walls: readonly Box3[], at: GalleryPlacement, b: Box3): boolean {
  const side = Math.abs(Math.sin(at.facing)) > 0.5 ? 'x' : 'z';
  const along = side === 'x' ? 'z' : 'x';
  const positive = (side === 'x' ? Math.sin(at.facing) : Math.cos(at.facing)) > 0;
  const face = positive ? 'max' : 'min';
  const back = positive ? 'min' : 'max';
  return walls.some((wall) => Math.abs(wall[face][side] - at[side]) < 1e-5 && Math.abs(Math.abs(b[back][side] - at[side]) - WALL_GAP) < 1e-5
    && wall.min[along] <= b.min[along] && wall.max[along] >= b.max[along] && wall.min.y <= b.min.y && wall.max.y >= b.max.y);
}

describe('the hang in numbered galleries', () => {
  it.each(['601', '602'])('fills the shared gallery %s alongside its hand-picked paintings', (number) => {
    const additions = GALLERY_OBJECTS.filter((e) => e.gallery === number && (e.kind !== 'frame' || e.grid !== undefined));
    expect(additions.length).toBeGreaterThanOrEqual(12);
    expect(additions.filter((e) => !pieces.has(e.id)).map((e) => e.id)).toEqual([]);
    expect(visits.some((v) => v.number === number)).toBe(true);
  });

  it('accounts for every source object exactly once, without duplicating the existing collection', () => {
    expect(placed.length).toBeGreaterThanOrEqual(4000);
    expect([...placed, ...LEFT].sort((a, b) => a - b)).toEqual([...records.keys()].sort((a, b) => a - b));
    expect(new Set(pieces.keys())).toEqual(new Set(placed));
    expect(pieces.get(NORTHROP)).toHaveLength(1);
    expect(PLACED.some(p => p.id === NORTHROP)).toBe(false);
    expect(CATALOGUE.filter((e) => records.has(e.id))).toEqual([]);
    const required = new Set(GALLERY_OBJECTS.map((e) => e.gallery));
    const populated = new Set(placed.map((id) => records.get(id)?.gallery));
    // 302 is filled under the staircase. 705 has no upper floor in the current model.
    expect([...required].filter((g) => !populated.has(g)).sort()).toEqual(['302', '705']);
    expect(visits.map((v) => v.number)).toEqual([...populated, '153', '700'].sort());
    expect(partitions.size).toBe(PLACED.filter((p) => p.panel).length);
    const stats = new Timeline(galleryObjectSteps).stats();
    expect(stats.meshes).toBeLessThanOrEqual(155);
    expect(stats.triangles).toBeLessThanOrEqual(1000000);
  });

  it('keeps every display inside its recorded room, supported and clear of the model, doors, routes and other works', () => {
    const site = new Site(new Timeline(SEQUENCE.filter((s) => !galleryObjectSteps.includes(s))));
    const boxes: { id: number; box: Box3 }[] = [];
    const failures: string[] = [];
    const byRoom = new Map<string, GalleryPlacement[]>();
    for (const p of PLACED) {
      const number = records.get(p.id)?.gallery;
      if (!number || !rooms.has(number)) throw new Error('No floor map for object ' + String(p.id));
      // The Lehman Wing's walls run at 45°: lehman.test.ts reads its works.
      if (inLehman(number)) continue;
      byRoom.set(number, [...(byRoom.get(number) ?? []), p]);
    }
    for (const [number, placements] of byRoom) {
      const g = rooms.get(number);
      if (!g) throw new Error('Missing gallery ' + number);
      const room = site.room(g);
      const doors = openings(g);
      for (const at of placements) {
        const entry = records.get(at.id);
        const builtPieces = pieces.get(at.id);
        if (!entry || !builtPieces) throw new Error('Missing artwork ' + String(at.id));
        const d = displayOf(entry);
        const b = new Box3();
        const flag = (why: string): void => { failures.push(number + '/' + String(at.id) + ' ' + why); };
        if (piecesOf(d, at).length !== builtPieces.length) flag('piece count');
        for (const p of builtPieces) b.union(p);
        if (at.panel) {
          const panel = partitions.get(panelMatrix(d, at).elements.join(','));
          if (!panel) flag('missing partition');
          else b.union(panel);
        }
        const hung = d.entry.display === 'wall' && !at.panel;
        if (hung ? !anchored(room.walls, at, b) : Math.abs(b.min.y - at.floor) > 1e-5) flag('unsupported');
        const top = TOPS.get(at.id);
        if (top === undefined ? !LEVELS[g.floor].some((h) => Math.abs(h - at.floor) < FINISH) : Math.abs(top - at.floor) > 1e-5) flag('wrong storey');
        if (!contains(g, b)) flag('outside room');
        if (!room.supported(b, at.floor)) flag('missing slab');
        if (!PASSED.includes(at.id) && !clear(b, at.floor, doors, hung)) flag('door or route');
        const volume = b.clone();
        volume.min.y += 0.001;
        if (room.intersects(volume)) flag('inside building fabric');
        for (const other of boxes) if (b.intersectsBox(other.box)) flag('overlap with ' + String(other.id));
        boxes.push({ id: at.id, box: b });
      }
    }
    expect(failures).toEqual([]);
  });

  it('puts the real walker at each gallery view, standing in the room and looking at the named work', () => {
    const world = new CollisionWorld(new GeometryBvhs());
    world.build(collisionMeshes(built.steps));
    const walker = new Walker(world, -10);
    const picker = pickerFor(built);
    const missed: string[] = [];
    for (const v of visits) {
      const spawn = gallerySpawn('gallery-' + v.number);
      const g = rooms.get(v.number);
      const record = records.get(v.id) ?? CATALOGUE.find(e => e.id === v.id);
      if (!spawn || !g || record?.gallery !== v.number) throw new Error('Bad gallery visit ' + v.number);
      walker.place(...spawn.feet, spawnYaw(spawn), spawn.pitch * Math.PI / 180);
      if (walker.settle(0) !== 'kept') missed.push(v.number + ' moved when entering');
      const eye = walker.eye();
      const target = lookTarget((ray, query) => picker.hit(ray, query), eye, walker.look());
      if (!walker.onGround || !inside(g, eye.x, eye.z) || eye.distanceTo(new Vector3(...v.eye)) > 0.005
        || target?.kind !== 'artwork' || target.id !== String(v.id)) missed.push(v.number);
    }
    expect(missed).toEqual([]);
  });

  it('rejects a footprint enclosing a map hole even when the centre and corners fit', () => {
    const g: Gallery = { number: '001', title: null, floor: '1', parts: [{ outer: [0, 0, 5, 0, 5, 5, 0, 5], holes: [[1, 1, 1, 2, 2, 2, 2, 1]] }] };
    const b = new Box3(new Vector3(0.5, 0, 0.5), new Vector3(4.5, 2, 4.5));
    expect(contains(g, b)).toBe(false);
    expect(contains(g, b.applyMatrix4(new Matrix4().makeTranslation(2, 0, 0)))).toBe(false);
    expect(contains(g, new Box3(new Vector3(3, 0, 3), new Vector3(4, 2, 4)))).toBe(true);
  });
});
