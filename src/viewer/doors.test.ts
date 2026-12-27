/**
 * The door layer (src/viewer/doors.ts; docs/design/spec.md, Doors) on fixture steps built by the real timeline from real door units
 * (src/model/lib/window.ts `doorUnit`): it hides a door's closed leaves by their layer mask alone and draws each leaf at the piece's matrix times its
 * turn about its hinge; with doors used in between, the timeline's own meshes are byte for byte a timeline's without the layer (review 0, F1); the
 * stand-ins share the closed leaves' materials, so the section cut clips them alike, are met by the zoom's pick and the hit query where they stand and
 * not where the closed leaves stood, are capped where the cut passes through them, open or part open, and hold bounds over every pose (F3); the state
 * at load, closed or open with `doors=open`, into the building with no walker, never past a lock (F4); and each door reported as its meshes draw it, read back from the stand-ins' matrices rather than from its state (review 8, F32); a closed door's doorway, a box for the
 * picker alone in no scene, met through the gaps between and round its leaves but not on its frame, and gone at an opening door's first turn (review 17,
 * F46); and a door's piece the resting pieces leave out refused (F47).
 * Bound: no WebGL; the cap pass's choice and the picks are checked on the meshes, not on pixels (tests/e2e/doors.spec.ts looks at pixels).
 */
import { BoxGeometry, Box3, Layers, Matrix4, MeshStandardMaterial, Quaternion, Ray, Vector3 } from 'three';
import type { InstancedMesh, Material } from 'three';
import { describe, expect, it } from 'vitest';

import { CHAPTERS } from '../build/chapters.js';
import { firstDifference, random, snapshot } from '../build/testing.js';

import { Timeline } from '../build/timeline.js';
import type { PieceTag, StepDef } from '../build/types.js';
import { doorLeavesOf, doorUnit } from '../model/lib/window.js';
import { ENTRANCE_DOOR_Z, entranceDoor } from '../model/hunt/arches.js';
import { MAIN } from '../model/hunt/dims.js';
import { GeometryBvhs } from '../walk/bvh-cache.js';
import { CapPass } from './cap-pass.js';
import { DoorLayer, SWING_SECONDS, ease, hingeTurn } from './doors.js';
import type { DoorDef } from './doors.js';
import { ModelPicker } from './pick.js';
import { SectionCut, cappedBySection } from './section-cut.js';

const bronze = new MeshStandardMaterial({ name: 'bronze' });
const glass = new MeshStandardMaterial({ name: 'glass', transparent: true, opacity: 0.4 });
const wood = new MeshStandardMaterial({ name: 'wood' });
const stone = new MeshStandardMaterial({ name: 'stone' });
const cube = new BoxGeometry(1, 1, 1);
/** A glazed pair like the Hunt entrance's, and a panelled pair like the links'. */
const GLAZED = { width: 1.8, height: 3, leaves: 2, glazed: true, lights: 3, fanlight: false, frame: 0.09, bar: 0.05, depth: 0.14 } as const;
const glazed = doorUnit(GLAZED);
const panelled = doorUnit({ width: 2, height: 3.4, leaves: 2, panels: 4 });
/** The glazed unit's half clear width, its leaves' mid-plane and thickness. */
const W = GLAZED.width / 2 - GLAZED.frame;
const ZC = -GLAZED.depth / 2;
const T = 0.07;
const QUARTER = Math.PI / 2;
const tag = (id: string): PieceTag => ({ kind: 'door', id });
const DEFS: readonly DoorDef[] = [
  { id: 'front', locked: false },
  { id: 'side', locked: false },
  { id: 'shut', locked: true },
];
/** The `side` door's unit: at (10, 0, 0), turned to face −X; the `shut` door's at (−10, 0, 0). */
const SIDE = new Matrix4().makeTranslation(10, 0, 0).multiply(new Matrix4().makeRotationY(-QUARTER));
const SHUT = new Matrix4().makeTranslation(-10, 0, 0);
const box = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): Matrix4 => new Matrix4().compose(new Vector3(cx, cy, cz), new Quaternion(), new Vector3(sx, sy, sz));

function step(id: string, build: StepDef['build']): StepDef {
  return { id, chapter: CHAPTERS[0].id, title: id, build };
}

