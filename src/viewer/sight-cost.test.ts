/**
 * The drawn-cost reading (src/viewer/sight-view.ts `drawnCost`; docs/design/spec.md, Page: Sight distance) on the fixture of ./sight-testing.ts.
 * - It counts the meshes and triangles drawn for a walking eye, those with a sight distance apart from the rest, as worked out by hand: an indexed
 *   box, one of 48 triangles, one without an index and a mesh of two pieces, whose total is the timeline's own count.
 * - It is what the filter leaves on the camera's layer, at the hand's eyes and at 400 seeded random ones.
 * - It reads and writes no mask, answering for the eye it is given whatever the filter did last, and refuses what the filter refuses.
 * src/model/sight.test.ts takes the reading over the finished model. Red proofs: docs/learning/gate-proofs.md, under this file's name.
 * Bound: the reading counts by the sight filter's layer masks alone, as its own header says: no frustum, no floor view, no door layer.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { random } from '../build/testing.js';
import { Timeline } from '../build/timeline.js';
import { allMeshes, box, court, detailed, EYES, masked, step } from './sight-testing.js';
import { drawnCost } from './sight-view.js';

/** The triangles each mesh with a sight distance draws, by hand: 12 a box, the stander's faces cut in four, the pair two boxes. */
const TRIANGLES: Readonly<Record<string, number>> = { 'rider/steel': 12, 'stander/steel': 48, 'pair/steel': 24, 'cameo/gilt': 12, 'helm/steel': 12 };
/** The three stone meshes, a box each. */
const REST = { meshes: 3, triangles: 36 };

/** What the reading is to say is drawn of the meshes with a sight distance when those named `hidden` are not. */
function drawnBut(hidden: readonly string[]): { meshes: number; triangles: number } {
  const drawn = Object.keys(TRIANGLES).filter((name) => !hidden.includes(name));
  return { meshes: drawn.length, triangles: drawn.reduce((sum, name) => sum + (TRIANGLES[name] ?? 0), 0) };
}

describe('the drawn-cost reading', () => {
  it('counts the meshes and triangles drawn for a walking eye, those with a sight distance apart from the rest, as worked out by hand', () => {
    const { timeline } = court();
    // The hand's table against the engine's own count: the eight meshes' triangles, every instance counted.
    expect(timeline.stats()).toMatchObject({ meshes: 5 + REST.meshes, triangles: 108 + REST.triangles });
    for (const { name, eye, hidden } of EYES) expect(drawnCost(timeline.steps, eye), name).toEqual({ sight: drawnBut(hidden), rest: REST });
    expect(drawnCost(timeline.steps, new Vector3(0, 1, 0)), 'in the middle of the court: the pair and the cameo').toEqual({ sight: { meshes: 2, triangles: 36 }, rest: REST });
    expect(drawnCost(timeline.steps, new Vector3(40, 1.2, 0.2)), 'inside the stander').toEqual({ sight: { meshes: 1, triangles: 48 }, rest: REST });
    expect(drawnCost(timeline.steps, new Vector3(-50, 1.6, 15)), 'under the helm, which has no index').toEqual({ sight: { meshes: 1, triangles: 12 }, rest: REST });
    expect(drawnCost(timeline.steps, new Vector3(500, 1, 500)), 'far from everything').toEqual({ sight: { meshes: 0, triangles: 0 }, rest: REST });
  });

  it('is what the filter leaves on the camera’s layer, at 400 seeded random eyes', () => {
    const { timeline, view } = court();
    const rand = random(3535);
    const problems: string[] = [];
    const seen = new Set<number>();
    for (let k = 0; k < 400; k += 1) {
      // Up to 8 m across and along and 2 m up or down from one of the hand's eyes in turn, so that the eyes are in sight of none, one and two meshes.
      const base = EYES[k % EYES.length]?.eye ?? new Vector3();
      const eye = new Vector3(base.x + rand() * 16 - 8, base.y + rand() * 4 - 2, base.z + rand() * 16 - 8);
      view.apply(eye);
      const left = allMeshes(timeline).filter((m) => m.layers.mask === 1);
      const owned = left.filter((m) => view.meshes.includes(m));
      const want = { sight: drawnBut(masked(timeline)), rest: REST };
      const cost = drawnCost(timeline.steps, eye);
      seen.add(cost.sight.meshes);
      if (JSON.stringify(cost) !== JSON.stringify(want) || owned.length !== cost.sight.meshes || left.length !== cost.sight.meshes + cost.rest.meshes) {
        problems.push(`eye ${eye.toArray().map((v) => v.toFixed(2)).join(', ')}: reads ${JSON.stringify(cost)}, and the filter leaves ${JSON.stringify(want)}`);
      }
    }
    expect(problems.slice(0, 5)).toEqual([]);
    // Some eyes were in sight of none of the meshes, some of one and some of two, the most the court allows: no one answer was the only one compared.
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });

  it('reads and writes no mask: it answers for the eye it is given whatever the filter did last', () => {
    const { timeline, view } = court();
    const middle = new Vector3(0, 1, 0);
    const far = new Vector3(500, 1, 500);
    // The orbit view shows all, and the reading for a far walking eye still counts none of them.
    expect(drawnCost(timeline.steps, far).sight).toEqual({ meshes: 0, triangles: 0 });
    expect(masked(timeline), 'masks after a reading').toEqual([]);
    // The filter hides all for the far eye, and the reading for the middle of the court still counts two.
    view.apply(far);
    const hidden = masked(timeline);
    expect(hidden).toHaveLength(5);
    expect(drawnCost(timeline.steps, middle).sight).toEqual({ meshes: 2, triangles: 36 });
    expect(masked(timeline), 'masks after a reading').toEqual(hidden);
  });

  it('refuses an eye that is not a place, and a material the filter refuses', () => {
    const { timeline } = court();
    expect(() => drawnCost(timeline.steps, new Vector3(0, Number.NaN, 0))).toThrow('drawnCost: the eye (0, NaN, 0) is not a place in finite metres');
    const solid = detailed('armour-solid', 60);
    delete solid.userData['solid'];
    const steps = new Timeline([step('guard', [{ geometry: box('object'), material: solid, at: [0, 1, 0] }])]).steps;
    expect(() => drawnCost(steps, new Vector3(0, 1, 0))).toThrow('Material "armour-solid" carries a sight distance (userData.sight, 60 m; step "guard", mesh guard#0) and is solid for the walker');
  });
});
