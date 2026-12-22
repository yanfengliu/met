/** The broken face of 25.116. In the portrait the bridge has sheared off,
 * the left eye is bruised across the iris, the other eye has a deep pupil
 * and a chip runs from its lower lid into the cheek. */
import { bell, place, spot, sweep, turn } from './carve.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { mix, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { helmet } from './warrior-helmet.js';

function damage(x: number, y: number): number {
  const pit = noise(x / 3.3, y / 4.1);
  const bridge = smooth(5, -4, y) * smooth(-48 + 3 * pit, -41.7, y);
  const centre = .8 + .097 * y + 1.3 * Math.sin(.23 * y);
  const w = 4.4 + 11.7 * smooth(-6, -38, y) + 1.73 * pit;
  return bridge * smooth(w + 2.9, w - 1.9, Math.abs(x - centre));
}

function chip(x: number, y: number): number {
  const bruise = spot((x + 26 - .3 * (y + 64)) / 8.1, (y + 64) / 11.1);
  const cheek = spot((x - 20) / 4.2, (y + 40) / 4.4);
  const chin = spot((x - 11) / 12, (y + 88 - .12 * x) / 5);
  const tear = spot((x + 35 + .36 * (y + 9)) / 2.4, (y + 10) / 5.6);
  const eye = spot((x - 31) / 14.2, (y - 3 - .14 * (x - 30)) / 10);
  return Math.min(1.3, 1.21 * bruise + .87 * cheek + .59 * chin + .78 * tear + .92 * eye);
}

function planes([x, y, z]: V3): V3 {
  // Full cheeks and fine unparted lips survive below the break.
  const q = Math.abs(x), broad = spot(x / 45, (y + 49) / 41);
  const lip = spot(x / 24, (y + 56) / 13);
  const u = x * (1 + .051 * broad + .064 * lip);
  if (z < 22) {
    const a = Math.atan2(x, -z - 15);
    const edge = -24 + .14 * q + 3.7 * Math.cos(a * 12);
    const twirl = 12 * a + .06 * y - .38 * Math.sin(.15 * y + a * 5);
    const fringe = smooth(-13, -57, z) * smooth(edge - 4, edge + 4, y) * smooth(24, 6, y);
    const depth = fringe * (10 + 1.8 * Math.sin(twirl) - 3.3 * bell(Math.cos(twirl) / .24)
      + 1.3 * noise(x / 5, y / 5, z / 6));
    return [u + depth * Math.sin(a), y, z - depth * Math.cos(a)];
  }
  const eye = spot((q - 29) / 19, y / 8);
  const brow = 13.2 + 3.8 * bell((q - 30) / 16) - 3 * smooth(38, 54, q);
  const radius = Math.hypot(q - 28, y - .1);
  const pupil = 2.64 * bell(radius / 2.27) + 1.28 * bell((radius - 5.7) / 1.12);
  let v = z + (
    2.4 * spot((q - 32) / 22, (y - brow) / 8)
    - 1.1 * spot((q - 42) / 10, (y - 8) / 4.1)
    + 2.8 * spot((q - 42) / 24, (y + 29) / 26)
    + 1.7 * spot(x / 27, (y + 76) / 8) - pupil
    + 1.5 * spot((q - 34) / 17, (y + 5.5) / 1.79)
    - 1.6 * spot((q - 24) / 6, (y + 56) / 6)
  );
  const tool = .37 * noise(x / 1.68, y / 1.53) + .46 * noise(x / 4.5, y / 2.9, 17);
  const rough = chip(x, y);
  v = mix(v, 75.8 - .019 * y + .054 * x + tool * 1.12, damage(x, y));
  v += rough * (tool * 1.63 - 1.85) - 2.9 * spot((x + 26) / 6.4, (y + 63) / 10.5)
    + .135 * noise(x / 2.7, y / 3.8, z * .13);
  const f = smooth(26, 52, z);
  return [u, y + f * ((.021 * (q - 31) - .136 * y) * eye + .054 * (y + 56) * lip), mix(z, v, f)];
}

function face(o: Out): void {
  const start = o.vertexCount;
  visage(o, { sampling: 1.05, distant: 1.36, polished: true, trace: true, width: 1.014,
    jaw: .053, brow: 1.23, young: .045, bridge: .36, smile: .11, parted: .11, bow: .61, planes });
  for (let i = start; i < o.vertexCount; i++) {
    const x = o.pos[i * 3] ?? 0, y = o.pos[i * 3 + 1] ?? 0, z = o.pos[i * 3 + 2] ?? 0;
    if (z < 32) continue;
    const iris = Math.hypot(Math.abs(x) - 28, y - .1);
    const pupil = .65 * bell(iris / 1.8) + .35 * bell((iris - 5.7) / .95);
    const chipShade = .34 + .31 * noise(x / 1.5, y / 2.31);
    const wear = .14 * damage(x, y) + chip(x, y) * chipShade;
    const deep = .22 * spot((Math.abs(x) - 18) / 7, (y - 2) / 4.7);
    o.shade[i] = (o.shade[i] ?? 1) * (1 - smooth(32, 55, z) * (pupil + deep + wear));
  }
}

function temples(o: Out): void {
  for (const side of [-1, 1]) {
    // The small rolled ends between the rim and the upper ear.
    for (let i = 0; i < (o.far ? 2 : 4); i++) {
      const z = 25 - 8 * i;
      sweep(o, [[side * 59, 26, z + 4, 6.3], [side * 68, 17, z, 7.1],
        [side * 69, 10 - 2 * i, z + 5, 6.7], [side * 66, 6 - 2 * i, z + 11, 5.3],
        [side * 54, 11 - 2 * i, z + 13, 3.3]], { sides: [5, 10], steps: 2 });
    }
  }
}

export function warriorHead(o: Out): void {
  place(o, [-201, 2024, -35], turn(17.7, 23.5, -2.93), 1.22, () => {
    o.part('face', () => { face(o); });
    o.part('temples', () => { temples(o); });
    o.part('helmet', () => { helmet(o); });
  });
}
