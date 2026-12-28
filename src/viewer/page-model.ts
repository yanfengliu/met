/**
 * The page's model (docs/design/spec.md, First load: Starting up): built once, each step's shader programs asked for as soon as the step is there, and the loading
 * line told how far it is. A page that opens on its own view draws that first, and what stands behind the front comes after it (./opening.ts, ./arrivals.ts). One
 * asked for a place, for a picture or for a chapter by itself has everything first.
 */
import { PlaneGeometry } from 'three';

import { SEQUENCE } from '../build/sequence.js';
import { Timeline } from '../build/timeline.js';
import type { StepDef } from '../build/types.js';
import { canvas } from '../model/galleries/atlas.js';
import { roomFinish } from '../model/galleries/room-material.js';
import type { Loading } from '../ui/loading.js';
import type { Drawn } from './early-links.js';
import { firstModel } from './first-model.js';
import type { Helpers } from './helpers.js';
import { opens, opensStep } from './opening.js';
import type { Query } from './query.js';
import type { Boot } from './viewer.js';

/**
 * The wings' windows show paintings and the rooms behind them. Ask for both long programs before making the first step.
 * The actual pieces have these same materials and instance colours. Their pictures stay lazy until the first draw.
 */
export function windowPrograms(): readonly Drawn[] {
  const stand = { geometry: new PlaneGeometry(), colour: [1, 1, 1], tag: null, detail: null } as const;
  return [{ ...stand, material: canvas() }, { ...stand, material: roomFinish }];
}

export interface PageModel {
  readonly timeline: Timeline;
  /** The milliseconds the model's build took. */
  readonly buildMs: number;
  /** Whether some of it waits for the first picture. */
  readonly opening: boolean;
}

/** Whether the query leaves the page its own view to open on. */
const namesNoPlace = (query: Query): boolean => !query.shot && !query.walk && query.view === null && query.cam === null && query.floor === null && query.cut === null;

export async function pageModel(steps: readonly StepDef[], query: Query, helpers: Helpers, drawn: Boot['drawn'], loading: Loading): Promise<PageModel> {
  // The model's build alone: modules have already loaded, with whatever geometry they build on import. The 4 s budget gate times readyMs,
  // which runs from navigation start and so includes that (tests/e2e/layout.spec.ts).
  performance.mark('met:build-start');
  const opening = steps === SEQUENCE && namesNoPlace(query);
  if (steps === SEQUENCE) drawn(windowPrograms());
  let collected = 0;
  const timeline = steps === SEQUENCE ? await firstModel(steps, helpers, ({ pieces }, { id }) => {
    drawn(pieces, opening ? ({ material }) => !opens(id, material) : undefined);
    loading.built((collected += 1) / steps.length);
  }, opening ? ({ id }) => opensStep(id) : undefined) : new Timeline(steps);
  performance.mark('met:build-end');
  return { timeline, buildMs: performance.measure('met:build', 'met:build-start', 'met:build-end').duration, opening };
}
