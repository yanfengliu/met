import { hand } from './hand.js';
import type { Limb } from './limb.js';
import type { V3 } from './vec.js';

/** These are the two tips of the same control net as the chest and arms.
 * Use the up-positive frame of the limb kit, retaining DT11598's distances. */
export const rightWrist: V3 = [659, -722, 458];
export const leftWrist: V3 = [1729, -582, 579];

export const grip: Limb['finish'] = hand({
  left: false, wrist: rightWrist, knuckles: [590, -659, 448], back: [.03, .02, -1], width: 62,
  // The thumb folds across the raised first two fingers. Their far joints
  // wrap behind the laurel and the last row just touches its front.
  fingers: [
    [[681, -631, 471, 19], [672, -622, 501, 20], [647, -619, 528, 20],
      [635, -621, 545, 18], [615, -630, 549, 14]],
    [[599, -612, 464, 14], [583, -603, 494, 16], [589, -609, 519, 17],
      [616, -616, 523, 14], [627, -620, 515, 11]],
    [[576, -631, 461, 14], [563, -634, 495, 17], [580, -644, 522, 18],
      [612, -651, 525, 16], [626, -652, 517, 12]],
    [[562, -661, 460, 14], [564, -668, 496, 16], [586, -677, 523, 17],
      [615, -682, 523, 14], [626, -683, 517, 11]],
    [[550, -690, 456, 12], [551, -696, 487, 14], [573, -703, 505, 15], [594, -706, 519, 15],
      [615, -705, 520, 12], [624, -703, 514, 10]],
  ],
});

export const lift: Limb['finish'] = hand({
  left: true, wrist: leftWrist, knuckles: [1631, -488, 561], back: [-.51, -.74, .29], width: 52,
  // Viewed from below, two bent tips appear below the fold. The others
  // turn behind the lip, where they remain visible from the laurel side.
  fingers: [
    [[1694, -518, 646, 16], [1664, -498, 644, 16], [1618, -481, 628, 14], [1590, -474, 616, 11]],
    [[1624, -454, 596, 12], [1594, -457, 592, 13], [1572, -471, 587, 11], [1563, -474, 580, 8]],
    [[1620, -459, 570, 12], [1594, -472, 571, 13], [1577, -496, 568, 12], [1564, -503, 562, 9]],
    [[1619, -469, 544, 12], [1592, -461, 541, 12], [1570, -459, 534, 9]],
    [[1623, -483, 519, 11], [1603, -460, 516, 10], [1583, -443, 515, 8]],
  ],
});
