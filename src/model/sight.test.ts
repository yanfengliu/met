/**
 * The finished model's sight distances (docs/design/spec.md, Page: Sight distance, and Budgets), by the drawn-cost reading
 * (src/viewer/sight-view.ts `drawnCost`) from the eye at every place a walk starts or is checked at: each walk spawn (src/walk/spawns.ts), both ends
 * of each public route (./hunt/routes.ts, every route the module exports) and each gallery visit's eye (src/viewer/gallery-views.ts).
 * - The page's filter takes the model: no material that carries a sight distance is solid for the walker, casts shadows, is landscape or is a door
 *   leaf's (the guards of src/viewer/sight-view.ts, on the real steps).
 * - The materials that carry a sight distance number exactly `SIGHT_MATERIALS`, so one that arrives fails here until it is counted, and while there
 *   are some, at least one place draws a mesh of theirs, so the checks below are not all of nothing.
 * - From the plaza spawn nothing with a sight distance is drawn: the plaza is where the walking frame budget is tightest.
 * - From no place do the meshes with a sight distance draw 300,000 triangles or more (`MAX_SIGHT_TRIANGLES`).
 * - The reading adds up to the timeline's own count: the meshes without a sight distance are the same from every place, and with none carrying
 *   one they are every mesh and every triangle of `Timeline.stats`.
 * - The detail layer's drawn cost from the same places (Page: Detail layer; src/viewer/detail-near.ts `nearSet`, nothing yet drawn, no cut): from
 *   none over its budget of triangles and calls, and from exactly the places `DETAIL_PLACES` states, with their objects, forms, triangles and calls,
 *   so a new detailed object, or one moved, is seen here.
 * - From the Great Hall's spawn, its north wall keeps two works in gallery 138 out of the detail layer and the worker queue until a cut.
 *   Check the three ways through the wall, a jamb, the joints under the soffit and the view back from the gallery.
 * - The detail layer over the Arms and Armor Court's floor, at every point of a 0.25 m grid over the court's whole plan, the eye 1.6 m over the
 *   paving and again over the parade's platform, nothing yet drawn. Check the tiers, triangle and call budgets with and without the Main floor cut.
 *   Keep the same armour on either side of that choice even where a cut exposes other exhibits. It passes through the lances of 22874 and 35739,
 *   and the far forms stay open. Verify the worst set of armours, that every armour can be approached and that holding still keeps the set drawn.
 * The filter and the reading have their own tests on a fixture that does have such meshes: src/viewer/sight-view.test.ts, sight-cost.test.ts.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 * Bound: the eye stands 1.6 m over each place's floor level as its list gives it, where the walker's settles within centimetres of it; the reading
 * counts by the sight filter's masks alone, with no frustum; and the places are those lists', not every place a walker can reach. The court's grid
 * is the court's plan at two eye heights, its paving's and its platform's, each at every point, where a walker stands at one of them or neither;
 * rank is by distance over outer reach with one additional point for the gallery exhibits. The armours have equal reaches and no gaze penalty.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { SEQUENCE } from '../build/sequence.js';
import { materialName, sightOf } from '../build/sight.js';
import { Timeline } from '../build/timeline.js';
import { visits } from '../viewer/gallery-views.js';
import { galleryScreens } from '../viewer/gallery-screens.js';
import { nearObjectOf } from '../viewer/detail-layer.js';
import { distanceTo, leadOf, NEAR, nearSet } from '../viewer/detail-near.js';
import { floorById } from '../viewer/floors.js';
import type { NearObject, NearSet } from '../viewer/detail-near.js';
import { drawnCost, SightView } from '../viewer/sight-view.js';
import type { DrawnCost } from '../viewer/sight-view.js';
import { DEFAULT_SPAWN, SPAWNS } from '../walk/spawns.js';
import { BODY } from '../walk/walker.js';
import { SOFFIT } from './egypt/dims.js';
import { END_WAYS, HALL_END_WALL_X, HALL_X, MAIN, NAVE_MID_Z } from './hunt/dims.js';
import * as routeModule from './hunt/routes.js';
import type { Route } from './hunt/routes.js';
import { FREYBERG } from './mmw/armor-court.js';
import { LEVEL_1 } from './mmw/dims.js';
import { ARMOR_COURT } from './mmw/wings.js';
import { DETAIL_PLACES } from './sight-places-testing.js';

/**
 * How many materials of the finished model carry a sight distance. None: the Arms and Armor Court's rebuilt armour keeps its far form drawn from
 * everywhere, and its detailed form is the detail layer's (src/model/collection/armour/far.ts). Whoever gives a material one states their number
 * here; until then the checks from the plaza and under the cap hold of nothing.
 */
