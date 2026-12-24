/**
 * The sight filter (src/viewer/sight-view.ts; docs/design/spec.md, Page: Sight distance) on the fixture of ./sight-testing.ts, built by the real
 * timeline, without WebGL: five meshes of two materials with a sight distance (20 m and 5 m) among plain ones.
 * - It takes exactly the meshes whose material carries a sight distance, in every step, and writes no mask until it is asked.
 * - Walking, it hides each of them that lies farther from the eye than its sight distance, measured to the mesh's bounds and zero inside them, at
 *   eyes worked out by hand (one at the distance exactly, one 10 cm past it, one oblique to a box, one between the two far pieces of one mesh) and
 *   at 400 seeded random eyes against the boxes worked out from the fixture's own placements; in the orbit view it hides none.
 * - It says whether a mask changed, counts what it hides, leaves every other mesh's mask as another filter set it, and writes nothing else the
 *   timeline built, byte for byte.
 * - `frame`, as the page calls it: the orbit view's masks, kept through the frame that prepares walk mode, then the walker's eye's at each step, kept
 *   again while walk mode is entered at a spawn, and all shown on leaving; walking from the first frame, as capture mode starts, the first masks are
 *   the eye's.
 * - The guards: a material with a sight distance that is solid for the walker, casts shadows, is landscape or is a door leaf's is refused by name,
 *   and so are a flag that is no distance and a mesh without bounds; the same material with the fault taken away is taken.
 * Beside it: ./sight-pick.test.ts, what the filter hides the camera does not meet; ./sight-cost.test.ts, the drawn-cost reading.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 * Bound: what the filter sets (each mesh's layer mask), read here; that the camera then does not draw a masked mesh is three.js's layer test. The
 * page's one call (src/main.ts) is read by no test: no material of the model carries the flag for a browser test to see.
 */
import { MeshStandardMaterial, Vector3 } from 'three';
import type { Material } from 'three';
import { describe, expect, it } from 'vitest';

import { firstDifference, random, snapshot } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import type { PieceTag } from '../build/types.js';
import { WAITING_MASK } from './arrivals.js';
import { allMeshes, box, court, detailed, EYES, GILT_SIGHT, label, masked, STEEL_SIGHT, step } from './sight-testing.js';
import { SightView } from './sight-view.js';
import type { WalkState } from './sight-view.js';

