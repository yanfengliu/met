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
 *   none over its budget of triangles and calls, and from exactly the places `DETAIL_PLACES` states, with their objects, triangles and calls, so a
 *   new detailed object, or one moved, is seen here.
 * The filter and the reading have their own tests on a fixture that does have such meshes: src/viewer/sight-view.test.ts, sight-cost.test.ts.
 * Red proofs: docs/learning/gate-proofs.md, under this file's name.
 * Bound: the eye stands 1.6 m over each place's floor level as its list gives it, where the walker's settles within centimetres of it; the reading
 * counts by the sight filter's masks alone, with no frustum; and the places are those lists', not every place a walker can reach.
 */
import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { SEQUENCE } from '../build/sequence.js';
import { materialName, sightOf } from '../build/sight.js';
import { Timeline } from '../build/timeline.js';
import { visits } from '../viewer/gallery-views.js';
import { NEAR, nearSet } from '../viewer/detail-near.js';
import { drawnCost, SightView } from '../viewer/sight-view.js';
import type { DrawnCost } from '../viewer/sight-view.js';
import { DEFAULT_SPAWN, SPAWNS } from '../walk/spawns.js';
import { BODY } from '../walk/walker.js';
import * as routeModule from './hunt/routes.js';
import type { Route } from './hunt/routes.js';

/**
 * How many materials of the finished model carry a sight distance. None: the Arms and Armor Court's rebuilt armour keeps its far form drawn from
 * everywhere, and its detailed form is the detail layer's (src/model/collection/armour/far.ts). Whoever gives a material one states their number
 * here; until then the checks from the plaza and under the cap hold of nothing.
 */
const SIGHT_MATERIALS: number = 0;
/**
 * The places from which the detail layer draws objects in detail, and what: the standing armour 22973 from gallery 375's eye, 5.7 m from it through
 * the Arms and Armor Court's south wall, which the near set does not read. The armour for man and horse 22874, on the court's platform, from none:
 * no spawn, route end or gallery visit stands within its 8 m reach.
 */
const DETAIL_PLACES: readonly string[] = ['gallery 375: 1 object, 55358 triangles in 1 call'];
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
const visitPlaces: Place[] = visits.map((v) => ({ name: `gallery ${v.number}`, eye: new Vector3(...v.eye) }));
const places: readonly Place[] = [...spawnPlaces, ...routePlaces, ...visitPlaces];
let read: readonly (Place & { readonly cost: DrawnCost })[] | undefined;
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
    const objects = timeline.details.map((o) => ({ box: o.box, reach: o.detail.reach, triangles: o.detail.triangles }));
    const sets = places.map((p) => ({ name: p.name, set: nearSet(objects, p.eye, new Set(), null) }));
    expect(sets.filter((s) => s.set.triangles > NEAR.triangles || s.set.calls > NEAR.calls).map((s) => s.name)).toEqual([]);
    const drawing = sets.filter((s) => s.set.wanted.length > 0);
    const plural = (n: number, word: string): string => `${String(n)} ${word}${n === 1 ? '' : 's'}`;
    expect(drawing.map((s) => `${s.name}: ${plural(s.set.wanted.length, 'object')}, ${String(s.set.triangles)} triangles in ${plural(s.set.calls, 'call')}`)).toEqual(DETAIL_PLACES);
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
