/**
 * The page's finished model, its longest carvings and drawings made by helpers while the page collects everything else (docs/design/spec.md, First load).
 * The distant forms of the 43 carved works and the three kit armours take over half of the time that the steps take to collect, and each is a pure
 * function of its record (./help.ts), so a helper's bytes are the page's own.
 * - The page collects each step that needs none of them at once, those that the opening view shows before the others (./opening.ts), works through what no helper has begun, then batches every step in the sequence's order: the
 *   timeline is the one `new Timeline(steps)` builds, piece for piece (./first-model.test.ts).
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
import { ROMAN_CARVINGS } from '../model/collection/roman/index.js';
import { carvingGeometry, PAIRED } from '../model/collection/sculpture/far.js';
import { carvingDetail, UNLISTED } from '../model/collection/sculpture/form.js';
import { standShadows } from '../model/collection/sculpture/stand.js';
import { galleryCasters } from '../model/core/gallery-hang.js';
import { cardTexts } from '../model/core/gallery-labels.js';
import { SHADE } from '../model/core/gallery-shade.js';
import { CARDS } from '../model/core/gallery-type.js';
import { LABELS, printedText } from '../model/galleries/case-labels.js';
import { paintedRows, paintings } from '../model/galleries/atlas.js';
import { STUDY_SIDE } from '../model/galleries/study-atlas.js';
import { paintedRow, PAINTINGS } from '../model/galleries/material.js';
import { KING_FIGURE } from '../model/hunt/hall-king.js';
import { medievalDrawings } from '../model/medieval/index.js';
import { prepare } from '../model/prepared.js';
import { dendurWork } from '../model/roche-north/dendur-work.js';
import { GLASSES } from '../model/roche-north/loggia-glass.js';
import { glaze } from '../model/roche-north/loggia-parts.js';
import { turn } from './helpers.js';
import type { Helpers } from './helpers.js';

/** Milliseconds the page builds before it hears what its helpers say, so that none waits long for its next piece of work. */
const HEARS = 12;

const HELPED = new Set(['skylights-2023', 'engelhard-sculpture', 'armor-court-parade', 'engelhard-loggia', 'dendur-platform', 'dendur-gate', 'dendur-temple', 'medieval-galleries', 'great-hall-king']);
/** Whether a step holds what helpers make: a carved work, as the hand-picked collection's steps and the American Wing court do, the parade's armours, the loggia's glass, the Temple of Dendur's stones, or the medieval galleries. */
export const needsHelp = (step: StepDef): boolean => step.id.startsWith('collection-') || HELPED.has(step.id);

/** Asks the helpers for the loggia's drawings of glass, wherever there is something to draw on. */
export const askForGlass = (helpers: Helpers): Promise<unknown> =>
  Promise.all(typeof OffscreenCanvas === 'undefined' ? [] : GLASSES.map((glass) => helpers.ask('glass', glass).then((picture) => { glaze(glass, picture); })));

/** Asks the helpers for the stones of the Temple of Dendur's gallery and the pictures they are dressed with. */
export const askForDendur = (helpers: Helpers): Promise<unknown> =>
  Promise.all(dendurWork().map((work) => helpers.ask('dendur', work).then((bytes) => { prepare(work, bytes); })));

/** Asks the helpers for the medieval galleries. */
export const askForMedieval = (helpers: Helpers): Promise<unknown> =>
  Promise.all(medievalDrawings().map((drawing) => helpers.ask('medieval', drawing).then((bytes) => { prepare(drawing.mesh, bytes); })));

/**
 * Give the helpers the most expensive forms first. The king and the Roman court figures sample a volume before they thin it,
 * so a small final mesh can still cost more than a large carved work. The page takes work from the other end of the queue.
 * A matched pair shares one form.
 */
