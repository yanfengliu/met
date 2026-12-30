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

/** One irregular blink per interval, with the occasional second closure.
 * Decode the whole gesture from time so a skipped frame or a replay does
 * not move the next blink. Closing is quicker than reopening. Many blinks
 * stop partway down. See docs/research/portraits.md for the timing ranges.
 */
function lids(i: number, time: number): number {
  const gap = 3.1 + 2.58 * own(i, 1), phase = time / gap + own(i, 2);
  const which = Math.round(phase), key = 17 * which + 21;
  // The whole gesture must fit between the two half intervals.
  const t = gap * (phase - which + 0.47 * (own(i, key) - 0.5));
  if (t <= 0 || t > 0.72) return 0;
  const tempo = 0.91 + 0.23 * own(i, key + 1);
  const depth = Math.min(1, 0.58 + 0.77 * own(i, key + 2));
  const again = t >= 0.36;
  if (again && own(i, key + 3) > 0.084) return 0;
  const at = (again ? (t - 0.36) / 0.83 : t) / tempo;
  const down = step(0, 0.089, at);
  const up = step(0.112, 0.298, at);
  return (again ? 0.81 : depth) * (down - up);
}

// The brow marks an accent of the phrase, not each syllable. The peak
// is near the crest of the slower stress wave. Leave some beats quiet,
// give one side a lead and let the forehead take longer to relax.
const STRESS = 3.8;
function accent(t: number, i: number): number {
  const cycle = 2 * Math.PI / STRESS, at = t - cycle / 4;
  const n = Math.round(at / cycle), beat = at - cycle * n;
  if (beat <= -0.27 || beat >= 0.47) return 0;
  const weight = own(i, 173 * n + 112);
  return step(0.24, 0.95, weight) * step(-0.27, -0.034, beat) * step(0.47, 0.027, beat);
}

/** Second texel for the jaw opening, corner lift, height and width of the mouth in the build pose.
 * The third belongs to nearby shoulders. The fourth carries the two brows and their reference frame.
 * Visitors form short phrases with quiet intervals. The rhythm is a visual estimate, with no soundtrack.
 */
export function expression(out: Float32Array, live: number, face: Face, figure: FigureName, d: Doing, i: number, time: number): void {
  const { eyes, scale } = frame[figure], talk = d.talk * (1 - d.walk);
  let syllable = 0, smile = 0.15 * own(i, 6);
  let lift = 0, lead = 0;
  if (talk > 0) {
    const t = d.clip + 13 * own(i, 4), stress = Math.sin(STRESS * t) + 0.45 * Math.sin(6.3 * t);
    lift = 2.96 * talk * accent(t, i);
    lead = 0.22 * (2 * own(i, 11) - 1);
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
  // A small shared rise on noticing a passer-by. The peak movement
  // stays under four millimetres even if the speaker turns to look.
  const notice = (d.notice ?? 0) * 0.37;
  out[live + 12] = lift * (1 + lead) + notice;
  out[live + 13] = lift * (1 - lead) + notice;
  out[live + 14] = eyes[1];
  out[live + 15] = scale;
}

/** Once per fresh pose, after looking at a companion. An upward glance lifts
 * the upper lid about half a millimetre for each millimetre the pupil rises.
 * A full blink reaches the lower rim whichever way the wearer is looking.
 */
export function settleLids(out: Float32Array, live: number, id: number): void {
  const y = out[live + 1] ?? 0, blink = out[live + 2] ?? 0, smile = out[live + 6] ?? 0;
  // As the lower lid gathers, relax the upper one another third of a millimetre.
  const rest = 0.105 + 0.103 * (id * 0.618 % 1) + 0.044 * smile + 0.037 * step(CHEEK.rest, CHEEK.peak, smile);
  const emphasis = ((out[live + 12] ?? 0) + (out[live + 13] ?? 0)) * 0.007;
  const down = Math.max(0.025, rest - emphasis - (y > 0 ? 0.048 : 0.063) * y);
  out[live + 2] = down + blink * (1 - down);
}
