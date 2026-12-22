/** Bodies for the two small fountain bronzes. The shoulders, crotch, hands
 * and toes are branches of one continuous subdivision surface. Millimetres. */
import { Cage, opening } from './cage.js';
import type { Node } from './carve.js';
import { hand, handPoint } from './hand.js';
import { branch } from './limb.js';
import type { Limb } from './limb.js';
import type { Out } from './out.js';
import { add } from './vec.js';
import type { V3 } from './vec.js';

export { foot } from './foot.js';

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
  cage.draw(out, out.far ? 0 : 1);
}
