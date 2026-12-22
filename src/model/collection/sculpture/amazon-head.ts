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
  const jaw = 1 - .167 * bell((y + 88) / 25) + .012 * bell((y + 53) / 27);
  const shadow = spot((u - 24) / 26, (y + 58) / 26);
  const grooves = 1.18 * spot(x / 3.7, (y + 45) / 5.2) - 1.02 * spot((u - 4.4) / 3.1, (y + 44) / 6);
  const mouth = -1.4 * spot((u - 16.7) / 6, (y + 60) / 7) - .73 * spot(x / 14, (y + 61) / 8);
  const nose = 1.19 * spot(x / 5, (y + 33) / 6) + .34 * spot((u - 6) / 4, (y + 29) / 7)
    - 2.19 * spot((u - 10) / 4, (y + 34) / 5) + 1.31 * spot((u - 9) / 4.6, (y + 37) / 2.6);
  const rim = smooth(-98, -100, y) * .63;
  const aperture = spot((u - 30) / 18.7, y / 13);
  const lid = aperture * (1.19 * y / 4.4 - .31);
  const side = spot((u - 47) / 21, (y + 52) / 31);
  return [x * (jaw + .053 * eye + .012 * side - rim), y + .0011 * x * x * bell((y + 87) / 21)
    - 2.06 * lip + .87 * eye + lid - .63 * spot((u - 14) / 10, (y + 58) / 9),
  z + rim * (49 - z) + f * (2.37 * chin + 1.86 * side + 2.7 * spot(x / 10, (y - 17) / 30) - 1.37 * eye + 1.13 * lip + .52 * aperture
    + 4.48 * cheek + 1.1 * bell((y - 48) / 27) + 1.7 * shadow + grooves + mouth + nose)];
}

// At the temple the locks are hand spans long, with smooth valleys bending
// through several centimetres. The rows of the net follow their curvature.
function comb(h: number, a: number): readonly [number, number] {
  const f = Math.min(a, Math.PI * 2 - a), q = a < Math.PI ? 1 : -1;
  // The centre part is shared by the two sides. Carry the large curls
  // across a shallow wave and let a second, finer furrow join or divide
  // them at the brow and just in front of the ear.
  const temple = bell((f - 1.37) / .89);
  const part = smooth(0, .17, f), branch = q * part * smooth(Math.PI, 2.73, f);
  const sweep = smooth(.46, 1.68, f);
  const underArm = Math.max(0, -branch) * bell((f - 1.36) / .52);
  const line = 45 + 5.6 * bell((f - .4) / .24) - 82 * sweep + 26 * underArm - 11 * smooth(1.45, 2.51, f);
  const edge = h - line;
  if (edge < -22) return [h, 0];
  const zone = smooth(-22, 9, edge) * smooth(103, 74, h);
  const strand = .043 * h + 3.29 * f;
  const arc = 8.72 * f + .018 * h + .57 * branch + .8 * Math.cos(strand);
  const d = (2.31 + 2.89 * temple) * Math.sin(arc)
    + 1.09 * Math.cos(1.86 * arc + .071 * h) + 1.17 * branch * Math.cos(.063 * h);
  const w = .494 * (h + 9.3 * f + 22 * sweep) + .81 * Math.sin(3.22 * f + .088 * h)
    + .52 * Math.sin(arc * 1.2 + .036 * h) + branch * .98;
  const cleft = .29 * Math.cos(2.04 * w + 3.68 * Math.sin(strand - f) + .45 * f);
  const fork = .85 * Math.sin(1.47 * w - .64 * Math.sin(arc * .74)) * bell((h - 44 + f * 22) / 35);
  const v = Math.sin(w);
  const curl = (1.04 + .49 * temple) * (v - .41 * v * v + fork + cleft);
  const root = smooth(-16, 16, edge);
  const crown = smooth(99, 63, h);
  const knot = 10.6 * smooth(.55, 1.47, f) * bell((h - 12) / 62) + 7 * smooth(1.54, 2.56, f);
  const roll = 3.52 * bell((edge - 16) / 21) * temple;
  const upper = (128 - h) * Math.sin(a);
  const twist = .394 * upper + 1.47 * Math.cos(a) + .063 * (h - 95);
  const crest = smooth(64, 84, h) * (1.98 + .88 * Math.sin(twist) * smooth(108, 93, h));
  const depth = 10.1 + crown * (knot + 1.22 * curl + roll - 3 * bell(f / .08)) + crest;
  return [h + d * zone, root * (depth - 5.62 * underArm * bell((h - 7) / 38))];
}
export function amazonHead(o: Out): void {
  o.part('head', () => {
    place(o, [-113, 1836, 48], turn(-28.3, 1.9, 25.4), 1.149, () => {
      visage(o, { width: 1.056, jaw: -.034, brow: .31, bridge: 1.011,
        smile: .089, bow: .64, polished: true, trace: true, parted: 1.45, sampling: 1, distant: .82,
        worn: .29, coveredEars: true, comb, planes });
      oval(o, [1, -6, -109], [54, 45, 44], turn(0, 5, 4), [12, 44], ([x, y, z]) => {
        // Small rolled knot. Wind the furrow into the centre and fade it
        // before reaching the pole so it cannot pinch into a star.
        const r = Math.hypot(x, y), angle = Math.atan2(x, y);
        const k = .389 * r + 2 * angle + .64 * Math.cos(3 * angle + .063 * z);
        const curl = .069 * Math.sin(k) - .013 * Math.cos(k * 2);
        const s = 1 + curl * smooth(1, 18, r) - .19 * bell(r / 9);
        return [x * s, y * s + .57 * Math.sin(x * .22 + .034 * z), z * s];
      });
    });
  });
}
