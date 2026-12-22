/** Repairs in the marble Amazon. DP278758 gives the narrow seam by
 * the four tracks and DP277772 the dark end of the forearm and the
 * wear at the knees, ankle and toes. Work in the carver's millimetres. */
import { bell, spot } from './carve.js';
import type { Built } from './out.js';
import { clamp, noise, smooth } from './vec.js';

function joints(x: number, y: number, z: number, grain: number): number {
  const side = smooth(-134, -193, x) * smooth(13, 104, z) * smooth(1244, 1326, y) * smooth(1617, 1531, y);
  const seam = .62 * (x + 235) + .78 * (z - 105) - 34 - .018 * (y - 1477);
  const flank = side * bell((seam + 1.8 * grain) / 2.6);
  const neck = smooth(75, 3, x) * smooth(-191, -135, x)
    * bell((y - 1632 + .19 * (x + 99) + 3.1 * grain) / 4.1);
  const wrist = smooth(1947, 1996, y) * bell((x + 145 - .04 * (z - 58) + 1.3 * grain) / 2.7);
  const shoulder = smooth(1747, 1648, y) * smooth(-221, -302, x)
    * bell((y - 1709 - .46 * (x + 339) + 3 * grain) / 3.3);
  const ankle = smooth(-.5, -92, z) * smooth(-145, -16, x)
    * bell((y - 245 + .26 * x + 5.6 * grain) / 5.3);
  return .43 * flank + .25 * neck + .19 * wrist + .15 * shoulder + .27 * ankle;
}

export function amazonWear(built: Built): Built {
  const { position, normal } = built.mesh;
  const { colour, finish } = built;
  for (let j = 0; j < position.length; j += 3) {
    const x = (position[j] ?? 0) * 1000, y = (position[j + 1] ?? 0) * 1000, z = (position[j + 2] ?? 0) * 1000;
    const grain = noise(x / 4, y / 3.4, z / 3.6);
    const scratch = noise(x / 12, y / 16, z / 12);
    const cloud = noise(x / 43, y / 47, z / 32);
    const vein = noise(x / 104, y / 151, z / 86);
    const face = smooth(1620, 1780, y) * smooth(-270, -191, x) * smooth(1958, 1883, y);
    const foot = smooth(308, 156, y) * smooth(75, 106, y) * smooth(156, 56, x);
    const knee = smooth(66, 148, z) * (spot((x + 242) / 79, (y - 661) / 89)
      + spot((x + 64) / 78, (y - 592) / 82));
    const skirt = smooth(701, 801, y) * smooth(1344, 1139, y) * smooth(107, -6, x);
    const abraded = .43 + .35 * knee + .42 * foot + .15 * skirt - .18 * face;
    const pits = smooth(.54, 1.35, -.74 * scratch - .81 * grain - .49 * cloud);
    const calcium = smooth(.28, 1.3, .73 * cloud + .74 * scratch + .53 * grain);
    const stain = smooth(.17, .98, .75 * vein - .98 * cloud + .37 * grain);
    const broken = smooth(131.2, 140.1, z) * smooth(117, 139, x) * smooth(198, 178, x)
      * smooth(1222, 1243, y) * smooth(1315, 1296, y) * smooth(-.2, .68, normal[j + 2] ?? 0);
    const edge = smooth(1254, 1261, y + .13 * (x - 156));
    const cut = broken * (.55 - .08 * grain + .056 * edge);
    const loss = joints(x, y, z, scratch) + abraded * (.34 * pits - .106 * calcium);
    const shade = 1.012 + .064 * vein + .066 * cloud + .042 * scratch + .062 * grain - loss - cut;
    const wash = abraded * stain;
    colour[j] = clamp((colour[j] ?? 0) * (shade - .037 * wash - .044 * broken), 0, 1);
    colour[j + 1] = clamp((colour[j + 1] ?? 0) * (shade - .095 * wash), 0, 1);
    colour[j + 2] = clamp((colour[j + 2] ?? 0) * (shade - .165 * wash + .043 * broken), 0, 1);
    const k = j / 3 * 2;
    finish[k] = clamp((finish[k] ?? .5) + .127 * pits + .29 * broken + .027 * cloud - .049 * face, .36, .89);
  }
  return built;
}
