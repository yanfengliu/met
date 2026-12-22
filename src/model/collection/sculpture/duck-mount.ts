/** The 16¼-inch Siena marble base of 22.61 is measured separately from the
 * bronze above. Three ducklings alternate with stylised water lilies. */
import { bell, centre, loft, oval, place, shell, sweep, turn } from './carve.js';
import type { Ring } from './carve.js';
import { bill, vane } from './duck-bird.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { patina } from './pool-figures.js';
import { basisFrom, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';

const bearings = [60, -60, 180] as const;

/** Outlet centres in metres from the bottom centre of the marble drum.
 * The ducklings face +60°, −60° and 180°. The mother faces +61° above
 * them, after fitting the upper bronze and offsetting it by (+39,+19) mm. */
export const DUCK_SPOUTS: readonly V3[] = [
  [.16435, .30995, .0949], [-.16435, .30995, .0949], [0, .30995, -.1898],
  [.1662, 1.12995, .103],
];

function cylinder(out: Out): void {
  const band = (h: number, r: number): Ring => [0, h, 0, r, r];
  const turned = [
    band(0, 175), band(2, 177), band(41, 177), band(44, 175), band(44.5, 160),
    band(48, 156), band(57, 156), band(60, 150), band(68, 143), band(84, 136),
    band(95, 132), band(100, 131), band(103, 127), band(107, 123), band(114, 120),
  ];
  if (!out.far) for (let i = 1; i < 25; i++) turned.push(band(114 + i * 8.68, 120));
  turned.push(band(331, 120), band(337, 122), band(340, 126), band(345, 126),
    band(348, 123), band(357, 122), band(389, 130), band(393, 145), band(395, 148),
    band(409, 148), band(411, 146), band(412.75, 141));
  if (!out.far) for (let r = 126; r > 0; r -= 18) turned.push(band(412.75, r));
  loft(out, turned, [34, 80], undefined, undefined, 1);
}

// The ornaments run around the marble, with concave bronze between reliefs.
// Their rims sink under the marble to hide the attachment on the original.
function bands(out: Out): void {
  // Egg-and-dart under the top plate.
  shell(out, out.far ? 90 : 252, out.far ? 4 : 11, (a, t) => {
    const u = Math.acos(Math.cos(a * 18)) / Math.PI;
    const q = Math.sin(t * Math.PI) ** .59, s = u / (.36 + .29 * t);
    const egg = Math.sqrt(Math.max(0, 1 - s * s));
    const rim = bell((u - .5 - .3 * t) / .089);
    const dart = smooth(.82, 1, u) * (1 - .47 * t);
    const r = 119 + 9 * t + q * (9.4 + 10.8 * egg + 7.6 * rim + 6.1 * dart);
    return [r * Math.sin(a), 346 + t * 48 + q * (3 * u - 2), r * Math.cos(a)];
  }, (a, t) => .98 - .42 * bell((Math.acos(Math.cos(a * 18)) / Math.PI - .4 - .28 * t) * 12));
  // Upright overlapping leaves above the bottom moulding.
  shell(out, out.far ? 96 : 240, out.far ? 4 : 11, (a, t) => {
    const q = Math.sin(t * Math.PI) ** .75;
    const phase = a * 24 + .36 * Math.sin(6 * t);
    const u = Math.cos(phase), fold = Math.cos(phase * 3 + 2 * Math.sin(t * Math.PI));
    const ridge = 4.2 * u + 1.8 * fold + 5.6 * bell((u - .45) / .23);
    const r = 140 - 14 * t + q * (21 + ridge) + 4.8 * bell((t - .77) * 8);
    const y = 57 + 39 * t + (u * 3.6 + 2 * fold) * q * t;
    return [r * Math.sin(a), y, r * Math.cos(a)];
  }, a => .79 + .21 * Math.cos(24 * a));
  // Bead and reel on the foot.
  shell(out, out.far ? 96 : 224, out.far ? 3 : 5, (a, t) => {
    const u = Math.acos(Math.cos(a * 16)) / Math.PI;
    const bead = Math.sqrt(smooth(.7, .48, u));
    const reel = bell((u - .857) * 16);
    const relief = 3.5 + 8.9 * bead + 8.4 * reel;
    const r = 155 + relief * Math.sin(Math.PI * t) ** .58;
    return [r * Math.sin(a), 51 + (t - .5) * (13.5 + relief * .28), r * Math.cos(a)];
  }, a => 1 - .37 * bell((Math.acos(Math.cos(a * 16)) / Math.PI - .7) * 11));
}

function lily(out: Out): void {
  const light = [5, 8] as const;
  const n = [6, 13] as const;
  sweep(out, [[-112, 243, 65, 8], [-91, 219, 105, 8], [-58, 200, 135, 7], [0, 185, 149, 8],
    [58, 200, 135, 7], [91, 219, 105, 8], [112, 243, 65, 8]], { sides: light });
  sweep(out, [[-103, 217, 81, 8], [-66, 189, 108, 8], [-35, 144, 127, 8], [0, 135, 133, 8],
    [35, 144, 127, 8], [66, 189, 108, 8], [103, 217, 81, 8]], { sides: light });
  sweep(out, [[0, 134, 130, 8], [0, 164, 142, 8], [0, 181, 155, 9], [0, 199, 156, 6]], { sides: light });
  for (const s of [-1, 0, 1]) {
    const dir = s * 114;
    place(out, [29 * s, s ? 161 : 198, 151], turn(0, 24, dir), 1.13, () => {
      loft(out, [
        [0, -27, 0, 7, 8], [0, -11, 0, 20, 19], [0, 2, 0, 24, 23],
        [0, 15, 1, 21, 18], [0, 25, 3, 13, 12], [0, 32, 6, 3, 3],
      ], n, ([x, y, z], a, t) => {
        const depth = 1 + (.15 * Math.cos(5 * a + t) + .075 * noise(x / 8, y / 11, z / 8)) * Math.sin(Math.PI * t);
        return [x * depth, y, z * depth];
      }, undefined, 2);
      if (out.far) return;
      for (const side of [-1, 1]) {
        sweep(out, [[side * 4, -21, 9, 2], [side * 13, -6, 18, 3], [side * 12, 11, 19, 2.2],
          [side * 5, 23, 14, 2], [0, 29, 11, 1]], { sides: [4, 6], steps: 2 });
      }
    });
  }
}

function chick(out: Out): void {
  loft(out, [
    [0, 126, 169, 4, 2], [0, 140, 164, 22, 19], [0, 161, 152, 32, 31],
    [0, 184, 149, 38, 32], [0, 215, 152, 35, 33], [0, 239, 155, 26, 28],
    [0, 251, 162, 16, 18], [0, 264, 171, 17, 17], [0, 275, 175, 23, 24],
    [0, 288, 176, 24, 25], [0, 300, 176, 20, 21], [0, 308, 177, 12, 12],
    [0, 311, 178, 5, 5],
  ], [11, 23], ([x, y, z], a, t) => {
    const d = (4.7 * noise(x / 8, y / 13, z / 8) + 2.7 * noise(x / 4, y / 6, z / 4)
      - 2.2 * bell(Math.cos(a * 5 + y / 20) * 5)) * Math.sin(t * Math.PI);
    return [x + d * Math.sin(a), y, z + d * Math.cos(a)];
  }, undefined, 4);
  place(out, [0, 301, 185], basisFrom([0, 1, .54], [-1, 0, 0]), .59, () => { bill(out, 1, 20); });
  for (const s of [-1, 1]) {
    // The tail flares over the two legs. Its tips are picked out along
    // the breast with a second, much shorter layer of scored down.
    vane(out, { start: [s * 7, 171, 165], end: [s * 8, 122, 182], width: 13, arch: 0 }, 2, false);
    if (!out.far) for (let i = 0; i < 2; i++) {
      vane(out, { start: [s * (12 + i * 11), 211, 169], end: [s * (7 + i * 12), 149 + i * 13, 180],
        width: 11.3, arch: s * 1.8 }, i, false);
    }
    oval(out, [22 * s, 289, 178], [3.2, 4, 3.5], undefined, [5, 9]);
    sweep(out, [[14 * s, 161, 152, 7], [16 * s, 133, 156, 5.8], [18 * s, 106, 155, 5.2],
      [12 * s, 95, 147, 4.8]], { sides: [5, 9], steps: 2 });
    oval(out, [13 * s, 93, 141], [13, 6.1, 18], turn(23 * s, -19), [5, 11]);
    if (!out.far) {
      for (let k = 0; k < 3; k++) {
        const r = (k - 1) * 7;
        sweep(out, [[13 * s, 97, 147, 2.6], [13 * s + r, 96, 137, 2.4],
          [8 * s + 1.41 * r, 92, 129, 1.5]], { sides: [4, 6], steps: 2 });
      }
    }
    // A bent wing against the side of the shaft and five stepped primaries.
    sweep(out, [[17 * s, 205, 153, 18], [32 * s, 227, 145, 16], [39 * s, 252, 135, 13],
      [35 * s, 271, 127, 11], [24 * s, 275, 116, 5]], { sides: [6, 13] });
    for (let i = 0; i < 5; i++) {
      const start = [26 * s, 243 - 11 * i, 154 + i] as const;
      const end = [(96 - 2.9 * i * i) * s, 271 - 17 * i, 112 + 5.4 * i] as const;
      vane(out, { start, end, width: 14.2, arch: s * 5.6, tip: .59 * s }, i, false);
    }
  }
}

export function duckMount(near: boolean): Built {
  const out = new Out('marble', !near);
  out.part('marble', () => { cylinder(out); });
  out.as('macmonnies', () => {
    out.part('mouldings', () => { bands(out); });
    for (const a of bearings) {
      out.part('lily', () => { place(out, centre, turn(a + 60), 1, () => { lily(out); }); });
      out.part('duckling', () => { place(out, centre, turn(a), 1, () => { chick(out); }); });
    }
  });
  return patina(out, .104);
}
