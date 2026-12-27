/**
 * What the opening view shows (docs/design/spec.md, First load: Starting up): the entrance front from across Fifth Avenue, and the Great Hall behind its doors. The
 * shader programs of these are asked for while the model is built and the first picture waits for them alone; those of the rooms behind come after it
 * (./arrivals.ts), since two thirds of the model's materials are nowhere in that picture and the driver works far longer on them than the page does on the model.
 * ./opening.test.ts keeps the list whole: it looks from the opening view at windows of every shape, and from all over the plaza, through the glass.
 */
import type { Material } from 'three';

/** The avenue and the park, the plaza, the steps, the front of 1902 with the hall behind it, and the wings to its sides. The hall's king sits out of sight. */
const AREAS = /^(?:site|plaza|steps|hunt|great-hall(?!-king)|mmw-north|mmw-south)-/;
/** The wings' windows show cases, works and room linings. At 1280 by 720 one painted canvas reaches a single pixel through the glass. */
const BEHIND_WINDOWS: ReadonlySet<string> = new Set(['collectionVitrineGlass', 'gallery-canvas', 'gallery-finish', 'gallery-partition', 'gallery-room']);

/** Whether the step `id` is built first for the opening view. */
export const opensStep = (id: string): boolean => AREAS.test(id);
/** Whether the opening view may show a piece of the step `id` in `material`. */
export const opens = (id: string, material: Material): boolean => opensStep(id) || BEHIND_WINDOWS.has(material.name);
