/** The fine twigs of a crown (./crown.ts), too thin for the walk or the shadows: three-sided and open at both ends, too thin to show it. */
import { Vector3 } from 'three';

import type { Branches, Limb } from './branches.js';
import type { CardWriter, Rgb } from './crown.js';
import { WOOD_UV } from './leaf-atlas.js';

/** Grey-brown bark of young wood, linear. */
const BARK: Rgb = [0.16, 0.135, 0.105];
/** No twig is drawn thinner than this, metres. */
const THIN = 0.004;

/** Writes one limb as a twig of at most `most` metres' radius; `skyAt` tells how much of the sky a point of the crown sees. */
export function twig(writer: CardWriter, tree: Branches, limb: Limb, most: number, skyAt: (x: number, y: number, z: number) => number): void {
  const points = limb.joints.map((n) => new Vector3().fromArray(tree.at, 3 * n));
  const [a, b] = [new Vector3(), new Vector3()];
  const straight = (k: number): boolean => {
    const [p, before, after] = [points[k], points[k - 1], points[k + 1]];
    return p !== undefined && before !== undefined && after !== undefined && a.subVectors(p, before).normalize().dot(b.subVectors(after, p).normalize()) > 0.95;
  };
  // Of a straight stretch every second joint does.
  const chosen = points.map((_, k) => k).filter((k) => k % 2 === 0 || k === points.length - 1 || !straight(k));
  const [way, side, face] = [new Vector3(), new Vector3(), new Vector3()];
  let last: number[] = [];
  chosen.forEach((k, step) => {
    const p = points[k] ?? a;
    way.subVectors(points[chosen[step + 1] ?? k] ?? p, points[chosen[step - 1] ?? k] ?? p).normalize();
    side.set(-way.z, 0, way.x);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize();
    face.crossVectors(side, way);
    // Where it leaves its parent it is as thin as itself, not as thick as the parent.
    const r = Math.max(THIN, Math.min(most, tree.radius[limb.joints[Math.max(1, k)] ?? 0] ?? 0));
    const sky = skyAt(p.x, p.y, p.z);
    const ring = [0, 1, 2].map((s) => {
      const [c, d] = [Math.cos((s * 2 * Math.PI) / 3), Math.sin((s * 2 * Math.PI) / 3)];
      const [nx, ny, nz] = [side.x * c + face.x * d, side.y * c + face.y * d, side.z * c + face.z * d];
      return writer.vertex(p.x + nx * r, p.y + ny * r, p.z + nz * r, p.x, p.y, p.z, nx, ny, nz, WOOD_UV[0], WOOD_UV[1], 0, sky, 0, 1, BARK);
    });
    if (step > 0) {
      for (let s = 0; s < 3; s += 1) {
        const [q0, q1, r0, r1] = [last[s] ?? 0, last[(s + 1) % 3] ?? 0, ring[s] ?? 0, ring[(s + 1) % 3] ?? 0];
        writer.triangle(q0, q1, r1);
        writer.triangle(q0, r1, r0);
      }
    }
    last = ring;
  });
}