describe('the sight filter', () => {
  it('takes the meshes whose material carries a sight distance, in every step, and writes no mask until it is asked', () => {
    const { timeline, view } = court();
    expect(view.meshes.map(label)).toEqual(['rider/steel', 'stander/steel', 'pair/steel', 'cameo/gilt', 'helm/steel']);
    expect(allMeshes(timeline).map(label), 'the fixture’s meshes').toEqual(['rider/steel', 'rider/stone', 'stander/steel', 'pair/steel', 'cameo/gilt', 'floor/stone', 'helm/steel', 'wall/stone']);
    expect(allMeshes(timeline).map((m) => m.layers.mask), 'masks as built').toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(view.hidden).toBe(0);
  });

  it('draws every mesh in the orbit view, whatever a walking eye hid', () => {
    const { timeline, view } = court();
    const first = view.apply(null);
    expect(masked(timeline), 'in the orbit view from the start').toEqual([]);
    expect(first, 'nothing to change at first').toBe(false);
    view.apply(new Vector3(500, 1, 500));
    expect(masked(timeline), 'from a walking eye far from everything').toEqual(['rider/steel', 'stander/steel', 'pair/steel', 'cameo/gilt', 'helm/steel']);
    expect(view.hidden).toBe(5);
    expect(view.apply(null)).toBe(true);
    expect(masked(timeline), 'in the orbit view').toEqual([]);
    expect(allMeshes(timeline).map((m) => m.layers.mask)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
    expect(view.hidden).toBe(0);
  });

  it('leaves alone a mesh that waits for its program, and takes it once it is there', () => {
    const { timeline, view } = court();
    const waits = view.meshes[1];
    if (waits === undefined) throw new Error('The fixture has five meshes with a sight distance.');
    waits.layers.mask = WAITING_MASK;
    view.apply(new Vector3(500, 1, 500));
    view.apply(null);
    expect(waits.layers.mask).toBe(WAITING_MASK);
    waits.layers.set(0);
    view.apply(new Vector3(500, 1, 500));
    expect(masked(timeline)).toEqual(['rider/steel', 'stander/steel', 'pair/steel', 'cameo/gilt', 'helm/steel']);
  });

  it('walking, hides each mesh farther from the eye than its sight distance, measured to its bounds and zero inside them, and draws the rest', () => {
    const { timeline, view } = court();
    for (const { name, eye, hidden } of EYES) {
      view.apply(eye);
      expect(masked(timeline), name).toEqual(hidden);
      expect(view.hidden, `${name}: the count`).toBe(hidden.length);
    }
  });

  it('hides by the distance from the eye to each mesh’s box at 400 seeded random eyes, saying each time whether a mask changed', () => {
    const { timeline, pieces, view } = court();
    // Each mesh's box from the fixture's own placements, not from the mesh: the union of its pieces' unit boxes.
    const boxes = new Map<string, { min: number[]; max: number[]; sight: number }>();
    for (const p of pieces) {
      const sight = p.material.name === 'steel' ? STEEL_SIGHT : p.material.name === 'gilt' ? GILT_SIGHT : null;
      if (sight === null) continue;
      const name = `${p.geometry.name}/${p.material.name}`;
      const known = boxes.get(name) ?? { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], sight };
      known.min = known.min.map((v, k) => Math.min(v, (p.at[k] ?? 0) - 0.5));
      known.max = known.max.map((v, k) => Math.max(v, (p.at[k] ?? 0) + 0.5));
      boxes.set(name, known);
    }
    const names = [...boxes.keys()];
    expect(names).toEqual(['rider/steel', 'stander/steel', 'pair/steel', 'cameo/gilt', 'helm/steel']);
    const rand = random(35);
    const problems: string[] = [];
    const drawn = new Map(names.map((name) => [name, 0]));
    let before = masked(timeline);
    for (let k = 0; k < 400; k += 1) {
      // Round one mesh in turn, up to 1.2 sight distances from its box on each axis, so that each mesh is in sight of some eyes and out of sight of others.
      const near = boxes.get(names[k % names.length] ?? '');
      if (near === undefined) throw new Error('No box to sample an eye round.');
      const eye = [0, 1, 2].map((a) => (near.min[a] ?? 0) - 1.2 * near.sight + rand() * ((near.max[a] ?? 0) - (near.min[a] ?? 0) + 2.4 * near.sight));
      const want = [...boxes].filter(([, b]) => Math.hypot(...eye.map((v, a) => Math.max((b.min[a] ?? 0) - v, 0, v - (b.max[a] ?? 0)))) > b.sight).map(([name]) => name);
      const changed = view.apply(new Vector3(...eye));
      const now = masked(timeline);
      const at = `eye ${eye.map((v) => v.toFixed(2)).join(', ')}`;
      if (now.join() !== want.join()) problems.push(`${at}: hides ${now.join(' ')}, not ${want.join(' ')}`);
      if (changed !== (now.join() !== before.join())) problems.push(`${at}: says ${changed ? 'a' : 'no'} mask changed, from hiding ${before.join(' ')} to ${now.join(' ')}`);
      if (view.hidden !== now.length) problems.push(`${at}: counts ${String(view.hidden)} hidden of ${String(now.length)}`);
      for (const name of names) if (!now.includes(name)) drawn.set(name, (drawn.get(name) ?? 0) + 1);
      before = now;
    }
    expect(problems.slice(0, 5)).toEqual([]);
    // Every mesh was in sight of some of the eyes and out of sight of others: neither answer was the only one tried.
    for (const name of names) {
      expect(drawn.get(name), `eyes that draw ${name}`).toBeGreaterThan(10);
      expect(400 - (drawn.get(name) ?? 0), `eyes that hide ${name}`).toBeGreaterThan(10);
    }
  });

  it('says whether a mask changed', () => {
    const { view } = court();
    expect(view.apply(new Vector3(0, 1, 0))).toBe(true);
    expect(view.apply(new Vector3(0, 1, 0)), 'the same eye again').toBe(false);
    expect(view.apply(new Vector3(0.3, 1, 0.2)), 'a step that brings nothing into or out of sight').toBe(false);
    expect(view.apply(new Vector3(0, 1, -9.5)), 'a walk that brings the rider into sight').toBe(true);
    expect(view.apply(null)).toBe(true);
    expect(view.apply(null)).toBe(false);
  });

  it('owns no other mesh’s mask and writes nothing else of the timeline: its meshes are byte for byte as before', () => {
    const { timeline, view } = court();
    const before = snapshot(timeline);
    // Another filter's meshes, as the floor view hides landscape and the door layer a door's closed leaves: left as they are.
    const others = allMeshes(timeline).filter((m) => !view.meshes.includes(m));
    expect(others.map(label)).toEqual(['rider/stone', 'floor/stone', 'wall/stone']);
    for (const hide of [false, true]) {
      for (const mesh of others) mesh.layers.mask = hide ? 0 : 1;
      for (const { name, eye } of [...EYES, { name: 'the orbit view', eye: null }]) {
        view.apply(eye);
        expect(others.map((m) => m.layers.mask), name).toEqual(others.map(() => (hide ? 0 : 1)));
        // While it hides, too: every mesh still visible with all its instances at their matrices, hidden by its mask alone.
        expect(firstDifference(snapshot(timeline), before), `timeline state, ${name}`).toBeNull();
        expect(allMeshes(timeline).filter((m) => !m.visible || m.count !== m.instanceMatrix.count).map(label), name).toEqual([]);
      }
    }
  });

  it('refuses an eye that is not a place, hiding nothing for it', () => {
    const { timeline, view } = court();
    expect(() => view.apply(new Vector3(Number.NaN, 1, 0))).toThrow('SightView.apply: the eye (NaN, 1, 0) is not a place in finite metres');
    expect(() => view.apply(new Vector3(0, Number.POSITIVE_INFINITY, 0))).toThrow('is not a place in finite metres');
    expect(masked(timeline)).toEqual([]);
  });
});

