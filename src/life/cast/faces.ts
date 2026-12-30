/** Ten faces, none of them anyone's: what makes each differ from the plain one, and where the hair grows on it. */
import { PLAIN } from '../body/face.js';
import type { Face } from '../body/face.js';
import { hairline } from '../hair/styles.js';
import type { Edge } from '../hair/styles.js';

export interface Portrait {
  readonly figure: 'man' | 'woman';
  readonly face: Face;
  /** The hair's edge on the face's rows (../hair/styles.ts). */
  readonly edge: Edge;
  /** The row above which the scalp is bare. */
  readonly bald?: number;
}

const woman: Face = { ...PLAIN, wide: 0.985, jaw: 0.95, chin: -1, brow: 0.05, browAt: 22.5, browHair: 0.66, nose: 0.78, noseWide: 0.86, lips: 1.16, cheek: 1, eye: 1.13, young: 0.2, beard: 0, neck: 0.88, fine: 1 };
const MAN_EDGE = hairline(10.4, 0.3, 28, 40.5), WOMAN_EDGE = hairline(11.8, 0.06, 26.5, 41);

export const FACES = {
  /** Men: an even face, a bearded one with a strong nose, and an old one whose hair has gone back. */
  even: { figure: 'man', face: { ...PLAIN, cornerRise: 1.86, lidFold: 3.62, balance: -0.45, mouthWide: 1.074, smile: 1.35 }, edge: MAN_EDGE },
  bearded: { figure: 'man', face: { ...PLAIN, cornerRise: 2.25, lidFold: 2.51, balance: 0.68, wide: 1.01, jaw: 1.02, nose: 1.12, noseWide: 1.06, hump: 1, brow: 1.15, browHair: 1.2, browAt: 20, beard: 0.92, cheek: 0.95, lips: 1.05, mouthWide: 1.122, smile: 1.06 }, edge: MAN_EDGE },
  elder: { figure: 'man', face: { ...PLAIN, cornerRise: 1.02, lidFold: 2.27, balance: -0.78, age: 0.9, lips: 0.85, eye: 0.94, noseWide: 1.1, nose: 1.08, browHair: 1.1, beard: 0.24, jaw: 1.03, mouthWide: 1.103, smile: 0.94, neck: 0.96 }, edge: hairline(9, 1, 27.5, 40), bald: 13 },
  /** An old man with all his hair. */
  senior: { figure: 'man', face: { ...PLAIN, cornerRise: 1.57, lidFold: 3.34, balance: 0.54, age: 0.75, wide: 0.99, jaw: 0.98, lips: 0.88, eye: 0.96, nose: 1.06, noseWide: 1.04, hump: 0.8, brow: 0.95, browHair: 1.05, beard: 0.181, mouthWide: 1.016, smile: 1.36, neck: 0.95 }, edge: hairline(9.6, 0.55, 28, 40.5) },
  broad: { figure: 'man', face: { ...PLAIN, cornerRise: 3.83, lidFold: 2.16, balance: -0.22, wide: 1.025, jaw: 1.05, noseWide: 1.24, nose: 0.92, lips: 1.32, cheek: 1.12, brow: 0.9, browAt: 21.5, beard: 0.3, mouthWide: 1.127, smile: 1.51 }, edge: MAN_EDGE },
  /** Women. */
  soft: { figure: 'woman', face: { ...woman, cornerRise: 2.99, lidFold: 3.75, balance: 0.52, mouthWide: 1.037, smile: 1.29 }, edge: WOMAN_EDGE },
  fine: { figure: 'woman', face: { ...woman, cornerRise: 3.48, lidFold: 4.08, balance: -0.31, wide: 0.965, jaw: 0.92, nose: 0.92, noseWide: 0.8, hump: 0.3, cheek: 1.1, lips: 1.02, eye: 1.08, browHair: 0.8, young: 0.06, mouthWide: 1.014, smile: 0.85 }, edge: WOMAN_EDGE },
  round: { figure: 'woman', face: { ...woman, cornerRise: 4.47, lidFold: 2.23, balance: 0.26, wide: 1.01, jaw: 0.98, noseWide: 1.12, nose: 0.76, lips: 1.3, cheek: 1, eye: 1.1, young: 0.24, mouthWide: 1.081, smile: 1.69, fine: 0.8 }, edge: WOMAN_EDGE },
  dame: { figure: 'woman', face: { ...woman, cornerRise: 1.9, lidFold: 3.08, balance: -0.66, age: 0.8, lips: 0.95, eye: 1.02, nose: 0.9, noseWide: 0.95, browHair: 0.5, cheek: 0.95, young: 0.05, mouthWide: 1.033, smile: 1.13, jaw: 1, fine: 0.7 }, edge: WOMAN_EDGE },
  /** A child of about eight, on the man's figure made small. */
  child: { figure: 'man', face: { ...PLAIN, cornerRise: 2.61, lidFold: 2.25, balance: 0.18, wide: 1, jaw: 1, brow: 0, browHair: 0.6, browAt: 22, nose: 0.76, noseWide: 0.917, lips: 1.036, mouthWide: 1.039, cheek: 0.75, eye: 1.105, young: 1, beard: 0, neck: 0.72, smile: 1.52, fine: 0.22 }, edge: hairline(11.4, 0, 25.5, 40) },
} as const satisfies Record<string, Portrait>;
export type FaceName = keyof typeof FACES;
