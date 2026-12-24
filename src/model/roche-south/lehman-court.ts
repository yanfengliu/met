/**
 * The floor of the Lehman court (lehman-court-plan.ts): pale paving in squares laid with the court's long sides, the fountain's square base, what grows
 * round it (lehman-plants.ts), and the two title walls one sees through its doors.
 */
import type { BufferGeometry } from 'three';

import { GROUND_FLOOR_Y } from '../frame.js';
import { COURT_PAVING_Y, FOUNTAIN_AT, FOUNTAIN_SQUARE, TREES_AT } from './lehman-court-plan.js';
import { SIGN_BLUE, skin } from './lehman-finish.js';
import { FACE, Fit } from './lehman-fit.js';
import { wrap } from './lehman-joinery.js';
import { COURT_OCTAGON, COURT_X, COURT_Z, LEHMAN_INNER } from './lehman-plan.js';
import { ivyBed, lowPlant, tree } from './lehman-plants.js';
import { COURT_SIDES, OPENING, PROUD, RING_WALL, SILL_Y } from './lehman-ring-plan.js';
import { Run, type Skin } from './lehman-run.js';
import type { P2 } from './poly.js';

const F = COURT_PAVING_Y;
const paving = skin('paving', '#d6cfbf', 1);
const stone = skin('marble', '#cfc7b6', 2);

function fountainBase(fit: Fit): void {
  const { side, high, block, top } = FOUNTAIN_SQUARE;
  const [x, z] = FOUNTAIN_AT;
  const square = (w: number, y0: number, y1: number, lip: number, own: Skin): void => {
    const run = new Run([x - w / 2, z - w / 2], [x + w / 2, z - w / 2]);
    fit.box(run, 0, w, y0, y1, 0, w, own, FACE.back | FACE.top | FACE.bottom);
    wrap(fit, run, 0, w, w, [[0, y0], [0, y1 - 0.05], [lip, y1 - 0.045], [lip, y1], [0, y1]], own);
  };
  square(side, F, F + high, 0.03, stone);
  square(block, F + high, F + top, 0.02, stone);
}

/** Title walls on the axis at the far side of the ground floor's north and south rooms, pale blue like the sign over the court in #30; their words are drawn. */
function titles(fit: Fit): void {
  const blue = SIGN_BLUE;
  for (const [i, way] of [[4, -1], [9, 1]] as const) {
    const x = LEHMAN_INNER[i]?.[0] ?? 0;
    const run = new Run([x, COURT_Z - 1.75 * way], [x, COURT_Z + 1.75 * way]);
    const [y0, y1, d, w] = [GROUND_FLOOR_Y + 0.45, GROUND_FLOOR_Y + 3.65, 0.05, run.length];
    fit.box(run, 0, w, y0, y1, 0, d, skin('paint', blue), FACE.left | FACE.right | FACE.top | FACE.bottom);
    // Letters three times those of a wall text.
    const [u, v] = [w / 6, (y1 - y0) / 6];
    fit.quad(run.at(0, y0, d), run.at(w, y0, d), run.at(w, y1, d), run.at(0, y1, d), skin('card', blue, 2), [-u, -v], [u, -v], [u, v], [-u, v]);
  }
}

/** One tree, one low plant and one bed of ivy are grown; the others are the same ones turned, so that no two show the same side. */
function planting(fit: Fit): void {
  // The low plant stands beside its tree along the wall, whose line runs at 45°, so neither grows into it.
  const beside = ([x, z]: P2): P2 => [x + (x > COURT_X ? -0.44 : 0.44), z + (z > COURT_Z ? 0.44 : -0.44)];
  const [spot, ...spots] = TREES_AT;
  if (!spot) return;
  const start = fit.mark;
  tree(fit, spot[0], F, spot[1], 31);
  const grown = fit.mark;
  const low = beside(spot);
  lowPlant(fit, low[0], F, low[1], 53);
  const planted = fit.mark;
  spots.forEach((at, i) => {
    fit.again(start, grown, spot, at, 1.9 * (i + 1));
    fit.again(grown, planted, low, beside(at), 2.4 * (i + 1));
  });
  // Ivy on the sills: every other bed lies the other way round, its court side to the ring.
  const beds = [1, 3, 5, 7].flatMap((i) => {
    const run = COURT_SIDES[i];
    if (!run) return [];
    const [a, b] = i === 1 || i === 5 ? OPENING : [run.length - OPENING[1], run.length - OPENING[0]];
    return [{ run, a, b, middle: run.plan((a + b) / 2, (PROUD - RING_WALL) / 2) }];
  });
  const [bed, ...others] = beds;
  if (!bed) return;
  const before = fit.mark;
  ivyBed(fit, bed.run, bed.a + 0.02, bed.b - 0.02, SILL_Y, -RING_WALL, PROUD, 72);
  const laid = fit.mark;
  others.forEach(({ run, middle }, i) => { fit.again(before, laid, bed.middle, middle, run.facing - bed.run.facing + (i % 2 === 0 ? Math.PI : 0)); });
}

/** Everything of the court's floor that the fit-out's one material draws. */
export function courtFitOut(): BufferGeometry {
  const fit = new Fit(10_000);
  fit.plate(COURT_OCTAGON, [], GROUND_FLOOR_Y, F, paving, paving, paving, [Math.SQRT1_2, Math.SQRT1_2]);
  fountainBase(fit);
  titles(fit);
  planting(fit);
  return fit.build();
}