const SIGHT_MATERIALS: number = 0;
/**
 * The Arms and Armor Court's worst place for the detail layer (see the header): between the front rank's horses both 22874 and 35739 are within
 * 3 m, and their detailed forms together, 254,573 triangles, are over the budget, so the first in rank takes its detailed form and the other its
 * mid form; the most is by the south wall between 22973 and the parade, within 3 m of 22973 and of 22874: the detailed forms of both, with the mid
 * form of 35739.
 */
const COURT_WORST = '22973 near, 22874 near, 35739 mid, 200353 triangles in 3 calls';
/** The court's grid: its spacing in metres, and the eye's two heights, 1.6 m over the paving and over the parade's platform (./mmw/armor-court.ts). */
const COURT_STEP = 0.25;
const COURT_EYES = [LEVEL_1 + 0.03 + BODY.eye, FREYBERG.y + BODY.eye];
/** The Main floor's cut, the court's floor's (src/viewer/floors.ts). */
const MAIN_CUT = floorById('main')?.cut ?? Number.NaN;
/** The most triangles the meshes with a sight distance may draw from one place, exclusive (docs/design/spec.md, Budgets). */
const MAX_SIGHT_TRIANGLES = 300_000;

const timeline = new Timeline(SEQUENCE);
const steps = timeline.steps;
const stats = timeline.stats();

/** Every route ./hunt/routes.ts exports, found by shape so that a route added there is walked here too. */
const isRoute = (value: unknown): value is Route => typeof value === 'object' && value !== null && 'id' in value && 'points' in value && 'startY' in value && 'endY' in value;
const routes: readonly Route[] = Object.values(routeModule).filter(isRoute);

interface Place {
  readonly name: string;
  readonly eye: Vector3;
  readonly forward?: Vector3;
}

const spawnPlaces: Place[] = SPAWNS.map((s) => ({ name: `spawn ${s.id}`, eye: new Vector3(s.feet[0], s.feet[1] + BODY.eye, s.feet[2]) }));
const routePlaces: Place[] = routes.flatMap((r) => {
  const first = r.points[0];
  const last = r.points[r.points.length - 1];
  if (first === undefined || last === undefined) throw new Error(`Route ${r.id} has no points.`);
  return [
    { name: `${r.id} start`, eye: new Vector3(first[0], r.startY + BODY.eye, first[1]) },
    { name: `${r.id} end`, eye: new Vector3(last[0], r.endY + BODY.eye, last[1]) },
  ];
});
// The visit to 153 starts closer to Eirene, but facing the Amazon.
const visitPlaces: Place[] = visits.map(v => {
  const eye = new Vector3(...v.eye);
  return { name: `gallery ${v.number}`, eye, forward: new Vector3(...v.target).sub(eye).normalize() };
});
const places: readonly Place[] = [...spawnPlaces, ...routePlaces, ...visitPlaces];
let read: readonly (Place & { readonly cost: DrawnCost })[] | undefined;
const nearObjects: readonly NearObject[] = timeline.details.map(nearObjectOf);
const names = timeline.details.map((o) => o.tag?.id ?? `form ${JSON.stringify(o.detail.record['id'])}`);
const screened = galleryScreens(timeline);

