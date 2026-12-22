import { bell, type Marble, type Row } from './melvin-marble.js';
import { mix, smooth } from './vec.js';
import { station } from './milmore-stone.js';

/** Rings are crowded around the eyes, nostrils and lips. The head inclines
 * a little to the viewer's left. There is no pupil incised in this marble. */
const HEAD: readonly Row[] = [
  [1461, 588, 395, 42, 59], [1461, 618, 399, 80, 100], [1461, 658, 403, 94, 125],
  [1462, 691, 405, 94, 135], [1462, 704, 406, 93, 134], [1462, 716, 407, 91, 130],
  [1462, 723, 407, 91, 129], [1462, 731, 408, 91, 130], [1462, 748, 410, 90, 130],
  [1462, 764, 413, 87, 126], [1462, 774, 416, 84, 123], [1462, 781, 418, 82, 121],
  [1462, 789, 421, 80, 118], [1462, 805, 425, 76, 115], [1462, 813, 428, 73, 113],
  [1462, 818, 431, 71, 109], [1462, 825, 436, 68, 103], [1462, 836, 443, 63, 95],
  [1462, 848, 454, 55, 86], [1462, 861, 470, 40, 66], [1462, 870, 482, 25, 45],
  [1462, 875, 491, 7, 17],
];

function planes(x: number, y: number, z: number): number {
  const w = Math.abs(x), orbit = (w - 42) / 20;
  const v = y - 723;
  const arch = v + 25 - 5 * orbit ** 2;
  const brow = 5 * bell(arch / 10) * bell((w - 39) / 28);
  const well = -10.8 * bell((w - 37) / 26) * bell((v + 4) / 16);
  const eye = 8.6 * bell(orbit / .95) * bell((v + 2) / 11);
  const span = Math.max(0, 1 - orbit * orbit) ** .75;
  const line = v - 1.2 * orbit - 1.95 * orbit ** 2;
  const lid = smooth(1.12, .65, Math.abs(orbit)) *
    (3.15 * bell((line + 2.86 * span) / 4.25) - 2.34 * bell((line - .83) / 1.55)
      + 1.78 * bell((line - 5.18 * span) / 3.49) - 1.42 * bell((v + 10.3 - 4.2 * orbit ** 2) / 2.5));
  const corner = -3.7 * bell((w - 23) / 4.2) * bell((v - 1) / 4);
  const cheek = 9.3 * bell((w - 53) / 29) * bell((y - 753) / 25) - 3.1 * bell((w - 55) / 20) * bell((y - 800) / 19);
  const bridge = (13.1 * bell((y - 744) / 39) + 8.8 * bell((y - 762) / 26)) * bell(x / 14);
  const tip = 14.4 * bell(x / 12.7) * bell((y - 774) / 11) + 3.5 * bell(x / 5.6) * bell((y - 784) / 7.5);
  const ala = 13.1 * bell((w - 15) / 7.6) * bell((y - 774) / 9.4) - 2.5 * bell((w - 23) / 3.3) * bell((y - 774) / 9);
  const nostril = -5.2 * bell((w - 12) / 4.7) * bell((y - 781 + (w - 11) * .42) / 2.5);
  const bow = (2.8 * bell((w - 7) / 3.8) - 1.8 * bell(w / 3.8)) * bell((y - 797) / 10);
  const u = x / 28;
  const seam = y - 814 + .54 * bell((w - 12) / 6) - 1.6 * u ** 4;
  const lips = bell(u ** 2) * (4.42 * bell((seam + 3.9) / 4.92) - 3.25 * bell(seam / 1.51)
    + 4.1 * bell((seam - 5.24) / 5.19) - 1.52 * bell((seam - 12.2) / 4.2));
  const dimple = -2.9 * bell((w - 30) / 4.5) * bell((y - 817) / 4.8);
  const chin = 4.68 * bell(x / 26) * bell((y - 848) / 15);
  const plane = 537 - .0054 * x * x - .00000042 * x ** 4
    + 1.7 * bell((y - 687) / 32) - 3.1 * bell((y - 828) / 18);
  const shape = plane + brow + well + eye + lid + corner + .67 * cheek
    + bridge + tip + ala + nostril + .64 * bow + lips + dimple + chin;
  return mix(z, shape, smooth(82, 41, w) * smooth(638, 683, y) * smooth(867, 808, y) * smooth(443, 529, z));
}

function shadows(a: number, t: number, far: boolean): number {
  const r = station(HEAD, t * (HEAD.length - 1));
  const x = r[3] * Math.sin(a), w = Math.abs(x);
  const orbit = (w - 42) / 20, v = r[1] - 723;
  const eye = bell(orbit) * (.133 * bell((v + 4) / 14)
    + .28 * bell((v - 1.55 * orbit - 1.8 * orbit ** 2) / 1.7) + .16 * bell((v + 12 - 4.9 * orbit ** 2) / 2.6));
  const nose = .225 * bell((w - 12) / 5.9) * bell((r[1] - 781 + (w - 11) * .42) / 3.3);
  const lips = .222 * bell((x / 31) ** 2) * bell((r[1] - 814 + .54 * bell((w - 12) / 6) - 1.6 * (x / 28) ** 4) / 1.64);
  const worn = far ? .24 * bell(orbit) * bell((v - 1.2) / 5.1)
    + .23 * bell((x / 27) ** 2) * bell((r[1] - 814) / 3.5) : 0;
  return .975 - .18 * bell((t - .061) / .107) - Math.max(0, Math.cos(a)) * (eye + nose + lips + worn);
}

export function portrait(b: Marble): void {
  b.body(HEAD, 34, 126, {
    steps: 4, front: 'both', shade: (a, t) => shadows(a, t, b.far),
    carve: ([x, y, z], a, _t, row) => {
      const u = x - row[0];
      const jaw = Math.sin(a) ** 2 * 8 * bell((y - 831) / 32);
      const taper = .067 * bell((y - 828) / 42);
      return [x - taper * u + .022 * (y - 759), y - .034 * u - jaw, planes(u, y, z)];
    },
  });
  for (const sign of [-1, 1]) {
    const x = 1463 + sign * 90, y = 741 - sign * 4;
    const cavity = (a: number, t: number): number => bell((t - .445) / .242)
      * bell((Math.sin(a) - sign * .12) / .48) * Math.max(0, Math.cos(a));
    b.body([[x, y - 31, 428, 5, 7], [x + sign, y - 24, 434, 11, 11],
      [x + 2 * sign, y - 8, 439, 14, 15], [x + sign, y + 8, 440, 14, 14],
      [x, y + 26, 440, 10, 11], [x - sign * 2, y + 34, 437, 4, 5]], 6, 20, {
      steps: 3,
      carve: ([u, v, w], a, t) => [u, v, w - 10 * cavity(a, t)],
      shade: (a, t) => .9 - .39 * cavity(a, t),
    });
  }
}
