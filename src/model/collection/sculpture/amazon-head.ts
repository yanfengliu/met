/** The low brow, straight bridge and centre part in DP107594. */
import { bell, oval, place, spot, turn } from './carve.js';
import type { Out } from './out.js';
import { visage } from './portrait.js';
import { smooth } from './vec.js';
import type { V3 } from './vec.js';

function planes([x, y, z]: V3): V3 {
  const u = Math.abs(x), f = smooth(16, 54, z);
  const eye = spot((u - 30) / 25, y / 21);
  const lip = spot(x / 20, (y + 56) / 13);
  const chin = spot(x / 32, (y + 90) / 18);
  const cheek = spot((u - 45) / 23, (y + 38) / 29);
  const jaw = 1 - .16 * bell((y + 88) / 20) + .034 * bell((y + 46) / 26);
  const shadow = spot((u - 24) / 26, (y + 58) / 26);
  const grooves = 1.18 * spot(x / 3.7, (y + 45) / 5.2) - 1.02 * spot((u - 4.4) / 3.1, (y + 44) / 6);
  const mouth = -2.1 * spot((u - 15.6) / 6, (y + 60) / 7) - 1.2 * spot(x / 15, (y + 64) / 6);
  const nose = -2.4 * spot(x / 4.7, (y + 33) / 7) + 1.39 * spot((u - 7) / 4, (y + 29) / 7);
  return [x * (jaw + .021 * eye), y + .0027 * x * x * bell((y + 87) / 21)
    - 1.93 * lip - 1.9 * eye + 2.26 * spot((u - 16) / 9, (y + 58) / 9),
  z + f * (2.4 * chin + 2.7 * spot(x / 10, (y - 17) / 30) - 1.8 * eye + 1.2 * lip
    + 4.2 * cheek + 1.1 * bell((y - 48) / 27) + 1.7 * shadow + grooves + mouth + nose)];
}

// At the temple the locks are hand spans long, with smooth valleys bending
// through several centimetres. The rows of the net follow their curvature.
function comb(h: number, a: number): readonly [number, number] {
  const f = Math.min(a, Math.PI * 2 - a), q = a < Math.PI ? 1 : -1;
  const temple = bell((f - 1.42) / .85);
  const line = 43 + 4 * bell((f - .5) / .29) - 76 * smooth(.57, 1.61, f) - 12 * smooth(1.71, 2.47, f);
  const edge = h - line;
  if (edge < -22) return [h, 0];
  const zone = smooth(-22, 9, edge) * smooth(104, 73, h);
  const arc = 9.63 * f + .014 * h + .172 * q;
  const d = (2.86 + 3.25 * temple) * Math.sin(arc)
    + 1.07 * Math.cos(1.67 * arc + .16 * h) + 1.63 * q * Math.cos(.052 * h);
  const wave = .395 * (h + 9.4 * f + 14 * smooth(.68, 2.18, f)) + .55 * Math.sin(f * 3.46 + .073 * h);
  const lift = Math.sin(wave);
  const curl = (1.88 + 1.02 * temple) * lift - .75 * Math.cos(2 * wave + .12)
    - .55 * Math.sin(3 * wave + .44) - .62 * bell((lift + .97) / .29);
  const base = smooth(-11, 17, edge);
  const crown = smooth(98, 62, h);
  const knot = 9.6 * smooth(.55, 1.56, f) * bell((h - 21) / 62) + 6 * smooth(1.5, 2.56, f);
  const roll = 5.8 * bell((edge - 9) / 14) * temple;
  const part = 2.3 * bell(f / .086);
  const upper = (107 - h) * Math.sin(a);
  const amount = 9.67 + crown * (knot + curl + roll - part)
    + smooth(60, 92, h) * (2.26 + Math.sin(.4 * upper + Math.cos(a)));
  return [h + d * zone, base * amount];
}
export function amazonHead(o: Out): void {
  o.part('head', () => {
    place(o, [-130, 1833, 59], turn(-18, 5.7, 21.3), 1.149, () => {
      visage(o, { width: 1.06, jaw: -.028, brow: .56, bridge: 1.109,
        smile: .045, bow: .53, polished: true, trace: true, parted: 1.05, sampling: 1, distant: .82,
        worn: .17, comb, planes });
      oval(o, [5, -2, -106], [55, 43, 38], turn(0, 6, 14), [12, 35], ([x, y, z], a) =>
        [x, y + 1.22 * Math.cos(a * 9), z * (1 + .13 * Math.sin(.29 * y + a * 3.6))]);
    });
  });
}
