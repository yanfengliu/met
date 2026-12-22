/** The same cast of features in two states of tension. Both hairlines are
 * cut into the solid head with an unfinished band passing behind the ear. */
import { dressSurface } from './barnard-finish.js';
import { bell, place, spot, turn } from './carve.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { noise, smooth } from './vec.js';

function hairline(x: number, y: number, z: number, low: boolean): number {
  const u = Math.abs(x);
  const front = 48 - 23 * smooth(14, 70, u) + (low ? 2 : 5 * Math.sin(x / 14));
  const nape = -65 - 19 * smooth(7, 39, u);
  const side = 11 - 29 * bell((z - 23) / 13);
  const line = nape + (side - nape) * smooth(-53, -18, z) + (front - side) * smooth(21, 54, z);
  return smooth(line - 7, line + 4, y + 5 * noise(x / 12, y / 13, z / 11));
}

function hair(x: number, y: number, z: number, low: boolean): number {
  const band = hairline(x, y, z, low);
  const ridge = 4.8 * noise(x / 12, y / 11, z / 15) + 3.5 * noise(x / 6, y / 5.5, z / 8);
  const lock = spot((x + 15) / 41, (y - 54) / 24) * smooth(0, 56, z);
  return band * ((low ? 7 : 10) + (low ? 3 : 5) * lock + ridge * (.65 + .43 * smooth(18, 38, y)));
}

/** A blunt oval tip, continuous with the straight bridge, sits above
 * a pair of deeper cuts seen from below. */
function nose(z: number, u: number, y: number, low: boolean): number {
  const mask = smooth(20, 11, u) * smooth(-47, -41, y) * smooth(-4, -18, y) * smooth(48, 63, z);
  if (mask === 0) return z;
  const tip = bell((y + 31.6) / 7.5);
  const fall = smooth(-45, -29, y);
  const nose = (9 + (low ? 6.8 : 7.9) * smooth(15, -31, y) + 2.8 * tip) * fall;
  const bridge = nose * Math.exp(-((u / (9.6 + tip * 2.6)) ** 2.25));
  const ala = spot((u - 11.6) / 4.7, (y + 34.5) / 5.4);
  const hollow = spot((u - 9.5) / 3.9, (y + 38.4 - .25 * u) / 1.9);
  return z + mask * (75 + bridge + 5.7 * ala - 3.7 * hollow - z);
}

/** The rims stand out from the ear at the top and merge into the lobe
 * below. Widen both the shell and the adjacent carved hollows. */
function ears(out: Out, first: number, from: number): void {
  for (let k = first; k < out.vertexCount; k++) {
    const i = 3 * k, x = out.pos[i] ?? 0, y = out.pos[i + 1] ?? 0, z = out.pos[i + 2] ?? 0;
    const u = Math.abs(x);
    const mask = smooth(58, 72, u) * smooth(56, 22, Math.abs(y + 15)) * smooth(50, 16, Math.abs(z + 10));
    if (!mask) continue;
    const ear = spot((y + 12) / 19, (z + 10) / 9);
    const inner = spot((y + 15) / 15, (z + 7) / 6);
    const lobe = spot((y + 36) / 12, (z + 8) / 15);
    out.pos[i] = x + Math.sign(x) * mask * (3 * lobe - .37 * (u - 74) - 3.6 * ear);
    out.pos[i + 1] = y + mask * (.18 * (y + 16) + 2.1);
    out.pos[i + 2] = z + mask * (.43 * (z + 10) + .06 * (y + 12) + 3);
    out.shade[k] = (out.shade[k] ?? 1) * (1 - .36 * inner * mask);
  }
  dressSurface(out, first, from);
}

function head(out: Out, low: boolean): void {
  const first = out.vertexCount, from = out.idx.length;
  visage(out, {
    sampling: .485, distant: low ? .8 : .86, polished: true, trace: true,
    bridge: low ? .85 : .91, brow: low ? 1.17 : 1.03, width: low ? 1.09 : 1.07, jaw: low ? .083 : .055,
    parted: low ? .1 : 3.2, smile: low ? -.13 : -.02, bow: low ? .34 : .54,
    planes: ([x, y, z]) => {
      const u = Math.abs(x), front = smooth(31, 60, z);
      // Broaden the nasal tip and lower the eyelid over the uncut globe.
      const crest = spot((u - 27) / 22, (y - 16) / 7.5);
      const lip = spot(x / 23, (y + 60) / 13);
      const globe = spot((u - 31) / 16.4, (y - .4) / 9);
      const chin = spot(x / 25, (y + 87) / 10);
      const cheek = spot((u - 48) / 16, (y + 13) / 23);
      const depth = front * (1.9 * crest + 4.3 * globe + (low ? .9 : 1.3) * lip + 2.4 * cheek + 2.8 * chin);
      // Soften the sharp break at the jaw where the head meets the neck.
      const jaw = smooth(-55, -98, y) * smooth(68, -11, z);
      const jawline = spot((u - 55) / 24, (y + 54) / 33) * smooth(-52, 27, z);
      const tuft = 3.8 * hairline(x, y, z, low) * smooth(96, 72, y) * smooth(-78, -49, y);
      const turn = tuft * noise(x / 7.5, y / 18, z / 9);
      return [x * (1 + .08 * jawline), y - .67 * globe * front + turn, nose(z, u, y, low) + depth - 12 * jaw];
    },
    hair: (x, y, z) => hair(x, y, z, low),
  });
  ears(out, first, from);
  for (let k = first; k < out.vertexCount; k++) {
    const i = k * 3, x = out.pos[i] ?? 0, y = out.pos[i + 1] ?? 0, z = out.pos[i + 2] ?? 0;
    const u = Math.abs(x), front = smooth(31, 60, z);
    const e = hairline(x, y, z, low);
    if (e > .01) {
      // The toothed tool leaves short tracks turning round the temples.
      const grain = noise(x / 3.3, y / 2.7, z / 4.2);
      const striae = Math.sin(y * .98 + z * .42 + x * .22 + 2.8 * noise(x / 24, y / 17, z / 14));
      const patch = noise(z / 9, y / 11, x / 13);
      const weight = e * (out.far ? .35 : 1.26) * (low ? 1.08 : 1);
      out.nor[i] = (out.nor[i] ?? 0) + weight * (.15 * grain - .08 * patch);
      out.nor[i + 1] = (out.nor[i + 1] ?? 0) + weight * (.14 * striae - .12 * grain);
      out.nor[i + 2] = (out.nor[i + 2] ?? 0) + weight * (.1 * grain + .1 * patch);
      out.shade[k] = (out.shade[k] ?? 1) * (1 - .086 * e + weight * (.113 * grain + .087 * striae));
    }
    // The marble is marked just in front of the standing man's left ear.
    if (!low && x > 40 && y < 1 && y > -39 && z > 20) {
      const streak = spot((y + 20) / 8, (z - 35 - .28 * y) / 4) + spot((y + 18) / 7, (z - 44 - .31 * y) / 3.7);
      out.shade[k] = (out.shade[k] ?? 1) * (1 - .46 * streak);
    }
    const line = spot((u - 30) / 14, (y - .6) / 1.8);
    out.shade[k] = (out.shade[k] ?? 1) * (1 - .05 * line * front);
  }
}

export function heads(out: Out): void {
  out.part('highHead', () => { place(out, [-157, 2382, 18], turn(-55, 4.7, -2.8), 1.54, () => { head(out, false); }); });
  out.part('lowHead', () => { place(out, [773, 989, -178], turn(-84, -6.5, -1), 1.52, () => { head(out, true); }); });
}