export function askForCarvings(helpers: Helpers): Promise<unknown> {
  const works = [...ON_VIEW, ...UNLISTED].flatMap((entry) => {
    if (PAIRED[entry.id] !== undefined) return [];
    const detail = carvingDetail(entry.id, entry.size);
    if (detail === undefined) return [];
    const weight = entry.id === KING_FIGURE.id ? Infinity : (Object.hasOwn(ROMAN_CARVINGS, entry.id) ? 6 : 1) * detail.triangles;
    return [{ weight, ask: () => helpers.ask('carve', detail.record).then((form) => carvingGeometry(entry, form)) }];
  });
  // An armour's far form takes its helper about four times as long for its triangles as a carving's does.
  const armours = Object.entries(PLACED_ARMOURS).map(([key, { kind, triangles }]) => {
    const id = Number(key);
    return { weight: 4 * triangles, ask: () => helpers.ask('armour', { id, kind }).then((form) => armourFarGeometry(id, form)) };
  });
  return Promise.all([...works, ...armours].sort((a, b) => b.weight - a.weight).map(({ ask }) => ask()));
}

/** Asks the helpers for the works that are painted anew: long work, so it is asked for with the carvings. */
export const askForPainted = (helpers: Helpers): Promise<unknown> =>
  Promise.all([
    ...paintedRows().map((row, k) => helpers.ask('paint', row).then((texels) => { prepare(paintedRow(k), texels); })),
    helpers.ask('procession', STUDY_SIDE).then((texels) => { prepare('procession', texels); }),
    helpers.ask('linen', STUDY_SIDE).then((texels) => { prepare('linen', texels); }),
  ]);

/** Asks the helpers for the pictures that the first frame's materials hold, the longest first. Whatever they have not drawn by then is drawn as it is needed. */
export function askForPictures(helpers: Helpers): void {
  void helpers.ask('atlas', paintings()).then((texels) => { prepare(PAINTINGS, texels); });
  if (typeof OffscreenCanvas !== 'undefined') {
    void helpers.ask('type', printedText()).then((texels) => { prepare(LABELS, texels); });
    void helpers.ask('cards', cardTexts()).then((texels) => { prepare(CARDS, texels); });
  }
  void helpers.ask('shade', galleryCasters()).then((texels) => { prepare(SHADE, texels); });
  for (const [name, footing] of standShadows()) void helpers.ask('stand', footing).then((texels) => { prepare(name, texels); });
}

/** Builds `steps`. `collected` hears of each step's pieces as soon as they are there: those that come `first`, if any do, then the others, and those with a helper's work last (./early-links.ts). */
export async function firstModel(steps: readonly StepDef[], helpers: Helpers, collected: (step: CollectedStep, def: StepDef) => void, first: (step: StepDef) => boolean = () => false): Promise<Timeline> {
  const made = [askForGlass(helpers), askForDendur(helpers), askForMedieval(helpers), askForPainted(helpers), askForCarvings(helpers)];
  const prepared = new Map<StepDef, CollectedStep>();
  let heard = performance.now();
  const collect = async (step: StepDef): Promise<void> => {
    const pieces = collectStep(step);
    prepared.set(step, pieces);
    collected(pieces, step);
    if (performance.now() - heard < HEARS) return;
    await turn();
    heard = performance.now();
  };
  const alone = steps.filter((step) => !needsHelp(step));
  for (const step of [...alone.filter(first), ...alone.filter((other) => !first(other))]) await collect(step);
  await helpers.finish();
  await Promise.all(made);
  // These three depend on no step. Let them run while the last steps are collected, ahead of the floor shadows.
  for (const relief of ['terrazzo', 'eleusis', 'mouldings'] as const) void helpers.ask('relief', relief).then((texels) => { prepare(relief, texels); });
  for (const step of steps) if (needsHelp(step)) await collect(step);
  for (const room of FLOOR_ROOMS) void helpers.ask('floor', { rect: BOUNDS[room], works: installations(room) }).then((shade) => { shadeFloor(room, shade); });
  askForPictures(helpers);
  return new Timeline(steps, prepared);
}
