/** A talking visitor's jaw and cheeks use the same clip clock as the upper body. No state is advanced by drawing. */
import { SHORT } from '../body/face.js';
import type { Face } from '../body/face.js';
import { lipHeight, step } from '../body/features.js';
import { headFrame } from '../body/head.js';
import type { Doing } from '../rig/pose.js';
import { figureOf } from '../wear/figures.js';
import type { FigureName } from '../wear/figures.js';
import { CHEEK, mouthCode } from './lips.js';

/** A number from 0 to 1 for a person, and which one. */
export const own = (i: number, which: number): number => {
  const v = Math.sin(i * 127.1 + which * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

const frame = { man: headFrame(figureOf('man').body), woman: headFrame(figureOf('woman').body) };

/** How far a person's lids are down: a blink every few seconds. */
function lids(i: number, time: number): number {
  const every = 2.8 + 3.4 * own(i, 1), t = (time / every + own(i, 2)) % 1 * every;
  return t < 0.17 ? Math.sin((t / 0.17) * Math.PI) : 0;
}

/** The live face row ends with the jaw opening, corner lift, height and width of the mouth in the build pose.
 * Visitors form short phrases with quiet intervals. The rhythm is a visual estimate, with no soundtrack.
 */
export function expression(out: Float32Array, live: number, face: Face, figure: FigureName, d: Doing, i: number, time: number): void {
  const { eyes, scale } = frame[figure], talk = d.talk * (1 - d.walk);
  let syllable = 0, smile = 0.15 * own(i, 6);
  if (talk > 0) {
    const t = d.clip + 13 * own(i, 4), stress = Math.sin(3.8 * t) + 0.45 * Math.sin(6.3 * t);
    const beat = Math.sin((17 + 5 * own(i, 5)) * t + Math.sin(4.3 * t));
    // Phrases last longer than syllables. The corners of the mouth rise and settle with the cheeks.
    smile += talk * (0.54 + 0.36 * Math.sin(2.55 * t) + 0.076 * stress);
    syllable = talk * Math.min(1, Math.max(0, 0.7 + stress)) * Math.max(0, 0.54 + 0.48 * beat + 0.12 * Math.sin(10 * t));
  }
  out[live + 2] = lids(i, time);
  out[live + 5] = syllable;
  out[live + 6] = Math.min(1, smile);
  const height = eyes[1] + 0.001 * scale * lipHeight(face) * (1 - SHORT * face.young);
  out[live + 7] = mouthCode(height, face.mouthWide * scale);
}

/** Once per fresh pose, after looking at a companion. An upward glance lifts
 * the upper lid about half a millimetre for each millimetre the pupil rises.
 * A full blink reaches the lower rim whichever way the wearer is looking.
 */
export function settleLids(out: Float32Array, live: number, id: number): void {
  const y = out[live + 1] ?? 0, blink = out[live + 2] ?? 0, smile = out[live + 6] ?? 0;
  // As the lower lid gathers, relax the upper one another third of a millimetre.
  const rest = 0.105 + 0.103 * (id * 0.618 % 1) + 0.044 * smile + 0.037 * step(CHEEK.rest, CHEEK.peak, smile);
  const down = Math.max(0.025, rest - (y > 0 ? 0.048 : 0.063) * y);
  out[live + 2] = down + blink * (1 - down);
}
