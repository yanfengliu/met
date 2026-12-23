/** Covers flat outlines with triangles, for ./pen.ts: ears cut off the outline one by one, its holes joined to it first. Outlines are of some tens of corners. */
import type { P2 } from './pen.js';

const turn = (a: P2, b: P2, c: P2): number => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
const meets = (a: P2, b: P2): boolean => a[0] === b[0] && a[1] === b[1];

/** The triangles, counter-clockwise, that cover an outline less its holes: three corners each, numbered through the outline and then the holes. */
export function covered(rings: readonly (readonly P2[])[]): [number, number, number][] {
  const all = rings.flat();
  const at = (k: number): P2 => all[k] ?? [0, 0];
  let first = 0;
  const loops = rings.map((ring, r) => {
    const loop = ring.map((_, k) => first + k);
    first += ring.length;
    const area = ring.reduce((sum, a, k) => { const b = ring[(k + 1) % ring.length] ?? a; return sum + a[0] * b[1] - b[0] * a[1]; }, 0);
    return area > 0 === (r === 0) ? loop : loop.reverse();
  });
  // Each hole, from the rightmost on, is joined to the outline by a cut from its rightmost corner to one that it sees.
  const right = (loop: readonly number[]): number => loop.reduce((best, k) => (at(k)[0] > at(best)[0] ? k : best), loop[0] ?? 0);
  let around = loops[0] ?? [];
  for (const hole of loops.slice(1).sort((a, b) => at(right(b))[0] - at(right(a))[0])) {
    const from = right(hole);
    const m = at(from);
    const seen = around.map((k, i) => ({ i, far: Math.hypot(at(k)[0] - m[0], at(k)[1] - m[1]) })).sort((a, b) => a.far - b.far).find(({ i }) => {
      const near = at(around[i] ?? 0);
      const crossed = (a: P2, b: P2): boolean => !meets(a, near) && !meets(b, near) && turn(a, b, m) * turn(a, b, near) < 0 && turn(m, near, a) * turn(m, near, b) < 0;
      const [p, q] = [at(around[(i + around.length - 1) % around.length] ?? 0), at(around[(i + 1) % around.length] ?? 0)];
      // Into the corner's own wedge, and across no edge.
      const inside = turn(p, near, q) >= 0 ? turn(near, q, m) > 0 && turn(p, near, m) > 0 : !(turn(near, p, m) >= 0 && turn(q, near, m) >= 0);
      return inside && [around, ...loops.slice(1)].every((loop) => loop.every((a, e) => !crossed(at(a), at(loop[(e + 1) % loop.length] ?? a))));
    })?.i ?? 0;
    const start = hole.indexOf(from);
    around = [...around.slice(0, seen + 1), ...hole.slice(start), ...hole.slice(0, start + 1), ...around.slice(seen)];
  }
  const faces: [number, number, number][] = [];
  while (around.length > 2) {
    const n = around.length;
    let [ear, best] = [-1, -Infinity];
    for (let i = 0; i < n; i += 1) {
      const [a, b, c] = [around[(i + n - 1) % n] ?? 0, around[i] ?? 0, around[(i + 1) % n] ?? 0];
      const [p, q, r] = [at(a), at(b), at(c)];
      const size = turn(p, q, r);
      // A corner in a straight line, or a spike, covers nothing.
      if (Math.abs(size) < 1e-10) { ear = i; best = 0; break; }
      if (size < 0 || around.some((k) => { const o = at(k); return !meets(o, p) && !meets(o, q) && !meets(o, r) && turn(p, q, o) >= 0 && turn(q, r, o) >= 0 && turn(r, p, o) >= 0; })) continue;
      // The roundest ear first, by its area over its longest side squared.
      const round = size / Math.max((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, (r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2, (p[0] - r[0]) ** 2 + (p[1] - r[1]) ** 2);
      if (round > best) [ear, best] = [i, round];
    }
    if (ear < 0) break;
    if (best > 0) faces.push([around[(ear + n - 1) % n] ?? 0, around[ear] ?? 0, around[(ear + 1) % n] ?? 0]);
    around = around.filter((_, k) => k !== ear);
  }
  return faces;
}
