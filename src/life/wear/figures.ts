/** The two figures with what every maker of clothes and skin needs of them. */
import { MAN_BODY, WOMAN_BODY } from '../body/form.js';
import type { Body } from '../body/form.js';
import { Weights } from '../rig/weights.js';

export type FigureName = 'man' | 'woman';
const FIGURES: Readonly<Record<FigureName, { readonly body: Body; readonly weights: Weights }>> = {
  man: { body: MAN_BODY, weights: new Weights(MAN_BODY) }, woman: { body: WOMAN_BODY, weights: new Weights(WOMAN_BODY) },
};
export const figureOf = (name: FigureName): { readonly body: Body; readonly weights: Weights } => FIGURES[name];
