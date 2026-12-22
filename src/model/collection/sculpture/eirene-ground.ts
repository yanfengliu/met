import { bell, curve, place, shell, spow, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';
import { height } from './eirene-cloth.js';

function base(o: Out): void {
  const rim = [
    [0, -4], [.75, -2.35], [2.5, -.76], [5.2, -.2],
    [9.2, -.41], [12.5, -1.24], [13.64, -2.82], [14.1, -4.85],
  ];
  const m = o.far ? 5 : 12;
  o.part('plinth', () => o.as('grit', () => {
    shell(o, o.far ? 42 : 148, m, (a, t) => {
      const b = Math.sin(a), c = Math.cos(a);
      const v = curve(rim, t * 7, 0);
      const rock = 1.64 * noise(4 * b, 4 * c) + 1.38 * noise(b * 11, c * 11, t * 2) + .89 * noise(b * 31, c * 31, t * 6);
      const notch = smooth(.25, .98, c) * (bell((b + .15) / .13) + .7 * bell((b + .6) / .19));
      const d = curve(rim, t * 7, 1) + rock - 3.1 * notch;
      return [
        (91.5 + d) * spow(b, .72) - c * 1.55,
        v + (.53 * rock + .55 * noise(b * 45, c * 45)) * smooth(0, 4, v),
        (74 + d) * spow(c, .79) - b * 3.14 + 1.23,
      ];
    }, (a, t) => .91 + .09 * noise(Math.cos(a) * 16, Math.sin(a) * 16, t * 4),
    [[0, 0, 0], [0, 14.08, 0]]);
  }));
}

function sole(o: Out): void {
  const profile = [[12.5, .95], [16, 1], [18.3, .98], [19.46, .92], [20.23, .997], [22.3, 1.03], [23.9, .91]];
  const width = [[-35, .77], [-26, .85], [-4, .85], [14, .99], [28, 1], [35, .95]];
  shell(o, o.far ? 15 : 40, o.far ? 4 : 9, (a, t) => {
    const s = Math.sin(a), c = Math.cos(a);
    const z = 35 * spow(c, .67);
    const k = curve(profile, t * 6, 1) + .032 * noise(11 * c, 7 * s, t * 2);
    return [k * 14 * spow(s, .69) * height(width, z), curve(profile, t * 6, 0) + .41 * noise(s * 6, c * 3), k * z];
  }, (_a, t) => 1 - .13 * bell((t - .5) / .13));
}

/** The worn ends turn into the instep on the same surface. The displaced
 * ridges have individual lengths, heights and splay, shallowest where the
 * outer toes of the covered foot are lost under the hem. */
const footShape = [
  [20.6, 10.76, .5, 27.2], [23.23, 12.25, .76, 29.41], [25.48, 12.41, 1.43, 28.33],
  [27.92, 12.57, .72, 26.47], [30.44, 12.77, .52, 25.62], [34.5, 13.23, -.36, 25.83],
  [39.1, 13.71, -2.78, 24.12], [45.68, 13.84, -5.59, 22.85], [54.1, 14.85, -7.51, 19.4],
  [66.3, 11.75, -10.5, 16.53], [84.5, 9.94, -11, 15.5],
];
function foot(o: Out, covered: boolean): void {
  sole(o);
  // More samples along the front of the foot than on the buried heel.
  const steps = o.far ? 8 : 20;
  const rows = Array.from({ length: steps + 1 }, (_, j) => {
    const col = (k: number): number => curve(footShape, 10 * j / steps, k);
    return { y: col(0), width: col(1), z: col(2), length: col(3) };
  });
  shell(o, o.far ? 18 : 60, steps, (a, t) => {
    const row = rows[Math.round(steps * t)];
    if (!row) throw Error('No instep');
    const { y, width, z, length } = row;
    const h = a > Math.PI ? a - 2 * Math.PI : a;
    const angle = h * (.431 + .569 * (h / Math.PI) ** 2);
    const x = width * Math.sin(angle);
    const arch = Math.cos(angle);
    const u = x * (covered ? -1 : 1) * (1 + .11 * smooth(25, 35, y));
    const rise = smooth(21.3, 24.5, y) * smooth(35, 28.9, y);
    const toe = (lateral: number, spread: number, end: number, high: number): number =>
      end * bell((u - lateral) / spread) * bell((y - high) / 3.59);
    const tips = toe(7.24, 3.44, 6.7, 26.02) + toe(.74, 2.48, 4.75, 25.94)
      + toe(-3.93, 2.17, 4.36, 25.61) + (covered ? 0 : toe(-7.9, 1.85, 3.95, 25.75) + toe(-10.84, 1.71, 2.84, 25.42));
    const groove = bell((u - 3.62) / .78) + bell((u + 1.76) / .75)
      + (covered ? 0 : bell((u + 6.06) / .62) + .31 * bell((u + 9.68) / .81));
    const front = smooth(.05, .61, arch);
    const detail = tips + (.1 - 2.12 * groove) * rise
      + 1.48 * bell((u + 1.55) / 4.1) * bell((y - 38.77) / 9.8)
      - .85 * bell((y - 29.38 + .16 * u) / .86) * bell((u - 6.7) / 3.65)
      - .52 * bell((y - 28.6) / .86) * bell((u + .4) / 4.6);
    const d = z + length * spow(arch, 1 - .54 * smooth(42, 24, y) * front);
    return [x, y, d + front * (detail + .53 * noise(u / 2, y / 3))];
  }, (a, t) => .805 - .06 * noise(a * .79, t * 17));
}

export function ground(o: Out): void {
  base(o);
  o.part('advanced sandal', () => { place(o, [-50.8, 0, 17.2], turn(-32), 1, () => { foot(o, false); }); });
  o.part('covered sandal', () => { place(o, [39.8, 0, 18], turn(2.2), 1, () => { foot(o, true); }); });
}
