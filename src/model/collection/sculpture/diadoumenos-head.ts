/** The antique head is inclined towards the athlete's right shoulder.
 * The ribbon passes above the temples, with waves escaping below the hem. */
import { bell, place, shell, spot, turn } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';
import { visage } from './portrait.js';

import { crown, droop, temples } from './diadoumenos-crown.js';
import { distantFace, planes } from './diadoumenos-face.js';

function band(o: Out): void {
  const sections = o.far
    ? [[-5.2, 0], [.37, .014], [1.07, .079], [1.85, .26], [2.29, .82], [2.36, 1]]
    : [[-5.2, 0], [-1.17, .004], [.28, .021], [.88, .062], [1.53, .19], [1.98, .46], [2.27, .83], [2.37, 1]];
  const n = o.far ? 30 : 117;
  shell(o, n, sections.length - 1, (a, t) => {
    const [r = 0, q = 0] = sections[Math.round(t * (sections.length - 1))] ?? [];
    const s = Math.sin(a), c = Math.cos(a), erosion = noise(s * 12, c * 14, q * 3);
    const chip = smooth(.42, 0, q) * bell((a - .636) / .071);
    const y = droop(a) + q * (24.7 + s * 1.1) + .46 * erosion + 1.03 * chip;
    const w = 72.71 + r + .94 * q + .39 * erosion - 1.14 * chip;
    const d = 90.72 + r - 1.5 * q + .33 * erosion - 1.3 * chip;
    const f = mix(c, Math.max(0, c) ** .72, smooth(0, .43, c));
    const z = -11.73 + f * d;
    return [w * s, y, z];
  }, (a, t) => 1 - .09 * bell(t / .23) - .14 * bell((1 - t) / .27) + .013 * Math.cos(a));
}

// The ear appears behind the hanging curl in DT11982. The outer rim,
// folded inner ridge and the hollow beneath are joined to the lobe.
function ear(o: Out, side: number): void {
  const sections = o.far
    ? [[.39, -8], [.93, -3], [1, 2.1], [.8, 5.3], [.09, 1.1]]
    : [[.45, -8], [.88, -4.7], [.98, -1], [1, 1.8], [.982, 4.3],
      [.91, 6], [.847, 6.23], [.794, 5.24], [.711, 2], [.621, 1.33],
      [.524, 2.12], [.46, 3], [.34, 2.07], [.245, .81], [.147, .38], [.041, .14]];
  place(o, [side * 73.46, -11.2, -9.3], turn(78 * side, 6.5, -9.4 * side), 1, () => {
    const n = o.far ? 8 : 31;
    shell(o, n, sections.length - 1, (a, t) => {
      const [r = 0, z = 0] = sections[Math.round(t * (sections.length - 1))] ?? [];
      const y = -22.3 * r * Math.cos(a), x = r * Math.sin(a) * (13.44 + .17 * y) + side * .172 * y;
      const u = side * x;
      const rim = smooth(-.83, 2.9, z), worn = noise(x / 3.3, y / 2.97, z / 4.5);
      const bowl = spot((u + 2.4) / 5.16, (y + 1) / 10);
      const lobe = spot((u + 1.9) / 8.9, (y + 16) / 6.7);
      const flap = spot((u + 7.3) / 4.25, (y + 6.3) / 6.9);
      const chip = spot((u - 6) / 5, (y - 15) / 4) * smooth(1, 4, z);
      return [x, y, z * (1 - .37 * lobe) - 1.32 * bowl + smooth(-6, 0, z) * (6.28 * flap + 1.7 * lobe + 2.46 * bowl + .68 * worn) -
        4.46 * spot((u + 10.6) / 4.61, (y - .53) / 4.43) - rim * 1.34 * spot((u - 5) / 4, (y + 5) / 6) -
        (1.96 + 1.74 * worn) * chip];
    }, (a, t) => .918 - .41 * smooth(.52, .91, t) + .027 * Math.sin(3 * a));
  });
}

export function head(o: Out): void {
  place(o, [-34.5, 1711, 102], turn(-37.5, 19.7, 6.1), 1.166, () => {
    o.part('head', () => {
      const first = o.vertexCount;
      if (o.far) distantFace(o);
      else visage(o, {
        sampling: .944, polished: true, trace: true, coveredEars: true,
        width: .998, jaw: -.013, brow: 1.07, bridge: .963,
        parted: .55, bow: 1.04, smile: -.054, worn: .41, planes,
      });
      ear(o, -1);
      ear(o, 1);
      for (let i = first; i < o.vertexCount; i++) {
        const u = o.pos[i * 3] ?? 0, x = Math.abs(u);
        const y = o.pos[i * 3 + 1] ?? 0, z = o.pos[i * 3 + 2] ?? 0;
        if (z < 33) continue;
        const eye = spot((x - 28.5) / 17, (y + 1.5) / 7.3);
        const lip = spot(x / 18, (y + 56.54) / 1.81);
        const crease = spot((x - 10.4) / 3.31, (y + 40.04) / 1.03);
        const chip = spot((u - 23.3) / 3.49, (y - 15 - .31 * (u - 24)) / 1.78);
        const trace = spot((x - 19.4) / 4.2, (y + 57.3) / 2.1);
        o.shade[i] = (o.shade[i] ?? 1) * (1 - .287 * eye - .086 * lip - .43 * crease - .27 * chip - .29 * trace);
      }
    });
    o.part('fillet', () => { band(o); });
    o.part('hair', () => {
      crown(o);
      temples(o);
    });
  });
}