// The whole court at once. Keep every object whose reach, hold or prefetch distance touches the plan, on any storey.
// All the same objects compete for the budget, in their original order, without a separate scan of the entire museum at every quarter metre.
const local = nearObjects.flatMap((o, index) => {
  const [x0, z0, x1, z1] = ARMOR_COURT;
  const outer = (o.mid ?? o).reach;
  const r = Math.max(outer, outer * NEAR.hold, leadOf(outer));
  if (o.box.max.x < x0 - r || o.box.min.x > x1 + r || o.box.max.z < z0 - r || o.box.min.z > z1 + r) return [];
  return [{ o, index, name: names[index] ?? '' }];
});
const around = local.map(({ o }) => o);
const nearby = local.map(({ name }) => name);
/** A near set's objects and forms, triangles and calls, in words. */
const told = (set: NearSet, labels = names): string => {
  const plural = (n: number, word: string): string => `${String(n)} ${word}${n === 1 ? '' : 's'}`;
  return `${set.wanted.map((index, k) => `${labels[index] ?? ''} ${set.tiers[k] ?? ''}`).join(', ')}, ${String(set.triangles)} triangles in ${plural(set.calls, 'call')}`;
};

/** What the near set `set` for `eye`, nothing drawn, does against the guarantee of the tier rule (see the header), in words; none when it keeps it. */
function tierFaults(eye: { x: number; y: number; z: number }, set: NearSet, cut: number | null): string[] {
  const faults: string[] = [];
  if (set.triangles > NEAR.triangles || set.calls > NEAR.calls) faults.push(`${told(set, nearby)}, over the budget`);
  const tiers = new Map(set.wanted.map((index, k) => [index, set.tiers[k]]));
  // Run the distance check on every uncut candidate without allocating a temporary array per object.
  const within: { o: NearObject; index: number; d: number; rank: number }[] = [];
  around.forEach((o, index) => {
    if (cut !== null && (o.open ? o.box.min.y >= cut : o.box.max.y > cut)) return;
    const outer = (o.mid ?? o).reach, d = distanceTo(o.box, eye);
    if (d > outer || (o.exhibit && cut === null && screened(o.box, eye))) return;
    within.push({ o, index, d, rank: d / outer + (o.exhibit ? 1 : 0) });
  });
  within.sort((a, b) => a.rank - b.rank || a.index - b.index);
  let used = 0;
  let full = false;
  let left = false;
  for (const { o, index, d } of within) {
    const name = nearby[index] ?? '';
    const tier = tiers.get(index);
    if (tier === undefined) {
      // At its far form: only once its mid form, or a nearer object's, did not fit after the forms of the objects nearer still.
      if (!left && used + (o.mid ?? o).triangles <= NEAR.triangles && set.calls + 1 <= NEAR.calls) faults.push(`${name} left at its far form, though its mid form fits`);
      left = true;
      continue;
    }
    if (left) faults.push(`${name} drawn, though a nearer object is left at its far form`);
    const inDetail = o.mid === undefined || d <= o.reach;
    if (tier === 'near' && !inDetail) faults.push(`${name} in its detailed form beyond its reach`);
    if (inDetail && tier === 'mid') {
      // In its mid form within its detailed form's reach: only once the detailed forms of the objects nearer than it, or its own, used up the budget.
      if (!full && used + o.triangles <= NEAR.triangles) faults.push(`${name} in its mid form, though its detailed form fits`);
      full = true;
    }
    if (tier === 'near' && full && o.mid !== undefined) faults.push(`${name} in its detailed form, though a nearer object's did not fit`);
    used += tier === 'near' ? o.triangles : (o.mid ?? o).triangles;
  }
  const ruled = new Set(within.map((e) => e.index));
  for (const index of set.wanted) if (!ruled.has(index)) faults.push(`${nearby[index] ?? ''} drawn beyond its reach`);
  return faults;
}
/** The reading from every place, taken once, by the test that asks first: it refuses a material the filter's guards refuse. */
const costs = (): readonly (Place & { readonly cost: DrawnCost })[] => (read ??= places.map((place) => ({ ...place, cost: drawnCost(steps, place.eye) })));

