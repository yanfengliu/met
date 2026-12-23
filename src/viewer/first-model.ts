/**
 * The page's finished model, its longest carvings made by helpers while the page collects everything else (docs/design/spec.md, Budgets: the build).
 * The distant forms of the twenty carved works and the three kit armours take about 1,250 of the 2,000 ms that the steps take to collect, and each is a pure
 * function of its record (./help.ts), so a helper's bytes are the page's own.
 * - The page collects each step that holds no such form at once, asks for the forms, works through what no helper has begun, then batches every step in the
 *   sequence's order: the timeline is the one `new Timeline(steps)` builds, piece for piece (./first-model.test.ts).
 * - The shade that the works throw on their rooms' paving takes the finished forms. It is asked for last, and is there before the first frame (src/main.ts).
 */
import { collectStep } from '../build/kit.js';
import type { CollectedStep } from '../build/kit.js';
import { Timeline } from '../build/timeline.js';
import type { StepDef } from '../build/types.js';
import { armourFarGeometry, PLACED_ARMOURS } from '../model/collection/armour/far.js';
import { BOUNDS, FLOOR_ROOMS, installations } from '../model/collection/floor-casters.js';
import { ON_VIEW } from '../model/collection/on-view.js';
import { shadeFloor } from '../model/collection/paving.js';
import { carvingGeometry } from '../model/collection/sculpture/far.js';
import { carvingDetail } from '../model/collection/sculpture/form.js';
import { turn } from './helpers.js';
import type { Helpers } from './helpers.js';

/** Milliseconds the page builds before it hears what its helpers say, so that none waits long for its next piece of work. */
const HEARS = 12;

/** Whether a step's build asks for a carved work or an armour: the hand-picked collection's steps, the American Wing court's Diana, and the parade. */
export const holdsCarving = (step: StepDef): boolean => step.id.startsWith('collection-') || step.id === 'engelhard-sculpture' || step.id === 'armor-court-parade';

/** Asks the helpers for every carved work and armour, the longest first by the triangles their detailed forms declare. */
export function askForCarvings(helpers: Helpers): Promise<unknown> {
  const works = ON_VIEW.flatMap((entry) => {
    const detail = carvingDetail(entry.id, entry.size);
    return detail === undefined ? [] : [{ weight: detail.triangles, ask: () => helpers.ask('carve', detail.record).then((form) => carvingGeometry(entry, form)) }];
  });
  // An armour's far form takes its helper about four times as long for its triangles as a carving's does.
  const armours = Object.entries(PLACED_ARMOURS).map(([key, { kind, triangles }]) => {
    const id = Number(key);
    return { weight: 4 * triangles, ask: () => helpers.ask('armour', { id, kind }).then((form) => armourFarGeometry(id, form)) };
  });
  return Promise.all([...works, ...armours].sort((a, b) => b.weight - a.weight).map(({ ask }) => ask()));
}

/** Builds `steps`. `collected` hears of each step's pieces as soon as they are there, the carved ones last (./early-links.ts). */
export async function firstModel(steps: readonly StepDef[], helpers: Helpers, collected: (step: CollectedStep) => void): Promise<Timeline> {
  const carved = askForCarvings(helpers);
  const prepared = new Map<StepDef, CollectedStep>();
  let heard = performance.now();
  const collect = async (step: StepDef): Promise<void> => {
    const pieces = collectStep(step);
    prepared.set(step, pieces);
    collected(pieces);
    if (performance.now() - heard < HEARS) return;
    await turn();
    heard = performance.now();
  };
  for (const step of steps) if (!holdsCarving(step)) await collect(step);
  await helpers.finish();
  await carved;
  for (const step of steps) if (holdsCarving(step)) await collect(step);
  for (const room of FLOOR_ROOMS) void helpers.ask('floor', { rect: BOUNDS[room], works: installations(room) }).then((shade) => { shadeFloor(room, shade); });
  return new Timeline(steps, prepared);
}
