/** Carved digits. Digit radii include the knuckle and pulp.
 * A shallow groove bounds the nail at the rounded end. */
import { bell, sweep } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { mad, norm, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

const point = (p: Node): V3 => [p[0], p[1], p[2]];

/** The given face is the back of the digit. Each path ends just before the tip. */
export function digit(o: Out, stations: readonly Node[], face: V3, depth = 1.03): void {
  const last = stations.at(-1), before = stations.at(-2);
  if (!before || !last) throw new Error('Missing fingertip');
  const end = point(last), along = norm(sub(end, point(before))), r = last[3];
  const path: Node[] = [...stations, [...mad(end, along, r * .55), r * .83], [...mad(end, along, r * .83), r * .38]];
  sweep(o, path, {
    front: face, sides: [5, 10], steps: 2, depth,
    warp: (p, a, t) => {
      const u = (t - 1) * (path.length - 1), x = Math.sin(a);
      const nail = bell(Math.max(0, -1.3 - u) / .44) * smooth(0, .58, Math.cos(a));
      const line = bell((Math.abs(x) - .67) / .16) + bell((u + 2.03) / .31);
      return mad(p, face, r * nail * (.029 - .12 * line));
    },
  });
}