describe('the finished model’s sight distances', () => {
  it('are read from every walk spawn, both ends of every route and every gallery visit', () => {
    expect(SPAWNS.map((s) => s.id)).toContain(DEFAULT_SPAWN);
    expect(spawnPlaces.length).toBeGreaterThanOrEqual(3);
    // R1 to R9 at least, each once: the module's routes, not a list kept here.
    expect(routes.map((r) => r.id).sort()).toEqual(expect.arrayContaining(['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9']));
    expect(new Set(routes.map((r) => r.id)).size).toBe(routes.length);
    expect(routePlaces).toHaveLength(2 * routes.length);
    // The visits are held to the populated galleries by src/model/galleries/placement.test.ts; here, that there are some.
    expect(visitPlaces.length).toBeGreaterThanOrEqual(100);
    expect(places.filter((p) => ![p.eye.x, p.eye.y, p.eye.z].every(Number.isFinite)).map((p) => p.name)).toEqual([]);
    // Every eye is a place of the model: within the bounds of the site and the building.
    const site = timeline.bounds.clone().expandByScalar(1);
    expect(places.filter((p) => !site.containsPoint(p.eye)).map((p) => p.name)).toEqual([]);
  });

  it('pass the page’s guards: no material with a sight distance is solid, casts shadows, is landscape or is a door leaf’s', () => {
    const view = new SightView(steps);
    const carrying = steps.flatMap((s) => s.meshes).filter((m) => !Array.isArray(m.material) && sightOf(m.material) !== null);
    expect(view.meshes.map((m) => m.name)).toEqual(carrying.map((m) => m.name));
  });

  it(`are carried by exactly ${String(SIGHT_MATERIALS)} materials, and while by any, some place draws a mesh of theirs`, () => {
    const carried = [...timeline.materials].filter((m) => sightOf(m) !== null);
    expect(carried.map(materialName)).toHaveLength(SIGHT_MATERIALS);
    const drawing = costs().filter((c) => c.cost.sight.meshes > 0).map((c) => c.name);
    expect(drawing.length > 0, `places that draw a mesh with a sight distance: ${drawing.slice(0, 5).join(', ') || 'none'}`).toBe(SIGHT_MATERIALS > 0);
  });

  it('draw nothing from the plaza spawn', () => {
    const plaza = costs().find((c) => c.name === `spawn ${DEFAULT_SPAWN}`);
    expect(plaza?.cost.sight).toEqual({ meshes: 0, triangles: 0 });
  });

  it(`draw under ${String(MAX_SIGHT_TRIANGLES)} triangles from every place`, () => {
    const over = costs().filter((c) => !(c.cost.sight.triangles < MAX_SIGHT_TRIANGLES)).map((c) => `${c.name}: ${String(c.cost.sight.triangles)} triangles in ${String(c.cost.sight.meshes)} meshes`);
    expect(over).toEqual([]);
  });

  it(`draw in detail within the detail layer's budget from every place, and from ${String(DETAIL_PLACES.length)} alone`, () => {
    const sets = places.map((p) => ({ name: p.name, set: nearSet(nearObjects, p.eye, new Map(), null, NEAR, p.forward, screened) }));
    expect(sets.filter((s) => s.set.triangles > NEAR.triangles || s.set.calls > NEAR.calls).map((s) => s.name)).toEqual([]);
    expect(sets.filter((s) => s.set.wanted.length > 0).map((s) => `${s.name}: ${told(s.set)}`)).toEqual(DETAIL_PLACES);
  });

  it('leave the two works behind the Great Hall’s north wall out of both detail queues until a cut', () => {
    const eye = spawnPlaces.find((p) => p.name === 'spawn great-hall')?.eye;
    if (!eye) throw new Error('Missing Great Hall spawn.');
    const whole = nearSet(nearObjects, eye, new Map(), null, NEAR, undefined, screened);
    const cut = nearSet(nearObjects, eye, new Map(), MAIN_CUT, NEAR, undefined, screened);
    for (const id of ['552436', '552855']) {
      const index = names.indexOf(id);
      expect(index, id).toBeGreaterThanOrEqual(0);
      expect(cut.wanted, id).toContain(index);
      expect(whole.wanted, id).not.toContain(index);
      expect(whole.ahead.map((step) => step.index), id).not.toContain(index);
    }
  });

  it('let a long orbit look past a north wall clipped by the camera', () => {
    const eye = new Vector3(30.2, 5.4, -25.75);
    const box = nearObjects[names.indexOf('552855')]?.box;
    if (!box) throw new Error('Missing figure in the first Egyptian gallery.');
    expect(screened(box, eye, .08)).toBe(true);
    expect(screened(box, eye, 1.5)).toBe(false); // The wall is 1.4 m away.
  });

  it('keep the Great Hall’s three ways into Egypt clear, including the approach to a jamb', () => {
    const y = MAIN + BODY.eye;
    const covered = (z: number, reverse = false): boolean => {
      const hall = HALL_X - 1, gallery = HALL_END_WALL_X + .5;
      const x = reverse ? hall : gallery;
      const box = { min: { x, y: y - .1, z: z - .1 }, max: { x: x + .1, y: y + .1, z: z + .1 } };
      return screened(box, { x: reverse ? gallery : hall, y, z });
    };
    for (const offset of END_WAYS.at) expect(covered(NAVE_MID_Z + offset)).toBe(false);
    const jamb = NAVE_MID_Z + END_WAYS.at[0] - END_WAYS.half;
    expect(covered(jamb - .4)).toBe(false); // The centre clears the 35 cm margin, the nearer corner does not.
    expect(covered(jamb - .6)).toBe(true);
    expect(covered(jamb - .6, true)).toBe(false);
    expect(covered(SOFFIT.z0)).toBe(false);
    expect(covered(SOFFIT.z1)).toBe(false);
  });

  it(`draw in their forms by the tier rule from every place of the Arms and Armor Court, each within reach of some, the worst ${COURT_WORST}, the same with the Main floor chosen`, () => {
    const [x0, z0, x1, z1] = ARMOR_COURT;
    const inCourt = new Set(timeline.details.filter((o) => o.box.max.x > x0 && o.box.min.x < x1 && o.box.max.z > z0 && o.box.min.z < z1).map((o) => o.index));
    // "Nearer" below is by distance, the near set's order by rank: the same, nothing drawn, only while the court's objects declare mid forms and
    // share their reaches (docs/design/spec.md, Page: Detail layer, The near set).
    const court = [...inCourt].map((index) => ({ name: names[index] ?? '', o: nearObjects[index] }));
    const model = court[0]?.o;
    const unlike = court.filter(({ o }) => o?.mid === undefined || o.reach !== model?.reach || o.mid.reach !== model.mid?.reach);
    expect(unlike.map(({ name, o }) => `${name}: ${String(o?.reach)} m, mid ${String(o?.mid?.reach ?? 'none')}`), `the court’s objects with no mid form or reaches unlike ${court[0]?.name ?? ''}’s`).toEqual([]);
    // The Main floor's cut passes through a court object, so the check under it is not of nothing.
    const crossed = timeline.details.filter((o) => inCourt.has(o.index) && o.box.min.y < MAIN_CUT && o.box.max.y > MAIN_CUT).map((o) => names[o.index]);
    expect(crossed, 'the court’s objects the Main floor’s cut passes through').toEqual(['22874', '35739']);
    const courtSet = (set: NearSet): NearSet => {
      const wanted: number[] = [];
      const tiers: NearSet['tiers'][number][] = [];
      let triangles = 0;
      set.wanted.forEach((i, k) => {
        const hit = local[i], tier = set.tiers[k];
        if (hit === undefined || !inCourt.has(hit.index) || tier === undefined) return;
        wanted.push(hit.index);
        tiers.push(tier);
        triangles += (tier === 'near' ? hit.o : hit.o.mid ?? hit.o).triangles;
      });
      return { wanted, tiers, triangles, calls: wanted.length, ahead: [] };
    };
    const courtObjects = local.filter(({ index }) => inCourt.has(index));
    const reached = new Set<number>();
    const faults: string[] = [];
    let worst: NearSet | null = null;
    for (let i = 0; x0 + i * COURT_STEP <= x1; i += 1) {
      for (let k = 0; z0 + k * COURT_STEP <= z1; k += 1) {
        for (const y of COURT_EYES) {
          const eye = { x: x0 + i * COURT_STEP, y, z: z0 + k * COURT_STEP };
          const at = `(${eye.x.toFixed(2)}, ${eye.y.toFixed(2)}, ${eye.z.toFixed(2)})`;
          const set = nearSet(around, eye, new Map(), null, NEAR, undefined, screened);
          faults.push(...tierFaults(eye, set, null).map((fault) => `${at}: ${fault}`));
          const kept = nearSet(around, eye, new Map(set.wanted.map((index, n) => [index, set.tiers[n] ?? 'near'])), null, NEAR, undefined, screened);
          if (told(kept, nearby) !== told(set, nearby)) faults.push(`${at}: ${told(set, nearby)}, and standing there ${told(kept, nearby)}`);
          const cut = nearSet(around, eye, new Map(), MAIN_CUT, NEAR, undefined, screened);
          faults.push(...tierFaults(eye, cut, MAIN_CUT).map((fault) => `${at} cut: ${fault}`));
          const armours = courtSet(set);
          if (told(courtSet(cut)) !== told(armours)) faults.push(`${at}: ${told(armours)}, and with the Main floor chosen ${told(courtSet(cut))}`);
          for (const { o, index } of courtObjects) if (distanceTo(o.box, eye) <= o.reach) reached.add(index);
          if (worst === null || armours.triangles > worst.triangles) worst = armours;
        }
      }
    }
    expect(faults.slice(0, 5)).toEqual([]);
    expect([...inCourt].filter((index) => !reached.has(index)).map((index) => names[index]), 'the court’s detailed objects no place of the grid is within reach of').toEqual([]);
    expect(inCourt.size, 'the court has detailed objects').toBeGreaterThan(0);
    expect(worst === null ? 'no place' : told(worst)).toBe(COURT_WORST);
  });

  it('add up to the timeline’s own count: the rest is the same from every place, and every mesh and triangle while no material carries one', () => {
    const rest = costs()[0]?.cost.rest;
    if (rest === undefined) throw new Error('No place was read.');
    expect(costs().filter((c) => c.cost.rest.meshes !== rest.meshes || c.cost.rest.triangles !== rest.triangles).map((c) => c.name)).toEqual([]);
    expect(costs().filter((c) => c.cost.rest.meshes + c.cost.sight.meshes > stats.meshes || c.cost.rest.triangles + c.cost.sight.triangles > stats.triangles).map((c) => c.name)).toEqual([]);
    expect(rest.meshes).toBeGreaterThan(0);
    expect(rest.meshes === stats.meshes, `${String(rest.meshes)} meshes without a sight distance of ${String(stats.meshes)}`).toBe(SIGHT_MATERIALS === 0);
    expect(rest.triangles === stats.triangles, `${String(rest.triangles)} triangles without a sight distance of ${String(stats.triangles)}`).toBe(SIGHT_MATERIALS === 0);
  });
});
