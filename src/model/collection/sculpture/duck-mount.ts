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
  // Keep a whole number of samples on each egg. The columns on either
  // side turn inward at the bottom of the U and follow the sunken line
  // between the convex centre and its raised rim.
  shell(out, out.far ? 108 : 288, out.far ? 4 : 9, (a, t) => {
    const phase = (a + Math.PI / 18) % (Math.PI / 9) - Math.PI / 18;
    const u = Math.abs(phase) * 18 / Math.PI;
    const edge = .958 - .49 * (1 - t) ** 3;
    const b = a - phase * (1 - edge) * smooth(1, .72, u);
    const cap = Math.sin(t * Math.PI) ** .58;
    const egg = Math.sqrt(Math.max(0, 1 - (u / .61) ** 2));
    const rim = bell((u - .75) / .091);
    const dart = smooth(.842, 1, u) * (1.14 - .48 * t);
    const r = 118 + 12.2 * t + cap * (11 + 10 * egg + 8.1 * rim + 8.3 * dart);
    const y = 345 + 48 * t + cap * (3.9 * u - 3.1);
    return [r * Math.sin(b), y, r * Math.cos(b)];
  }, (a, t) => {
    const u = Math.acos(Math.cos(a * 18)) / Math.PI;
    return .94 + .17 * bell((u - .75) * 10) - .5 * bell((u - .63) * 13)
      - .42 * bell((u - .875) * 14) - .13 * (1 - t);
  });
  // Broad curled leaves and narrow darts emerging behind them. Two
  // returning veins turn up towards the base of the lip from each flank.
  shell(out, out.far ? 100 : 320, out.far ? 5 : 10, (a, t) => {
    const u = Math.acos(Math.cos(a * 20)) / Math.PI;
    const k = Math.sin(t * Math.PI) ** .68;
    const tip = bell(u / .43), dart = bell((u - 1) / .14);
    const fold = 1.9 * Math.cos((u - .36 * t) * 19) * bell((u - .45) / .28);
    const roll = bell((t - .8) / .149) * tip;
    const edge = bell((u - .755) / .092);
    const ridge = fold + 4.6 * tip + 6.8 * dart + 2.7 * edge - 3.8 * bell((u - .608) / .084);
    const r = 141 - 14 * t + k * (16.9 + ridge) + 11.3 * roll;
    const y = 58 + t * (37 + 6.5 * tip - 3.9 * dart) - 2.7 * roll;
    return [r * Math.sin(a), y, r * Math.cos(a)];
  }, (a, t) => {
    const u = Math.acos(Math.cos(a * 20)) / Math.PI;
    return 1 - .49 * bell((u - .608) * 9) - .24 * bell((u - .875) * 13)
      - .23 * bell((t - .67) / .15) * bell(u * 3);
  });
  // The interruptions between the long beads are groups of three, with
  // the innermost reel turned slightly larger than the two next to it.
  shell(out, out.far ? 96 : 288, out.far ? 3 : 5, (a, t) => {
    const u = Math.acos(Math.cos(a * 16)) / Math.PI;
    const bead = Math.sqrt(smooth(.665, .455, u));
    const reel = bell((u - .78) * 15) + 1.06 * bell((u - 1) * 17);
    const relief = 3.3 + 10.8 * bead + 8.9 * reel;
    const r = 155 + relief * Math.sin(Math.PI * t) ** .67;
    return [r * Math.sin(a), 51.5 + (t - .5) * (10 + relief * .31), r * Math.cos(a)];
  }, a => {
    const u = Math.acos(Math.cos(a * 16)) / Math.PI;
    return 1 - .46 * bell((u - .66) * 14) - .36 * bell((u - .89) * 15);
  });
}

function lily(out: Out): void {
  const light = [5, 8] as const;
  sweep(out, [[-112, 243, 65, 8], [-91, 219, 105, 8], [-58, 203, 135, 7], [0, 195, 150, 8],
    [58, 203, 135, 7], [91, 219, 105, 8], [112, 243, 65, 8]], { sides: light });
  sweep(out, [[-103, 217, 81, 8], [-66, 189, 108, 8], [-35, 141, 127, 8], [0, 128, 135, 8],
    [35, 141, 127, 8], [66, 189, 108, 8], [103, 217, 81, 8]], { sides: light });
  sweep(out, [[0, 134, 130, 8], [0, 164, 142, 8], [0, 181, 155, 9], [0, 199, 156, 6]], { sides: light });
  // The two side buds open out and down from the central bulb. The small
  // calyx turns towards the viewer, over the loop of the lower stem.
  oval(out, [0, 164, 153], [14, 18, 17], turn(0, -23), [5, 10]);
  for (const s of [-1, 0, 1]) {
    place(out, [26 * s, s ? 180 : 213, 150], turn(17 * s, 24, -s * 114), 1.12, () => {
      loft(out, [
        [0, -28, 0, 6, 7], [0, -15, 0, 17, 17], [0, 2, 0, 22, 22],
        [0, 16, 1, 20, 19], [0, 25, 3, 12.6, 12.5], [0, 30, 6, 3, 3],
      ], [6, 20], ([x, y, z], a, t) => {
        const phase = 5 * a + 1.24 * t - s * .58;
        const foot = Math.sin(Math.PI * t);
        const vein = Math.cos(phase);
        const groove = bell(Math.cos(.5 * phase) * 4.3);
        const depth = 1 + (.108 * vein - .184 * groove + .084 * noise(x / 8, y / 11, z / 8)) * foot;
        return [x * depth, y + 4 * vein * t ** 2, z * depth];
      }, (a, t) => 1 - .42 * bell(Math.cos(2.5 * a + .62 * t - s * .29) * 4.3), 2);
    });
  }
}

function chick(out: Out): void {
  loft(out, [
    [0, 126, 169, 4, 2], [0, 140, 164, 22, 19], [0, 161, 152, 32, 31],
    [0, 184, 149, 39, 32], [0, 215, 152, 36, 33], [0, 239, 155, 26, 28],
    [0, 251, 162, 16, 18], [0, 264, 171, 17, 17], [0, 275, 175, 22, 23],
    [0, 288, 176, 23, 24], [0, 300, 176, 18, 21], [0, 308, 177, 12, 12],
    [0, 311, 178, 5, 5],
  ], [11, 24], ([x, y, z], a, t) => {
    const d = (3.6 * noise(x / 8, y / 13, z / 8) + 2.5 * noise(x / 4, y / 6, z / 4)
      - 2 * bell(Math.cos(a * 5 + y / 20) * 5)) * Math.sin(t * Math.PI);
    return [x + d * Math.sin(a), y, z + d * Math.cos(a)];
  }, undefined, 3);
  place(out, [0, 301, 185], basisFrom([0, 1, .54], [-1, 0, 0]), .59, () => { bill(out, 1, 20); });
  for (const s of [-1, 1]) {
    // The tail flares over the two legs. Its tips are picked out along
    // the breast with a second, much shorter layer of scored down.
    vane(out, { start: [s * 7, 171, 165], end: [s * 8, 122, 182], width: 13, arch: 0 }, 2, false);
    if (!out.far) for (let i = 0; i < 2; i++) {
      vane(out, { start: [s * (12 + i * 11), 211, 169], end: [s * (7 + i * 12), 149 + i * 13, 180],
        width: 11.3, arch: s * 1.8 }, i, false);
    }
    oval(out, [21 * s, 290, 179], [3.6, 3.8, 3.4], undefined, [5, 9]);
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
      const end = [(95 - 2.6 * i * i) * s, 275 - 17.4 * i, 113 + 5.4 * i] as const;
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
