/**
 * The actual gallery step in the complete building. Every tagged piece counts, including cases and frames.
 * Partitions have no tag and are checked by their own matrices, benches and cards by their boxes. Check the full footprint on
 * the map, the support and free volume in the old building, the marked walking routes and all the map's door segments.
 * The visitor check begins at the menu's place in each room. It does not prove a path there from the Great Hall.
 */
import { Box3, Layers, Matrix4, Ray, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { pickerFor } from '../../../scripts/gallery-views.js';
import { SEQUENCE } from '../../build/sequence.js';
import { Timeline } from '../../build/timeline.js';
import { cardContent } from '../../ui/art-card.js';
import { ModelPicker } from '../../viewer/pick.js';
import { gallerySpawn, visits } from '../../viewer/gallery-views.js';
import { GeometryBvhs } from '../../walk/bvh-cache.js';
import { CollisionWorld, collisionMeshes } from '../../walk/collision.js';
import { lookTarget } from '../../walk/look.js';
import { spawnYaw } from '../../walk/spawns.js';
import { BODY, Walker } from '../../walk/walker.js';
import { MAIN_FLOOR_Y } from '../frame.js';
import { openAlong } from '../lib/check.js';
import { clearAt } from '../collection/clearances.js';
import { CASE } from '../roche-south/lehman-cases.js';
import { FOUNTAIN_BASE_Y } from '../roche-south/lehman-court-plan.js';
import { HUNG } from '../roche-south/lehman-hang.js';
import { DOORS, ROOM_FLOOR_Y } from '../roche-south/lehman-room-plan.js';
import { NORTHROP } from '../roche-north/plan.js';
import { CATALOGUE } from '../collection/catalogue.js';
import { WALL_GAP } from '../collection/place.js';
import { clear, halls, openings } from './arrange.js';
import { CUBICULUM_VIEW, cubiculum } from './cubiculum.js';
import { ON_PEDESTALS } from '../egypt/entrance.js';
import { FLOOR } from '../medieval/tones.js';
import { DECK, ON_SHELF, ON_TABLE, PASSED, WORKS } from '../medieval/works.js';
import { displayOf, extent, ORGAN, panelMatrix, piecesOf } from './display.js';
import type { GalleryPlacement } from './display.js';
import { galleries } from './index.js';
import type { Gallery } from './index.js';
import { FINISH, LEVELS } from './levels.js';
import { GALLERY_OBJECTS } from './objects.js';
import { inLehman, LEHMAN_LEFT, LEHMAN_PLACEMENTS } from './lehman.js';
import { LEFT, PLACED } from './placed.js';
import { GALLERY_BENCHES } from './placements.js';
import { galleryFittingsStep } from './room-fittings.js';
import { BUILT } from './room-table.js';
import { contains, inside, Site } from './site.js';
import { galleryDisplaySteps } from './steps.js';

const built = new Timeline(SEQUENCE);
// Four spatial checks use the same building without removable displays. Keep the actual batched meshes,
// including the gallery rooms, and read their tags from the timeline that owns them.
const building = { steps: built.steps.filter((s) => !galleryDisplaySteps.includes(s.def)), tagOf: built.tagOf.bind(built) };
let shared: Site | undefined;
// The first test that uses the room index pays for it on that test's clock.
const site = (): Site => shared ??= new Site(building);
const rooms = new Map([...galleries(), ...halls()].map((g) => [g.number, g]));
const records = new Map(GALLERY_OBJECTS.map((e) => [e.id, e]));
const placed = [...PLACED.map((p) => p.id), CUBICULUM_VIEW.id, NORTHROP];
const pieces = new Map<number, Box3[]>();
const partitions = new Map<string, Box3>();
const benches: Box3[] = [];
const cards: Box3[] = [];
const texts: Box3[] = [];
for (const step of built.steps.filter((s) => galleryDisplaySteps.includes(s.def) || s.def.id === 'engelhard-loggia')) {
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
    } else if (step.def === galleryFittingsStep) {
      if (Array.isArray(mesh.material)) throw new Error('A fitting of two materials');
      if (mesh.material.name === 'core.galleryOak') benches.push(p.box);
      else if (mesh.material.name === 'gallery-room' && mesh.instanceColor !== null) {
        // The last field of the room code distinguishes a wall text from a picture's card.
        (mesh.instanceColor.getZ(i) === 0 ? cards : texts).push(p.box);
      } else throw new Error('Unknown fitting ' + mesh.material.name);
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
  it('runs the length of the Nespekashuty relief along the wall of gallery 127', () => {
    const relief = records.get(548338);
    if (!relief || !pieces.has(relief.id)) throw new Error('The limestone relief is missing');
    // The Met, 23.3.468, as displayed in 63 parts. L. 303 × H. 127 × Th. 10 cm.
    const { entry } = displayOf(relief);
    expect(entry).toMatchObject({
      display: 'wall', gallery: '127', size: { w: 3.03, h: 1.27, d: 0.1 },
      sizeFrom: { w: 'measurements', h: 'measurements', d: 'dimensions' },
    });
  });

  it.each(['601', '602'])('fills the shared gallery %s alongside its hand-picked paintings', (number) => {
    const additions = GALLERY_OBJECTS.filter((e) => e.gallery === number && (e.kind !== 'frame' || e.grid !== undefined));
    expect(additions.length).toBeGreaterThanOrEqual(12);
    expect(additions.filter((e) => !pieces.has(e.id)).map((e) => e.id)).toEqual([]);
    expect(visits.some((v) => v.number === number)).toBe(true);
  });

  it('keeps all the medieval works fitted to the room, including what stands on raised decks in 303', () => {
    expect(Object.keys(WORKS).map(Number).filter((id) => !pieces.has(id))).toEqual([]);
    for (const id of [...ON_SHELF, ...ON_TABLE]) expect(PLACED.find((p) => p.id === id)?.floor, String(id)).toBeCloseTo(TOPS.get(id) ?? -1, 6);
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
    expect(populated).toEqual(required);
    expect(visits.map((v) => v.number)).toEqual([...populated, '153', '700'].sort());
    expect(partitions.size).toBe(PLACED.filter((p) => p.panel).length);
    const stats = new Timeline(galleryDisplaySteps).stats();
    expect(stats.meshes).toBeLessThanOrEqual(108);
    expect(stats.triangles).toBeLessThanOrEqual(270_000);
  });

  it('keeps every display inside its recorded room, supported and clear of the model, doors, routes and other works', () => {
    const boxes: { id: number; box: Box3 }[] = [];
    const failures: string[] = [];
    const byRoom = new Map<string, GalleryPlacement[]>();
    for (const p of PLACED) {
      const number = records.get(p.id)?.gallery;
      if (!number || !rooms.has(number)) throw new Error('No floor map for object ' + String(p.id));
      // The Lehman Wing's walls run at 45°. The turned boxes below cover its works.
      if (inLehman(number)) continue;
      byRoom.set(number, [...(byRoom.get(number) ?? []), p]);
    }
    for (const [number, placements] of byRoom) {
      const g = rooms.get(number);
      if (!g) throw new Error('Missing gallery ' + number);
      const room = site().room(g);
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

  it('sets each bench on its room\'s floor, and it and each card clear of the model, the doors, the routes and the works', () => {
    const works = [...pieces].map(([id, own]) => ({ id, box: own.reduce((all, p) => all.union(p), new Box3()) }));
    const failures: string[] = [];
    expect(benches).toHaveLength(GALLERY_BENCHES.length);
    GALLERY_BENCHES.forEach(([number, x, z, floor], i) => {
      const [g, b] = [rooms.get(number), benches[i]];
      if (!g || !b) throw new Error('Missing gallery or bench ' + number);
      const flag = (why: string): void => { failures.push('bench ' + number + ' ' + why); };
      if (Math.hypot((b.min.x + b.max.x) / 2 - x, (b.min.z + b.max.z) / 2 - z) > 1e-4 || Math.abs(b.min.y - floor) > 1e-5) flag('elsewhere');
      const room = site().room(g);
      if (!contains(g, b)) flag('outside room');
      if (!room.supported(b, floor)) flag('missing slab');
      if (!clear(b, floor, openings(g), false)) flag('door or route');
      const volume = b.clone();
      volume.min.y += 0.02;
      if (room.intersects(volume)) flag('inside building fabric');
      for (const w of works) if (w.box.intersectsBox(b)) flag('overlap with ' + String(w.id));
    });
    // A card hangs beside each picture on a wall of a room that ./room-shell.ts builds.
    expect(cards).toHaveLength(ON_TABLE.length + PLACED.filter((p) => { const e = records.get(p.id); return e !== undefined && p.panel !== true && BUILT.has(e.gallery) && displayOf(e).entry.display === 'wall'; }).length);
    for (const c of cards) for (const w of works) if (w.box.intersectsBox(c)) failures.push('card over ' + String(w.id));
    expect(texts.length).toBeGreaterThan(0);
    for (const t of texts) {
      for (const w of works) if (w.box.intersectsBox(t)) failures.push('text over ' + String(w.id));
      if (cards.some((c) => c.intersectsBox(t))) failures.push('text over a card at ' + t.min.toArray().join(','));
    }
    expect(failures).toEqual([]);
  });

  it('shows at least a third of the width of the front of the selected work across each fitted room', () => {
    // In 521 a clear sightline used to land on the blank back of the della Robbia tondo.
    const edgeOn: string[] = [];
    for (const { number, id, eye, target } of visits) {
      if (!BUILT.has(number)) continue;
      const at = PLACED.find((p) => p.id === id);
      if (!at) throw new Error('No featured work in ' + number);
      const x = eye[0] - target[0], z = eye[2] - target[2];
      if (x * Math.sin(at.facing) + z * Math.cos(at.facing) < Math.hypot(x, z) / 3) edgeOn.push(number);
    }
    expect(edgeOn).toEqual([]);
  });

  const world = new CollisionWorld(new GeometryBvhs());
  world.build(collisionMeshes(built.steps));
  const picker = pickerFor(built);

  it('keeps the views through 680 and 683 open above their rails and the walker behind them', () => {
    // The map outlines the void above the Arms and Armor Court. A wall there used to hide the organ entirely.
    for (const y of [12.65, 13.9, 15.38]) {
      const across = (sign: number) => picker.hit(new Ray(new Vector3(74.875, y, -79.25), new Vector3(sign, 0, 0)), { throughTransparent: true, far: 26 });
      const tag = across(1)?.tag;
      expect(tag?.kind === 'artwork' && tag.id).toBe(String(ORGAN));
      expect(across(-1)?.distance).toBeGreaterThan(21);
    }
    for (const [edge, sign] of [[57.15, 1], [92.6, -1]] as const) {
      const ceiling = picker.hit(new Ray(new Vector3(edge - sign * 2, 12.7, -82.25), new Vector3(0, 1, 0)), { throughTransparent: true, far: 14 });
      expect(ceiling?.distance).toBeGreaterThan(10);
      const walker = new Walker(world, -10);
      for (const z of [-82.25, -79.25, -76.25]) {
        walker.place(edge - sign * 1.13, 10.978, z, -sign * Math.PI / 2);
        expect(walker.settle(0)).toBe('kept');
        for (let i = 0; i < 90; i++) walker.update(1 / 60, { forward: 1, right: 0, run: false });
        expect(walker.onGround).toBe(true);
        expect(walker.eye().y).toBeCloseTo(12.58, 2);
        expect(sign * (walker.eye().x - edge)).toBeCloseTo(-0.29, 2);
      }
    }
  });

  it('puts the real walker at each gallery view, standing in the room and looking at the named work', () => {
    const walker = new Walker(world, -10);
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

/** Gallery 165, the Boscoreale room. Check the dimensions and footprints of the actual mesh instances, the finished building's support and
 * clearance, a visitor's path from the map doorway and the look target from the gallery view. The pigment's likeness is a visual check. */
describe('the Boscoreale cubiculum', () => {
  const view = CUBICULUM_VIEW;
  const room = galleries().find((g) => g.number === view.number);
  const record = GALLERY_OBJECTS.find((e) => e.id === view.id);
  if (!room || !record) throw new Error('Gallery 165 and its Cubiculum must be in the map and object records.');
  const installation = new Timeline([{ id: 'cubiculum', title: 'Cubiculum', chapter: 'koch-plaza-2014', build: cubiculum }]);
  const meshes = installation.steps.flatMap((step) => step.meshes);
  const bounds = new Box3();

  it('fills the recorded dimensions with closed solids, each carrying the same card', () => {
    expect(view.number).toBe('165');
    expect(record.id).toBe(247017);
    expect(room.floor).toBe('1');
    expect(record.gallery).toBe(room.number);
    expect(cardContent(record).title).toBe('Cubiculum (bedroom) from the Villa of P. Fannius Synistor at Boscoreale');
    expect(meshes.length).toBeLessThanOrEqual(12);
    expect(meshes.length).toBeGreaterThan(0);
    const matrix = new Matrix4();
    for (const mesh of meshes) {
      expect(openAlong(mesh.geometry, new Vector3(0, 1, 0))).toBeNull();
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        expect(matrix.determinant()).toBeGreaterThan(0);
        expect(installation.tagOf(mesh, i)).toEqual({ kind: 'artwork', id: '247017' });
        bounds.union((mesh.geometry.boundingBox ?? new Box3()).clone().applyMatrix4(matrix));
      }
    }
    expect(contains(room, bounds)).toBe(true);
    expect(bounds.min.y).toBeCloseTo(MAIN_FLOOR_Y, 5);
    const { w, h, d } = record.size;
    expect(bounds.getSize(new Vector3()).toArray()).toEqual([expect.closeTo(w, 4), expect.closeTo(h, 4), expect.closeTo(d, 4)]);
  });

  it('has space and floor under the whole installation, and leaves its entrance and sightline open', () => {
    expect(building.steps.map((s) => s.def.id)).toEqual(SEQUENCE.filter((s) => !s.id.startsWith('galleries-objects-')).map((s) => s.id));
    const shell = site().room(room);
    const envelope = new Box3().setFromObject(installation.root);
    envelope.min.y += 0.001;
    expect(shell.supported(envelope, MAIN_FLOOR_Y)).toBe(true);
    expect(shell.intersects(envelope)).toBe(false);
    const eye = new Vector3(...view.eye);
    const floor = eye.y - BODY.eye;
    const approach = new Box3(
      new Vector3(eye.x - BODY.radius, floor + 0.005, -0.2),
      new Vector3(eye.x + BODY.radius, floor + BODY.height, view.target[2] - 0.25),
    );
    expect(shell.intersects(approach)).toBe(false);
    expect(new Site(installation).room(room).intersects(approach)).toBe(false);
    const all = [...building.steps.flatMap((s) => s.meshes), ...meshes];
    for (const mesh of all) mesh.computeBoundingSphere();
    const picker = new ModelPicker(all, new GeometryBvhs(), -10, { enabled: false, height: 0 }, new Layers(), (mesh, i) => installation.tagOf(mesh, i) ?? building.tagOf(mesh, i));
    const target = new Vector3(...view.target);
    const hit = lookTarget((ray, query) => picker.hit(ray, query), eye, target.clone().sub(eye).normalize());
    expect(hit?.id).toBe(String(record.id));
    expect(hit?.distance).toBeCloseTo(eye.distanceTo(target), 0);
  });
});

/**
 * The Lehman Wing's works as placed by hand (lehman.ts), in the complete building without the galleries' displays. The wing's walls run at 45°.
 * Each work's own turned box is sampled. Every record is shown once or left out by name, each work in its own gallery,
 * on its floor, case or wall, clear of the building's fabric, the doors, the marked routes and the other works.
 * Red with a picture moved 1.5 m along its wall into its neighbour, with a chest turned a quarter round, and with a dish raised 0.1 m off its shelf.
 */
describe('the works of the Robert Lehman Wing', () => {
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

  it('shows or leaves out every record of its galleries once', () => {
    expect([...LEHMAN_PLACEMENTS.map((p) => p.id), ...LEHMAN_LEFT].sort((a, b) => a - b)).toEqual([...records.keys()].sort((a, b) => a - b));
  });

  it('puts each in its gallery, on its floor, case or wall, clear of fabric, doors, routes and other works', () => {
    const byRoom = new Map([...new Set(works.map((w) => w.gallery))].map((g) => [g, { room: site().room(g), doors: openings(g) }]));
    const failures: string[] = [];
    for (const { at, gallery, display, local, place } of works) {
      const flag = (why: string): void => { failures.push(`${gallery.number}/${String(at.id)} ${why}`); };
      const surroundings = byRoom.get(gallery);
      if (!surroundings) throw new Error('Missing gallery ' + gallery.number);
      const { room, doors } = surroundings;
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
        if (level === undefined || low.some((p) => Math.abs((site().floorAt(p.x, p.z, level) ?? -99) - at.floor) > 0.005)) flag('off the floor');
      }
    }
    // Keep all 125 samples in each direction, transforming each work into world space only once.
    const tested = works.map((work) => ({ ...work, points: samples(work.local, 5).map((p) => p.applyMatrix4(work.place)) }));
    const point = new Vector3();
    tested.forEach((a, i) => {
      for (const b of tested.slice(i + 1)) {
        const apart = Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > 6;
        if (!apart && (a.points.some((p) => b.local.containsPoint(point.copy(p).applyMatrix4(b.back))) || b.points.some((p) => a.local.containsPoint(point.copy(p).applyMatrix4(a.back))))) {
          failures.push(`${String(a.at.id)} overlaps ${String(b.at.id)}`);
        }
      }
    });
    expect(failures).toEqual([]);
  });
});
