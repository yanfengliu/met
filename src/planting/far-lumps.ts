/**
 * The forms of the trees drawn as whole bodies (./far-trees.ts): for each kind a cluster of leafy balls, and where in the tree's height its crown stands. The
 * park's kinds come by their own numbers (./park-kinds.ts), then the avenue's planes. A choice, made to match the outlines the near trees are grown to.
 */
import { Vector4 } from 'three';

import { seeded } from '../model/site/random.js';

export const LUMPS = 18;
/** The avenue's London planes, after the park's six kinds. */
export const STREET_PLANE = 6;

interface Form {
  /** The middle of the crown and half its height, as shares of the tree's. */
  readonly middle: number;
  readonly half: number;
  /** Half the crown's height in balls' terms, where its radius is 1: the more, the flatter the balls lie. */
  readonly tall: number;
  /** The crown's radius from its foot, 0, to its top, 1. */
  readonly outline: (t: number) => number;
  /** The smallest and the largest ball. */
  readonly balls: readonly [number, number];
  /** How big the two balls inside are that close the crown, and how far each stands from the middle, up and down. */
  readonly core: readonly [size: number, apart: number];
}

const round = (widest: number, below: number, above: number) => (t: number): number => Math.sqrt(Math.max(0, 1 - ((t - widest) / (t < widest ? below : above)) ** 2));

const FORMS: readonly Form[] = [
  // Elm: a broad vase whose long limbs hang out and down.
  { middle: 0.57, half: 0.45, tall: 1.3, outline: round(0.6, 0.86, 0.5), balls: [0.3, 0.44], core: [0.68, 0.42] },
  // Maple: a tall oval.
  { middle: 0.55, half: 0.46, tall: 1.55, outline: round(0.44, 0.66, 0.66), balls: [0.32, 0.46], core: [0.68, 0.66] },
  // Oak: a broad dome on a level foot.
  { middle: 0.54, half: 0.47, tall: 1.25, outline: round(0.36, 0.82, 0.74), balls: [0.3, 0.45], core: [0.68, 0.36] },
  // White pine: flat plumes in tiers.
  { middle: 0.57, half: 0.44, tall: 2.3, outline: (t) => Math.min(1, 0.7 + 1.6 * t) * Math.max(0.14, 1 - t) ** 0.6, balls: [0.32, 0.5], core: [0.46, 0.7] },
  // A tree still half bare, or a small open one: tufts with the sky between them.
  { middle: 0.59, half: 0.43, tall: 1.2, outline: round(0.6, 0.8, 0.5), balls: [0.3, 0.42], core: [0.52, 0.3] },
  // A bush, round to the ground.
  { middle: 0.46, half: 0.54, tall: 1.05, outline: round(0.34, 0.9, 0.74), balls: [0.34, 0.48], core: [0.72, 0.2] },
  // A young London plane.
  { middle: 0.6, half: 0.41, tall: 1, outline: round(0.5, 0.72, 0.6), balls: [0.34, 0.48], core: [0.6, 0.16] },
];

export const FORM_COUNT = FORMS.length;

/** Each form's balls, a core's two first: middle and radius, in a space where the crown is 1 wide to either side and `tall` high up and down. */
export function lumps(): Vector4[] {
  const random = seeded(1873);
  return FORMS.flatMap(({ tall, outline, balls: [least, most], core: [core, apart] }, kind) => {
    const outer = LUMPS - 2;
    return Array.from({ length: LUMPS }, (_, k) => {
      if (k < 2) return new Vector4(0.12 * (k - 0.5), k === 0 ? apart : -apart, 0.1 * (0.5 - k), core);
      const n = k - 2;
      const r = least + (most - least) * random();
      // From just under the top down to a sixth of the way up, in turns of the golden angle.
      const t = 0.94 - (0.78 * (n + 0.3 * random())) / (outer - 1);
      const turn = n * 2.399963 + kind * 1.7 + 0.8 * (random() - 0.5);
      const away = Math.max(0, outline(t) - r * (0.82 + 0.16 * random()));
      const y = Math.max(-tall + r, Math.min(tall - 0.96 * r, (2 * t - 1) * tall));
      return new Vector4(away * Math.cos(turn), y, away * Math.sin(turn), r);
    });
  });
}

/** Each form's `middle`, `half` and `tall`. */
export const formNumbers = (): Vector4[] => FORMS.map(({ middle, half, tall }) => new Vector4(middle, half, tall, 0));
