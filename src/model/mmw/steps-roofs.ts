/**
 * The roof steps of the McKim, Mead & White chapter, last in it (the coordinator's order).
 * Their form is read from the NYC orthophoto 2018 (ref-plan-ortho); see roofs.ts.
 */
import type { StepDef } from '../../build/types.js';
import { buildNorthRoofs, buildSouthRoofs } from './roofs.js';

export const roofSteps: readonly StepDef[] = [
  {
    id: 'mmw-north-roofs',
    chapter: 'mckim-mead-white-1926',
    year: '1906–1913',
    title: 'Roof the north wings and glaze their skylights',
    detail: 'Flat decks with glazed ranges, a gabled house and the air plant on them, light wells left open, and the opening the Astor Court\'s skylight fills in 1981.',
    build: buildNorthRoofs,
  },
  {
    id: 'mmw-south-roofs',
    chapter: 'mckim-mead-white-1926',
    year: '1914–1926',
    title: 'Roof the south wings round the Roman court',
    detail: 'The south link\'s skylights, light well and air plant under an open steel frame, and the end pavilion\'s brown deck, whose slopes fall to the glass over the Roman court.',
    build: buildSouthRoofs,
  },
];