/** Ground; the doors (the glazed `front` at the origin facing +Z with a wall 3 m behind it, the glazed `side`, the locked panelled `shut`); a later step. */
const STEPS: readonly StepDef[] = [
  step('ground', (kit) => { kit.add(cube, stone, box(0, -0.5, 0, 40, 1, 40)); }),
  step('doors', (kit) => {
    const origin = new Matrix4();
    kit.add(glazed.frame, bronze, origin);
    kit.addTagged(glazed.leaf, bronze, origin, tag('front'));
    if (glazed.leafGlass !== undefined) kit.addTagged(glazed.leafGlass, glass, origin, tag('front'));
    kit.add(cube, stone, box(0, 1.5, -3, 6, 3, 0.2));
    kit.addTagged(glazed.leaf, bronze, SIDE, tag('side'));
    if (glazed.leafGlass !== undefined) kit.addTagged(glazed.leafGlass, glass, SIDE, tag('side'));
    kit.add(panelled.frame, bronze, SHUT);
    kit.addTagged(panelled.leaf, wood, SHUT, tag('shut'));
  }),
  step('later', (kit) => { kit.add(cube, stone, box(0, 0.5, 20, 1, 1, 1)); }),
];
/** The doors' step's index. */
const DOORS_STEP = 1;

function fixture(start: 'open' | 'closed' = 'closed'): { timeline: Timeline; layer: DoorLayer } {
  const timeline = new Timeline(STEPS);
  const layer = new DoorLayer(timeline.steps, (i) => timeline.restingPieces(i), DEFS, doorLeavesOf, start);
  return { timeline, layer };
}

/** The timeline's meshes holding door `id`'s closed leaves. */
function doorMeshes(timeline: Timeline, id: string): InstancedMesh[] {
  return timeline.steps.flatMap((s) => s.meshes.filter((m) => Array.from({ length: m.instanceMatrix.count }, (_, i) => timeline.tagOf(m, i)).some((t) => t?.id === id)));
}

/** Every drawn stand-in instance of door `id`: its mesh, its matrix and the world box of its geometry there. */
function drawn(layer: DoorLayer, id: string): { mesh: InstancedMesh; matrix: Matrix4; box: Box3 }[] {
  return layer.meshes.flatMap((mesh) =>
    Array.from({ length: mesh.count }, (_, i) => i)
      .filter((i) => layer.tagOf(mesh, i)?.id === id)
      .map((i) => {
        const matrix = new Matrix4().fromArray(mesh.instanceMatrix.array, i * 16);
        if (mesh.geometry.boundingBox === null) mesh.geometry.computeBoundingBox();
        return { mesh, matrix, box: (mesh.geometry.boundingBox ?? new Box3()).clone().applyMatrix4(matrix) };
      }),
  );
}

const facts = (layer: DoorLayer, id: string): ReturnType<DoorLayer['facts']>[number] | undefined => layer.facts().find((d) => d.id === id);

