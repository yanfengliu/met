/** Roll a foot before an unusually high step or a sharp turn can fold the ankle shut. */
import { TIPTOE, aloft } from '../rig/gait.js';
import type { Feet, Mover } from './feet.js';

/** Minimum opening from shin to shoe, in radians. Aim a little above 60 degrees since the hip sways and the heel rises. */
const OPEN = 1.12;

export function liftHeels(feet: Feet, b: Mover, hip: number, s: number, c: number): void {
  const { leg, shoe: { high, ball, heel } } = b;
  for (const k of [0, 1] as const) {
    const at = feet.ankle[k], was = at.pitch;
    // A hanging boot can already point lower than the steepest toe-off.
    if (was <= TIPTOE) continue;
    const side = (k === 0 ? 0.085 : -0.085) * (b.height / 1.76);
    const x = b.x + c * side - at.x, y = hip - at.y, z = b.z - s * side - at.z;
    const reach = Math.sqrt(x * x + y * y + z * z) / leg;
    if (reach >= 1) continue;
    // The thigh and shin are within 2% of equal. Half the bend of the
    // knee is the angle between the shank and the line to the hip.
    const fx = Math.sin(at.yaw), fz = Math.cos(at.yaw);
    const shin = Math.atan2(y, x * fx + z * fz) - Math.acos(reach);
    const excess = OPEN + was - shin;
    if (excess <= 0) continue;
    // A visitor can pause with one knee still high on the next step.
    // Keep the heel raised there until the knee straightens. A foot
    // in the air can hang down a little farther.
    const air = aloft(feet.foot[k].cycle, feet.duty);
    const bent = Math.max(0, (0.88 - reach) / 0.16);
    const weight = Math.min(1, Math.max(bent, feet.walk * 2), (1 - reach) * 18) * (1 - 0.12 * air);
    const pitch = Math.max(TIPTOE, was - excess * weight);
    // Roll around the heel to level, then around the ball. Reconstruct
    // both offsets from the flat shoe so the tread stays put between them.
    const before = was > 0 ? -heel : ball, after = pitch > 0 ? -heel : ball;
    const c0 = Math.cos(was), s0 = Math.sin(was), c1 = Math.cos(pitch), s1 = Math.sin(pitch);
    const go = after * (1 - c1) - before * (1 - c0) + high * (s0 - s1);
    at.x += go * fx;
    at.z += go * fz;
    at.y += high * (c1 - c0) + before * s0 - after * s1;
    at.toes += 0.92 * (Math.min(0, was) - Math.min(0, pitch)) * (1 - 0.36 * air);
    at.pitch = pitch;
  }
}