describe('the sight filter’s frame, as the page calls it', () => {
  const orbit: WalkState = { active: false, preparing: false };
  const preparing: WalkState = { active: true, preparing: true };
  const walking: WalkState = { active: true, preparing: false };
  const middle = new Vector3(0, 1, 0);
  const south = new Vector3(0, 1, -9.5);
  const between = new Vector3(0, 1, 35);

  it('keeps the orbit view’s masks while walk mode prepares, then sets the walker’s eye’s at each step, and shows all on leaving', () => {
    const { timeline, view } = court();
    /** One frame of the page: whether the filter says a mask changed, and what is hidden when the frame is drawn. */
    const frame = (walk: WalkState, camera: Vector3): { changed: boolean; hidden: string[] } => ({ changed: view.frame(walk, camera), hidden: masked(timeline) });
    // The orbit view, its camera where a walker would see one mesh: all drawn.
    expect(frame(orbit, between), 'the orbit view').toEqual({ changed: false, hidden: [] });
    // F: the frame that says "Preparing walk mode" is drawn from the orbit camera still.
    expect(frame(preparing, between), 'while walk mode prepares').toEqual({ changed: false, hidden: [] });
    // The walker placed in the middle of the court, and a walk south.
    expect(frame(walking, middle), 'the first walking frame').toEqual({ changed: true, hidden: ['rider/steel', 'stander/steel', 'helm/steel'] });
    expect(frame(walking, new Vector3(0, 1, -0.05)), 'a step that changes no mask').toEqual({ changed: false, hidden: ['rider/steel', 'stander/steel', 'helm/steel'] });
    expect(frame(walking, south), 'a walk south').toEqual({ changed: true, hidden: ['stander/steel', 'cameo/gilt', 'helm/steel'] });
    // Walk mode entered again at a spawn: while it prepares, the frame is drawn from the last eye still, with its masks.
    expect(frame(preparing, south), 'while walk mode prepares again').toEqual({ changed: false, hidden: ['stander/steel', 'cameo/gilt', 'helm/steel'] });
    expect(frame(walking, between), 'set down at the spawn').toEqual({ changed: true, hidden: ['rider/steel', 'stander/steel', 'cameo/gilt', 'helm/steel'] });
    // Left: the orbit camera, put at the eye, draws everything, wherever it then moves.
    expect(frame(orbit, between), 'back in the orbit view').toEqual({ changed: true, hidden: [] });
    expect(frame(orbit, middle), 'the orbit camera moved').toEqual({ changed: false, hidden: [] });
  });

  it('sets the eye’s masks in the first frame when walk mode starts already placed, as capture mode starts it', () => {
    const { timeline, view } = court();
    expect({ changed: view.frame(walking, middle), hidden: masked(timeline) }).toEqual({ changed: true, hidden: ['rider/steel', 'stander/steel', 'helm/steel'] });
  });
});

