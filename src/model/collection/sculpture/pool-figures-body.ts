/** Bodies for the two small fountain bronzes. The shoulders, crotch, hands
 * and toes are branches of one continuous subdivision surface. Millimetres. */
import { Cage, opening } from './cage.js';
import { bell } from './carve.js';
import type { Node } from './carve.js';
import { hand, handPoint } from './hand.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add, basisFrom, dot, mad, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

export { foot } from './foot.js';

// The small bronzes have short toes, with rounded tips close to the ball
// and a shallow depression just above the nail. Match the foot's own axes.
export function toes(heel: V3, forward: V3, up: V3, scale: number, left: boolean, shorten = .39): (p: V3) => V3 {
  const [across, along, sky] = basisFrom(forward, up);
  return p => {
    const v = sub(p, heel);
    const z = dot(v, along) / scale;
    if (z < 58) return p;
    const x = (left ? -1 : 1) * dot(v, across) / scale;
    const y = dot(v, sky) / scale;
    const d = z + .32 * x + .003 * x * x;
    const ball = 10 * shorten * bell((d - 75) / 11);
    const nail = 1.25 * bell((d - 94) / 3) - 1.08 * bell((d - 89) / 2.7);
    const height = smooth(58, 73, z) * smooth(6, 17, y) * (ball + nail);
    const shift = shorten * Math.max(0, d - 74);
    return mad(mad(p, sky, scale * height), along, -scale * shift);
  };
}

type Finish = NonNullable<Limb['finish']>;
export function fingers(left: boolean, wrist: V3, along: V3, back: V3,
  width: number, paths: readonly (readonly Node[])[]): Finish {
  return hand({
    left, wrist, knuckles: add(wrist, along), width, back,
    fingers: paths.map((path, index) => path.map(([x, y, z, r], j) =>
      handPoint(wrist, along, back, [!j && !index ? x * 1.15 : x, y + (j === 0 ? 3.5 : j === 1 ? 1.8 : 0),
        z, r * (j === 0 ? .82 : j === 1 ? .95 : 1)]))),
  });
}

interface Body {
  /** Horizontal rows of 24 vertices. The first starts at the front of the pelvis. */
  readonly trunk: V3[][];
  readonly shape?: (p: V3) => V3;
  readonly armsAt: number;
  /** Three intermediate points along the short central seam, front to back. */
  readonly saddle: readonly [V3, V3, V3];
  readonly left: Limb;
  readonly right: Limb;
  readonly leftLeg: Limb;
  readonly rightLeg: Limb;
}

export function body(out: Out, spec: Body): void {
  const cage = new Cage();
  const rows = spec.trunk.map(row => cage.row(row));
  const shoulder = (x: number) => ({ x, y: spec.armsAt, w: 4, h: 4 });
  const left = shoulder(4), right = shoulder(16);
  cage.skin(rows, [left, right]);
  cage.cap(rows.at(-1) ?? []);
  branch(cage, opening(rows, left, 14), spec.left);
  branch(cage, opening(rows, right, 6), spec.right);
  const rim = rows[0] ?? [], middle = cage.row(spec.saddle);
  const leg = (ring: number[], offset: number, form: Limb): void => { branch(cage, ring.map((_, i) => ring[(i + offset) % ring.length] ?? 0), form); };
  leg([...rim.slice(0, 13).reverse(), ...middle], 9, spec.leftLeg);
  leg([rim[0] ?? 0, ...rim.slice(12).reverse(), ...middle.reverse()], 3, spec.rightLeg);
  cage.draw(out, out.far ? 0 : 1, spec.shape);
}
