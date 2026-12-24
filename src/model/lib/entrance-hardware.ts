/** Glazed Fifth Avenue leaves. The Met's door screen in exterior.md S8 shows paired straight pulls, .30 m long from
 * .74 m over the sill, and narrow stops. The 24 mm grips, standoffs, screws and profiles are estimates in metres. */
import { CylinderGeometry, Matrix4, Vector3 } from 'three';

import type { MeshBuilder, V2, V3 } from './builder.js';
import { sweepInto } from './sweep.js';

/** The heights of a pull's two ends. */
const PULL = [0.75, 1.03] as const;

export function entranceHardware(b: MeshBuilder, left: boolean, x0: number, x1: number, y0: number, y1: number, z: number, t: number, bar: number): void {
  const grip = left ? x1 - bar * .5 : x0 + bar * .5;
  // Six steps round each bend keep it within 0.4 mm of the round, a pixel from the nearest eye.
  const section = Array.from({ length: 16 }, (_, i): V2 => [.012 * Math.cos(i * Math.PI / 8), .012 * Math.sin(i * Math.PI / 8)]);
  for (const side of [-1, 1]) {
    const face = z + side * t / 2;
    const Z = (out: number): number => face + out * side;
    // Counter-clockwise seen from +Z. A shadow gap separates the bead from the inner roll.
    const loop: V3[] = [
      [x0 + bar, y0 + bar, face], [x1 - bar, y0 + bar, face],
      [x1 - bar, y1 - bar, face], [x0 + bar, y1 - bar, face],
    ];
    const bead: V2[] = [[-.018, -.026], [0, -.026], [0, .002], [-.002, .005], [-.006, .005], [-.009, .002], [-.016, -.014], [-.018, -.02]];
    const moulding = bead.map(([r, h]): V2 => [r, h * side]);
    if (side < 0) moulding.reverse();
    sweepInto(b, { closed: true, points: moulding }, loop, { up: [0, 0, 1], closed: true });
    const [foot, head] = PULL;
    const path: V3[] = [[grip, foot, Z(.004)]];
    for (let i = 0; i <= 6; i++) {
      const a = Math.PI * i / 12;
      path.push([grip, foot + .032 - .032 * Math.cos(a), Z(.046 + .032 * Math.sin(a))]);
    }
    for (let i = 6; i >= 0; i--) {
      const a = Math.PI * i / 12;
      path.push([grip, head - .032 + .032 * Math.cos(a), Z(.046 + .032 * Math.sin(a))]);
    }
    path.push([grip, head, Z(.004)]);
    // Its ends stand in the bosses.
    sweepInto(b, { closed: true, points: section }, path, { up: [1, 0, 0], caps: false });
    // A boss has no base: that is let into the leaf, or into the boss below.
    const boss = (x: number, y: number, r: number, out: number, depth: number, sides = 20): void => {
      const rim = new CylinderGeometry(r * .87, r, depth, sides, 1, true);
      const turned = new Matrix4().makeRotationX(side * Math.PI / 2).setPosition(x, y, Z(out));
      b.append(rim, turned);
      b.polygon(Array.from({ length: sides }, (_, i) => new Vector3().fromBufferAttribute(rim.getAttribute('position'), i).applyMatrix4(turned)));
    };
    for (const y of PULL) {
      boss(grip, y, .032, .003, .009);
      boss(grip, y, .019, .009, .005);
      for (const s of [-1, 1]) boss(grip + s * .023, y, .0037, .0076, .0018, 8);
    }
    if (left) {
      boss(grip, 1.18, .022, .003, .007);
      boss(grip, 1.18, .014, .0068, .003, 16);
    }
    // Low scuff plate. Leave the full glass opening clear.
    b.box([x0 + .004, y0 + .004, Z(.001) - .002], [x1 - .004, y0 + bar - .016, Z(.001) + .002], [side > 0 ? '-z' : '+z']);
  }
}