describe('the sight filter’s guards', () => {
  /** A timeline of one piece of `material`, tagged or not. */
  const built = (material: Material, tag?: PieceTag): Timeline => new Timeline([step('guard', [tag === undefined ? { geometry: box('object'), material, at: [0, 1, 0] } : { geometry: box('object'), material, at: [0, 1, 0], tag }])]);
  const lead = (name: string, metres: number): string => `Material "${name}" carries a sight distance (userData.sight, ${String(metres)} m; step "guard", mesh guard#0)`;

  it('takes a material that is walked through, casts no shadow, is cut with the building and is no door’s, an artwork’s included', () => {
    expect(new SightView(built(detailed('armour', 60)).steps).meshes).toHaveLength(1);
    expect(new SightView(built(detailed('armour', 60), { kind: 'artwork', id: '23939' }).steps).meshes).toHaveLength(1);
    expect(new SightView(built(new MeshStandardMaterial({ name: 'stone' })).steps).meshes, 'a material without the flag').toHaveLength(0);
  });

  it('refuses one that is solid for the walker, naming it', () => {
    const material = detailed('armour-solid', 60);
    delete material.userData['solid'];
    expect(() => new SightView(built(material).steps)).toThrow(`${lead('armour-solid', 60)} and is solid for the walker`);
    material.userData['solid'] = false;
    expect(new SightView(built(material).steps).meshes).toHaveLength(1);
  });

  it('refuses one that casts shadows, naming it, and takes a transparent one, which casts none', () => {
    const material = detailed('armour-shadow', 45);
    delete material.userData['castShadow'];
    expect(() => new SightView(built(material).steps)).toThrow(`${lead('armour-shadow', 45)} and casts shadows`);
    material.transparent = true;
    expect(new SightView(built(material).steps).meshes).toHaveLength(1);
  });

  it('refuses one that is landscape, whose masks the floor view owns, naming it', () => {
    const material = detailed('armour-landscape', 60);
    material.userData['sectionCut'] = false;
    expect(() => new SightView(built(material).steps)).toThrow(`${lead('armour-landscape', 60)} and is landscape (userData.sectionCut === false)`);
    delete material.userData['sectionCut'];
    expect(new SightView(built(material).steps).meshes).toHaveLength(1);
  });

  it('refuses one that is a door leaf’s, whose masks the door layer owns, naming it and the door', () => {
    const material = detailed('armour-door', 60);
    expect(() => new SightView(built(material, { kind: 'door', id: 'weston' }).steps)).toThrow(`${lead('armour-door', 60)} and is the material of door "weston"'s leaves`);
  });

  it('refuses a flag that is no distance, naming the material', () => {
    const material = detailed('armour-zero', 60);
    material.userData['sight'] = 0;
    expect(() => new SightView(built(material).steps)).toThrow('Material "armour-zero": a sight distance (userData.sight) of 0 is not a finite number of metres above zero');
  });

  it('refuses a mesh without bounds to measure to', () => {
    const bare = built(detailed('armour-bare', 60));
    const mesh = bare.steps[0]?.meshes[0];
    if (mesh === undefined) throw new Error('The fixture has no mesh.');
    mesh.boundingBox = null;
    expect(() => new SightView(bare.steps)).toThrow(`${lead('armour-bare', 60)}, but the mesh has no bounds`);
  });
});