describe('the door layer', () => {
  it('admits a stream from either direction, then closes only the doors the crowd opened', () => {
    const { layer } = fixture();
    layer.sync(0);
    expect(layer.attend('shut', 1)).toBe(false);
    expect(layer.attend('nowhere', 1)).toBe(false);
    for (const way of [-1, 1]) {
      expect(layer.attend('front', way)).toBe(true);
      layer.sync(SWING_SECONDS);
      expect(facts(layer, 'front')?.angle).toBe(way * 90);
      expect(layer.attend('front', -way)).toBe(false);
      expect(layer.attend('front', 0)).toBe(true);
      layer.sync(SWING_SECONDS);
      expect(facts(layer, 'front')?.state).toBe('closed');
      expect(layer.attend('front', 0)).toBe(false);
    }
    layer.use('front', null);
    layer.sync(SWING_SECONDS);
    expect(layer.attend('front', 1)).toBe(false);
    expect(layer.attend('front', 0)).toBe(false);
    expect(facts(layer, 'front')?.state).toBe('open');
  });

  it('leaves a door the walker has taken over and swung back open', () => {
    const { layer } = fixture();
    layer.sync(0);
    layer.attend('front', 1);
    layer.sync(SWING_SECONDS);
    layer.use('front', null);
    layer.sync(SWING_SECONDS / 3);
    layer.use('front', null);
    expect(layer.attend('front', 0)).toBe(false);
    layer.sync(SWING_SECONDS);
    expect(facts(layer, 'front')?.state).toBe('open');
  });

  it('hides a door’s closed leaves by their layer mask only and draws each leaf at the piece’s matrix times its turn about its hinge', () => {
    const { timeline, layer } = fixture();
    const front = doorMeshes(timeline, 'front');
    expect(front.map((m) => m.material)).toEqual([bronze, glass]);
    layer.sync(0);
    expect(front.map((m) => m.layers.mask), 'the closed leaves are on no layer').toEqual([0, 0]);
    expect(doorMeshes(timeline, 'shut').map((m) => m.layers.mask), 'a locked door is never hidden').toEqual([1]);
    expect(front.every((m) => m.visible && m.count === m.instanceMatrix.count), 'the timeline still shows them as it would').toBe(true);
    // Four stand-ins: each leaf's metal and glass, shared by both doors that open; none for the locked one.
    expect(layer.meshes.map((m) => [m.material, m.count])).toEqual([[bronze, 2], [bronze, 2], [glass, 2], [glass, 2]]);
    // Closed, every leaf stands where the closed piece does.
    for (const d of drawn(layer, 'front')) expect(d.matrix.equals(new Matrix4()), 'closed: the piece’s own matrix').toBe(true);
    // Opened from in front, a full swing later: each leaf a quarter turn into the back, against its jamb.
    expect(layer.use('front', new Vector3(0, 1.6, 3))).toBe(true);
    layer.sync(SWING_SECONDS);
    expect(facts(layer, 'front')).toEqual({ id: 'front', state: 'open', angle: 90, locked: false });
    const leaves = drawn(layer, 'front');
    expect(leaves).toHaveLength(4);
    // Each leaf turns about its hinge-side edge on its back face, 4 mm in from its jamb: the left at X −W + 0.004, the right at W − 0.004.
    const EDGE = W - 0.004;
    const REACH = W - 0.008;
    for (const { mesh, box: b } of leaves) {
      expect(b.max.z, 'behind the leaves’ closed place').toBeLessThanOrEqual(ZC - T / 2 + 1e-6);
      if (mesh.material === glass) {
        // A pane, a stile in from the leaf's edges, in the leaf's mid-plane: across the opening half a thickness in from the hinge edge.
        expect(b.min.z).toBeCloseTo(ZC - T / 2 - REACH + GLAZED.bar, 6);
        expect(Math.min(Math.abs(b.min.x + EDGE - T / 2), Math.abs(b.max.x - EDGE + T / 2)), 'half a thickness in from its hinge edge').toBeLessThan(1e-6);
        continue;
      }
      expect(b.min.z, 'a leaf’s width back').toBeCloseTo(ZC - T / 2 - REACH, 6);
      const nearJamb = Math.min(Math.abs(b.min.x + EDGE), Math.abs(b.max.x - EDGE));
      expect(nearJamb, 'its hinge edge where it hung, 4 mm off the jamb').toBeLessThan(1e-6);
      expect(b.max.x - b.min.x, 'edge on, a thickness wide').toBeLessThanOrEqual(T + 1e-6);
    }
    // The matrix itself, worked out apart: the left leaf turns about +Y through (−W + 0.004, 0, ZC − T/2), the right about −Y through (W − 0.004, 0, ZC − T/2).
    const turnAbout = (x: number, sign: number): Matrix4 => new Matrix4().makeTranslation(x, 0, ZC - T / 2).multiply(new Matrix4().makeRotationY(sign * QUARTER)).multiply(new Matrix4().makeTranslation(-x, 0, -(ZC - T / 2)));
    const expected = [turnAbout(-EDGE, 1), turnAbout(EDGE, -1)];
    for (const { matrix } of leaves) expect(expected.some((m) => m.elements.every((e, k) => Math.abs(e - (matrix.elements[k] ?? Number.NaN)) < 1e-6)), 'a leaf’s matrix is its hinge edge’s quarter turn, in float32').toBe(true);
    // The side door, turned to face −X, opens the same way in its own frame.
    expect(layer.use('side', new Vector3(6, 1.6, 0)), 'from in front of it, at −X').toBe(true);
    layer.sync(SWING_SECONDS);
    expect(Math.min(...drawn(layer, 'side').map(({ box: b }) => b.min.x)), 'into its back, +X of its front, from its back face’s line').toBeCloseTo(10 - ZC + T / 2, 5);
  });

  it('shows the same quarter turn at 30, 60 and 120 Hz, pauses without advancing and recovers after reversal', () => {
    for (const hz of [30, 60, 120]) {
      const { layer } = fixture();
      const from = new Vector3(0, 1.6, 2);
      layer.sync(0);
      layer.use('front', from);
      // 0.7 seconds is exactly 21, 42 and 84 frames at these frequencies.
      const frames = Math.round(.7 * hz);
      for (let i = 1; i <= frames; i++) {
        layer.sync(1 / hz);
        const expected = 90 * ease(i / frames);
        expect(facts(layer, 'front')?.angle).toBeCloseTo(expected, 8);
        layer.sync(0);
        expect(facts(layer, 'front')?.angle).toBeCloseTo(expected, 8);
      }
      layer.sync(1 / hz);
      expect(facts(layer, 'front')?.state).toBe('open');
      layer.use('front', from);
      layer.sync(.35);
      expect(facts(layer, 'front')?.angle).toBeCloseTo(45, 8);
      layer.use('front', from);
      layer.sync(.7);
      expect(facts(layer, 'front')).toMatchObject({ state: 'open', angle: 90 });
      expect(facts(layer, 'shut')?.angle).toBe(0);
    }
  });

  it('opens away from the walker, eased over SWING_SECONDS, and closes or turns back from where it stands', () => {
    const { layer } = fixture();
    layer.sync(0);
    expect(layer.prompt('front')).toBe('E Open');
    expect(layer.use('front', new Vector3(0, 1.6, -2)), 'from behind').toBe(true);
    expect(layer.prompt('front')).toBe('E Close');
    layer.sync(SWING_SECONDS / 2);
    expect(facts(layer, 'front')?.state).toBe('opening');
    expect(facts(layer, 'front')?.angle, 'half the time, half the turn (eased), toward the front').toBeCloseTo(-90 * ease(0.5), 9);
    layer.sync(SWING_SECONDS / 4);
    expect(facts(layer, 'front')?.angle).toBeCloseTo(-90 * ease(0.75), 9);
    // Turned back mid-swing: closing from where it stands, over the part of SWING_SECONDS that turn takes.
    expect(layer.use('front', new Vector3(0, 1.6, -2))).toBe(true);
    expect(layer.prompt('front')).toBe('E Open');
    const from = facts(layer, 'front')?.angle ?? 0;
    layer.sync((SWING_SECONDS * Math.abs(from)) / 90 / 2);
    expect(facts(layer, 'front')?.state).toBe('closing');
    expect(facts(layer, 'front')?.angle).toBeCloseTo(from * (1 - ease(0.5)), 9);
    layer.sync(SWING_SECONDS);
    expect(facts(layer, 'front')).toMatchObject({ state: 'closed', angle: 0 });
    for (const d of drawn(layer, 'front')) expect(d.matrix.equals(new Matrix4())).toBe(true);
    // From in front it opens into the back.
    layer.use('front', new Vector3(0.3, 1.6, 4));
    layer.sync(SWING_SECONDS);
    expect(facts(layer, 'front')?.angle).toBe(90);
    // Nothing moves without a swing under way.
    expect(layer.sync(1)).toBe('none');
  });

  it('reports each door as its meshes draw it, read back from the stand-ins’ matrices, not from its state (review 8, F32)', () => {
    const { layer } = fixture();
    const angleOf = (id: string): number | null | undefined => layer.drawn().find((d) => d.id === id)?.angle;
    expect(angleOf('front'), 'closed: its stand-ins at 0°').toBeCloseTo(0, 4);
    expect(angleOf('shut'), 'locked: its own closed leaves').toBeNull();
    layer.use('front', new Vector3(0, 1.6, 4));
    expect(facts(layer, 'front')?.state, 'asked to open').toBe('opening');
    expect(angleOf('front'), 'but not yet drawn turned').toBeCloseTo(0, 4);
    layer.sync(SWING_SECONDS / 2);
    expect(angleOf('front'), 'mid-swing, the angle the stand-ins’ matrices hold').toBeCloseTo(facts(layer, 'front')?.angle ?? Number.NaN, 3);
    layer.sync(SWING_SECONDS);
    expect(angleOf('front')).toBeCloseTo(90, 3);
    // Matrices written past the layer are what is drawn, and what is reported: the front door's slots put back at its closed matrix (the identity) by hand.
    for (const mesh of layer.meshes) for (let i = 0; i < mesh.count; i += 1) if (layer.tagOf(mesh, i)?.id === 'front') mesh.instanceMatrix.array.set(new Matrix4().elements, i * 16);
    expect(angleOf('front'), 'its stand-ins’ slots put back closed').toBeCloseTo(0, 4);
    expect(facts(layer, 'front')?.angle, 'while the door’s state still says open').toBe(90);
  });

  it('heads open into the building at load with doors=open, there at once with an instant sync, as the page’s first sync is, or over a swing with time, and never opens a locked door', () => {
    const { layer } = fixture('open');
    expect(facts(layer, 'front'), 'at load, before any sync: heading open').toMatchObject({ state: 'opening', angle: 0 });
    expect(layer.sync(0.1), 'the fixture’s bronze casts: the shadows too').toBe('shadows');
    expect(facts(layer, 'front')?.state, 'swinging open').toBe('opening');
    layer.sync(SWING_SECONDS);
    expect(facts(layer, 'front'), 'with no walker, into the back').toMatchObject({ state: 'open', angle: 90 });
    const shot = fixture('open');
    shot.layer.sync(0, true);
    expect(shot.layer.facts().map((d) => [d.id, d.state, d.angle])).toEqual([['front', 'open', 90], ['side', 'open', 90], ['shut', 'closed', 0]]);
    expect(shot.layer.sync(0, true), 'standing, nothing left to change').toBe('none');
    // Closed at load: nothing to change, and every door that opens is drawn by its stand-ins, the timeline's leaves hidden.
    const closed = fixture();
    expect(closed.layer.sync(0, true)).toBe('none');
    expect(closed.layer.facts().map((d) => d.state)).toEqual(['closed', 'closed', 'closed']);
    expect(doorMeshes(closed.timeline, 'front').map((m) => m.layers.mask)).toEqual([0, 0]);
    // Locked: no prompt but Locked, no use, no stand-in, its piece never hidden, whatever the query.
    expect(shot.layer.prompt('shut')).toBe('Locked');
    expect(shot.layer.use('shut', new Vector3(-10, 1.6, 3))).toBe(false);
    expect(shot.layer.use('nowhere', new Vector3())).toBe(false);
    expect(shot.layer.prompt('nowhere')).toBeNull();
    expect(facts(shot.layer, 'shut')).toEqual({ id: 'shut', state: 'closed', angle: 0, locked: true });
    expect(doorMeshes(shot.timeline, 'shut').map((m) => m.layers.mask)).toEqual([1]);
  });

  it('leaves the timeline’s meshes byte for byte as a timeline’s without the layer, with doors used and swung in between (review 0, F1)', () => {
    const { timeline, layer } = fixture();
    const alone = new Timeline(STEPS);
    const rand = random(29);
    const ids = ['front', 'side', 'shut'];
    for (let k = 0; k < 60; k += 1) {
      layer.sync(rand() * 0.5, rand() < 0.1);
      if (rand() < 0.5) layer.use(ids[Math.floor(rand() * 3)] ?? 'front', new Vector3(rand() * 4 - 2, 1.6, rand() * 8 - 4));
      layer.sync(rand() * 0.3);
      expect(firstDifference(snapshot(timeline), snapshot(alone)), `after ${String(k)} steps`).toBeNull();
    }
  });

  it('shares the closed leaves’ materials, so the section cut clips the stand-ins alike, and holds bounds over every pose of its leaves', () => {
    const { timeline, layer } = fixture();
    const cut = new SectionCut();
    cut.attach(timeline.materials);
    cut.set(true, 1.5);
    for (const mesh of layer.meshes) {
      const material = mesh.material as Material;
      expect(timeline.materials.has(material), 'a timeline material').toBe(true);
      expect(material.clippingPlanes?.[0]).toBe(cut.plane);
    }
    layer.sync(0);
    for (const mesh of layer.meshes) {
      const sphere = mesh.boundingSphere;
      if (sphere === null || mesh.geometry.boundingBox === null) throw new Error('A stand-in has no bounds.');
      const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => {
        const b = mesh.geometry.boundingBox ?? new Box3();
        return new Vector3((c & 1) !== 0 ? b.max.x : b.min.x, (c & 2) !== 0 ? b.max.y : b.min.y, (c & 4) !== 0 ? b.max.z : b.min.z);
      });
      for (const [base, leaves] of [[new Matrix4(), doorLeavesOf(glazed.leaf)], [SIDE, doorLeavesOf(glazed.leaf)]] as const) {
        for (const part of leaves ?? []) {
          if (part.geometry !== mesh.geometry && doorLeavesOf(glazed.leafGlass ?? glazed.leaf)?.every((p) => p.geometry !== mesh.geometry)) continue;
          for (let a = -QUARTER; a <= QUARTER + 1e-9; a += QUARTER / 6) {
            const m = base.clone().multiply(hingeTurn(new Vector3(...(a < 0 ? part.hinge.front : part.hinge.back)), new Vector3(...part.hinge.axis), a));
            for (const c of corners) expect(sphere.distanceToPoint(c.clone().applyMatrix4(m)), `a corner at ${a.toFixed(2)} rad`).toBeLessThanOrEqual(1e-9);
          }
        }
      }
    }
  });

  it('keeps the projecting pulls pickable without masking the fixed jamb at an angle', () => {
    const d = entranceDoor();
    const m = new Matrix4().makeTranslation(0, MAIN, ENTRANCE_DOOR_Z);
    const timeline = new Timeline([step('entrance', (kit) => {
      kit.add(d.frame, bronze, m);
      kit.addTagged(d.leaf, bronze, m, tag('middle'));
      if (d.leafGlass) kit.addTagged(d.leafGlass, glass, m, tag('middle'));
    })]);
    const layer = new DoorLayer(timeline.steps, (i) => timeline.restingPieces(i), [{ id: 'middle', locked: false }], doorLeavesOf, 'closed');
    const picker = new ModelPicker(timeline.steps.flatMap(s => s.meshes), new GeometryBvhs(), -1, { enabled: false, height: 0 }, new Layers(), (mesh, i) => timeline.tagOf(mesh, i));
    layer.registerWith(picker);
    const shoot = (x: number, y: number, z: number) => {
      const eye = new Vector3(0, 5.71, -1.10);
      const ray = new Ray(eye, new Vector3(x, y, z).sub(eye).normalize());
      return picker.hit(ray, { accept: t => t?.kind === 'door', throughTransparent: true });
    };
    for (const sign of [-1, 1]) {
      expect(shoot(sign * .70, 5.71, ENTRANCE_DOOR_Z)).toBeNull();
      const pull = shoot(sign * .049, MAIN + 1.03, ENTRANCE_DOOR_Z + .043);
      expect(pull?.tag?.id).toBe('middle');
      expect(pull?.distance).toBeLessThan(.78);
    }
    expect(shoot(0, 5.71, ENTRANCE_DOOR_Z)?.tag?.id).toBe('middle');
  });

  it('stands a closed door’s doorway for the hit query alone, over its leaves and the gaps round them, which the zoom passes, and takes it away while the door opens (review 17, F46; review 18, F50)', () => {
    const { timeline, layer } = fixture();
    const [doorway, ...others] = layer.doorwayMeshes;
    if (doorway === undefined || others.length > 0) throw new Error('The layer has no doorway mesh, or more than one.');
    const picker = new ModelPicker(timeline.steps.flatMap((s) => s.meshes), new GeometryBvhs(), -1, { enabled: false, height: 0 }, new Layers(), (mesh, i) => timeline.tagOf(mesh, i));
    layer.registerWith(picker);
    const doorQuery = { accept: (t: PieceTag | null): boolean => t?.kind === 'door', throughTransparent: true };
    /** Along −Z at height 1.5 m from 3 m out at X `x`: the door the hit query meets, how far, and how far the zoom goes. */
    const meets = (x: number): [string | null, number | null, number | null] => {
      const ray = new Ray(new Vector3(x, 1.5, 3), new Vector3(0, 0, -1));
      const hit = picker.hit(ray, doorQuery);
      return [hit?.tag?.id ?? null, hit?.distance ?? null, picker.distance(ray)];
    };
    // The front door's leaves meet 8 mm apart at X 0 and keep 4 mm off its jambs (X ±W): rays there pass between them.
    const gaps = [0, W - 0.002, -10];
    expect(doorway.parent, 'in no scene: no camera draws it').toBeNull();
    expect(layer.root.children).not.toContain(doorway);
    expect(layer.meshes, 'nor is it a stand-in, for the cap pass').not.toContain(doorway);
    // Closed: the meeting line and a jamb's gap meet the doorway in the hit query at the leaves' front face, and so does the locked door's meeting line at
    // X −10; the zoom passes the seam where nothing is drawn, to the wall 3 m behind the front door and to open sky behind the locked one (red with the
    // doorways in both queries, as at 1f3d7c9: the zoom stopped at the box; review 18, F50).
    const faceZ = (g: typeof glazed): number => {
      if (g.leaf.boundingBox === null) g.leaf.computeBoundingBox();
      return g.leaf.boundingBox?.max.z ?? Number.NaN;
    };
    for (const x of gaps) {
      const shut = x === -10;
      expect(meets(x), `closed, at X ${String(x)}`).toEqual([shut ? 'shut' : 'front', expect.closeTo(3 - faceZ(shut ? panelled : glazed), 6), shut ? null : expect.closeTo(3 + 3 - 0.1, 6)]);
    }
    // A frame's face beside the jamb stops both, as before: the doorway covers the opening, not the frame.
    expect(meets(W + 0.01)).toEqual([null, null, expect.closeTo(3, 6)]);
    // Opening, it goes at the first turn of the leaves: the eye looks through the doorway a door opened. Closed again, it is back.
    layer.use('front', new Vector3(0, 1.6, 3));
    layer.sync(SWING_SECONDS / 20);
    expect(facts(layer, 'front')?.state).toBe('opening');
    expect(meets(0), 'opening').toEqual([null, null, expect.closeTo(3 + 3 - 0.1, 6)]);
    layer.sync(SWING_SECONDS);
    expect(meets(0), 'open').toEqual([null, null, expect.closeTo(3 + 3 - 0.1, 6)]);
    expect(meets(-10)[0], 'the locked door’s stands').toBe('shut');
    layer.use('front', new Vector3(0, 1.6, 3));
    layer.sync(SWING_SECONDS);
    expect(meets(0)[0], 'closed again').toBe('front');
  });

  it('is met by the zoom’s pick and the hit query where its leaves stand, not where they stood, and capped where the cut passes through them, open or part open (review 0, F3)', () => {
    const { timeline, layer } = fixture();
    layer.sync(0);
    const meshes = [...timeline.steps.flatMap((s) => s.meshes), ...layer.meshes];
    const cut = { enabled: false, height: 0 };
    const picker = new ModelPicker(meshes, new GeometryBvhs(), -1, cut, new Layers(), (mesh, i) => timeline.tagOf(mesh, i) ?? layer.tagOf(mesh, i));
    const through = new Ray(new Vector3(-0.45, 1.5, 3), new Vector3(0, 0, -1));
    const doorQuery = { accept: (t: PieceTag | null): boolean => t?.kind === 'door', throughTransparent: true };
    // Closed: the ray meets the leaf (its glass, tagged) in the leaves' plane.
    expect(picker.distance(through)).toBeCloseTo(3 - ZC, 1);
    expect(picker.hit(through, doorQuery)?.tag).toEqual(tag('front'));
    // Open into the back: the zoom passes the doorway to the wall behind it, and the hit query finds no door there.
    layer.use('front', new Vector3(0, 1.6, 3));
    layer.sync(SWING_SECONDS);
    expect(picker.distance(through), 'through the opening the leaves left').toBeCloseTo(3 + 3 - 0.1, 6);
    expect(picker.hit(through, doorQuery)).toBeNull();
    // A ray across the opening, behind the frame, meets the left leaf where it now stands: its pane, across the ray half a thickness in from its hinge
    // edge (4 mm off the jamb), between two bars; a little lower, its bar, 0.4 of a thickness nearer.
    const across = new Ray(new Vector3(0, 1.5, ZC - 0.4), new Vector3(-1, 0, 0));
    const hit = picker.hit(across, doorQuery);
    expect(hit?.tag).toEqual(tag('front'));
    expect(hit?.distance, 'at the pane, in the leaf’s mid-plane').toBeCloseTo(W - 0.004 - T / 2, 6);
    expect(picker.distance(across), 'and the zoom stops there').toBeCloseTo(W - 0.004 - T / 2, 6);
    const [foot, head] = [GLAZED.frame + 0.004, GLAZED.height - GLAZED.frame - 0.004];
    const bar = foot + GLAZED.bar + (head - foot - 2 * GLAZED.bar) / 3;
    const onBar = new Ray(new Vector3(0, bar, ZC - 0.4), new Vector3(-1, 0, 0));
    expect(picker.hit(onBar, doorQuery)?.distance, 'its bar, 0.4 of a thickness each side of the pane').toBeCloseTo(W - 0.004 - T / 2 - 0.4 * T, 6);
    // The cap pass: with the cut through the doors, it draws the leaves the plane passes through, open and part open, and never the hidden closed ones.
    const capped = meshes.filter((m) => cappedBySection(m.material as Material));
    const pass = new CapPass(capped, new MeshStandardMaterial());
    const capOf = (mesh: InstancedMesh): InstancedMesh | undefined => pass.scene.children.find((c) => c.name === `cap:${mesh.name}`) as InstancedMesh | undefined;
    for (const angle of [90, 45]) {
      if (angle === 45) {
        layer.use('front', new Vector3(0, 1.6, 3));
        layer.sync(SWING_SECONDS / 2);
      }
      const open = facts(layer, 'front')?.angle ?? 0;
      expect(open, `${String(angle)}°: open or part open`).toBeGreaterThan(20);
      pass.update(1.5);
      const metal = layer.meshes.filter((m) => m.material === bronze);
      const proxied = metal.reduce((n, m) => n + (capOf(m)?.count ?? 0), 0);
      expect(proxied, `${open.toFixed(1)}°: both doors’ leaves, the cut through each`).toBe(4);
      for (const hidden of doorMeshes(timeline, 'front')) {
        const proxy = capOf(hidden);
        if (proxy === undefined) continue;
        expect(proxy.layers.mask, 'the hidden closed leaves’ caps are hidden with them').toBe(0);
      }
    }
  });

  it('fails on a door piece that is no door unit’s closed leaves, a door the layer does not know, a door in two steps and a piece with no resting matrix, naming each', () => {
    const odd = new Timeline([step('odd', (kit) => { kit.addTagged(cube, stone, new Matrix4(), tag('front')); })]);
    expect(() => new DoorLayer(odd.steps, (i) => odd.restingPieces(i), DEFS, doorLeavesOf)).toThrow(/Door "front": its piece in step "odd" \(mesh odd#0\) is not a door unit's closed leaves/);
    const stranger = new Timeline([step('strange', (kit) => { kit.addTagged(glazed.leaf, bronze, new Matrix4(), tag('back')); })]);
    expect(() => new DoorLayer(stranger.steps, (i) => stranger.restingPieces(i), DEFS, doorLeavesOf)).toThrow(/Door "back" in step "strange" is no door the layer knows; add it to src\/model\/doors.ts/);
    const twice = new Timeline([step('one', (kit) => { kit.addTagged(glazed.leaf, bronze, new Matrix4(), tag('front')); }), step('two', (kit) => { kit.addTagged(glazed.leaf, bronze, SIDE, tag('front')); })]);
    expect(() => new DoorLayer(twice.steps, (i) => twice.restingPieces(i), DEFS, doorLeavesOf)).toThrow(/Door "front" has pieces in steps "one" and "two"/);
    // A door's piece that the resting pieces leave out, a locked door's included: the layer of 0defda0 skipped a locked one in silence, so the walk's door
    // world held none of it and a walker passed through the shut door (review 17, F47).
    const { timeline } = fixture();
    for (const [id, verb] of [['shut', 'hold it shut at in the walk'], ['front', 'turn it from']] as const) {
      const left = timeline.steps[DOORS_STEP]?.tags.findIndex((tags) => tags?.some((t) => t?.id === id) === true) ?? -1;
      const resting = (i: number): ReturnType<Timeline['restingPieces']> => timeline.restingPieces(i).filter((p) => i !== DOORS_STEP || p.mesh !== left);
      expect(() => new DoorLayer(timeline.steps, resting, DEFS, doorLeavesOf)).toThrow(`Door "${id}": its piece in step "doors" (mesh doors#${String(left)}, instance 0) is none of the step's resting pieces, so the layer has no matrix to ${verb}; pass each step's pieces at rest (Timeline.restingPieces) as \`resting\`.`);
    }
  });
});
