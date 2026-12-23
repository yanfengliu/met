/**
 * The outline of a stone of the Temple of Dendur: its corners as laid, and the points round its face once wear, bites and breaks have had their share. ./dendur-stones.ts
 * makes the solid from them.
 */

export type Point = readonly [a: number, y: number];

/** An edge between two stones, a free arris of the building, an edge torn by a break, or a seam inside one stone, which does not show. */
export type Edge = 'joint' | 'free' | 'torn' | 'seam';

/** How deep the foot of a joint is, in uv.x: short of 1, where the next kind of face begins. */
export const JOINT = 0.96;

/** A point round a stone's outline: on the face, behind the arris, past what a torn edge has lost, the way in, how round the arris is, and what the surface has to know. */
export interface Place {
  readonly a: number; readonly y: number;
  readonly ba: number; readonly by: number;
  readonly la: number; readonly ly: number;
  readonly ia: number; readonly iy: number;
  readonly round: number; readonly deep: number; readonly fresh: number;
  readonly joint: boolean; readonly side: number;
}

/** A stone that bridges `gaps`: its foot is a joint only where something carries it. `sides` are its right end, its head and its left end. */
export function bridging(a0: number, a1: number, y0: number, y1: number, gaps: readonly (readonly [from: number, to: number])[], sides: readonly [Edge, Edge, Edge], lean?: (y: number) => readonly [number, number]): { readonly outline: Point[]; readonly edges: Edge[] } {
  const [from = [a0, y0], to = [a1, y0], ...head] = stone(a0, a1, y0, y1, lean);
  const foot: Point[] = [from];
  const edges: Edge[] = [];
  let at = from[0];
  for (const [open, shut] of gaps) {
    const [x, z] = [Math.max(open, from[0]), Math.min(shut, to[0])];
    if (z - x < 0.05) continue;
    if (x - at > 0.01) {
      edges.push('joint');
      foot.push([x, y0]);
    }
    edges.push('free');
    if (to[0] - z > 0.01) foot.push([z, y0]);
    at = z;
  }
  if (to[0] - at > 0.01) edges.push('joint');
  return { outline: [...foot, to, ...head], edges: [...edges, ...sides] };
}

/** The four corners of a stone from `a0` to `a1` and `y0` to `y1`, counter-clockwise from the lower left; `lean` moves an end with height. */
export function stone(a0: number, a1: number, y0: number, y1: number, lean: (y: number) => readonly [number, number] = () => [0, 0]): Point[] {
  const [l0, r0] = lean(y0);
  const [l1, r1] = lean(y1);
  return [[a0 + l0, y0], [a1 + r0, y0], [a1 + r1, y1], [a0 + l1, y1]];
}

/**
 * The point from which a fan reaches every side of `rim` (counter-clockwise) without folding over itself: the rim's mean, or where a bite or a hollow hides a side from it,
 * the middle of the places that see all of them. Undefined where no place does.
 */
export function seeing(rim: readonly Point[]): Point | undefined {
  /** How far `p` lies to the left of side `i`, metres. */
  const inside = (i: number, p: Point): number => {
    const [a, y] = rim[i] ?? p, [b, z] = rim[i + 1 === rim.length ? 0 : i + 1] ?? p;
    return ((b - a) * (p[1] - y) - (z - y) * (p[0] - a)) / (Math.hypot(b - a, z - y) || 1);
  };
  const mean = (points: readonly Point[]): Point => {
    let a = 0, y = 0;
    for (const p of points) {
      a += p[0];
      y += p[1];
    }
    return [a / points.length, y / points.length];
  };
  const middle = mean(rim);
  if (rim.every((_, i) => inside(i, middle) > 0.001)) return middle;
  const [a, y] = middle;
  let room: Point[] = [[a - 9, y - 9], [a + 9, y - 9], [a + 9, y + 9], [a - 9, y + 9]];
  rim.forEach((_, i) => {
    room = room.flatMap((p, k): Point[] => {
      const q = room[k + 1 === room.length ? 0 : k + 1] ?? p;
      const [s, t] = [inside(i, p) - 0.001, inside(i, q) - 0.001];
      const cut = s / (s - t);
      return [...(s >= 0 ? [p] : []), ...(s * t < 0 ? [[p[0] + (q[0] - p[0]) * cut, p[1] + (q[1] - p[1]) * cut] as const] : [])];
    });
  });
  return room.length < 3 ? undefined : mean(room);
}

/**
 * The points round a stone's face, with what its edges have lost: worn corners, bites out of its arrises, a ragged line where it is torn. A `simple` stone has no bites; `kept`
 * is the share of its bites and of its unevenness that a stone keeps which is too narrow for them.
 */
export function worn(outline: readonly Point[], wear: number, simple: boolean, edge: (k: number) => Edge, rand: () => number, kept = 1): Place[] {
  /** Each side's way and length. */
  const sides = outline.map(([a, y], k) => {
    const [b, z] = outline[(k + 1) % outline.length] ?? [a, y];
    const length = Math.hypot(b - a, z - y);
    return { ua: (b - a) / length, uy: (z - y) / length, length };
  });
  // How much of each corner is gone. A corner in the open loses more than one in a wall, and now and then a stone has lost a piece of one.
  const cuts = sides.map((one, k) => {
    const [before, after] = [edge(k - 1), edge(k)];
    if (before === 'seam' || after === 'seam') return 0.003;
    const open = before !== 'joint' && after !== 'joint' ? 1.2 : 1.5;
    const lost = wear * open * (1.05 + 1.1 * rand()) + (rand() < 0.14 ? 0.014 + 0.035 * rand() : 0);
    // An acute corner loses more of its sides for the same roundness, 1 over the tangent of half its angle; but never so much that the two ends of a short side meet.
    const last = sides[(k + sides.length - 1) % sides.length] ?? one;
    const acute = (last.ua * one.uy - last.uy * one.ua) / (1 + last.ua * one.ua + last.uy * one.uy);
    return Math.min(lost * Math.max(1, acute), 0.3 * Math.min(last.length, one.length));
  });
  const eased = (round: number): number => wear + kept * (round - wear);
  const along: Place[] = [];
  sides.forEach(({ ua, uy, length }, side) => {
    const [a, y] = outline[side] ?? [0, 0];
    const after = (side + 1) % outline.length;
    const kind = edge(side);
    const from = cuts[side] ?? 0, to = length - (cuts[after] ?? 0);
    const add = (t: number, round: number, ragged = 0, fresh = 0): void => {
      // A corner is lost from the face alone: behind it the stone runs on into its corner, so four stones never leave a hole where they meet.
      const s = t === from ? 0.3 * t : t === to ? length - 0.3 * (length - t) : t;
      along.push({
        a: a + ua * t - uy * ragged, y: y + uy * t + ua * ragged, ba: a + ua * s - uy * ragged, by: y + uy * s + ua * ragged, la: a + ua * s, ly: y + uy * s, ia: -uy, iy: ua,
        round, deep: kind === 'joint' ? JOINT : 0, fresh, joint: kind === 'joint', side,
      });
    };
    if (kind === 'seam') {
      add(from, 0.0005);
      add(to, 0.0005);
      return;
    }
    const spacing = kind === 'torn' ? 0.13 : 0.46;
    const cells = simple ? 1 : Math.max(1, Math.round((to - from) / spacing));
    add(from, Math.min(wear * (0.7 + 0.6 * rand()), from * 0.85));
    for (let c = 0; c < cells; c++) {
      const t0 = from + ((to - from) * c) / cells, t1 = from + ((to - from) * (c + 1)) / cells;
      if (c > 0) add(t0, eased(wear * (0.5 + rand())), kept * (kind === 'torn' ? 0.03 * rand() : kind === 'free' ? 0.004 * rand() : 0));
      // A bite out of the arris: three points, the middle one deep.
      const reach = 0.014 + (kind === 'free' ? 0.05 : 0.026) * rand() ** 2;
      if (!simple && rand() < (kind === 'free' ? 0.62 : 0.26) && t1 - t0 > 3.2 * reach) {
        const t = t0 + reach * 1.3 + (t1 - t0 - 2.6 * reach) * rand();
        add(t - reach, eased(wear * 0.7));
        add(t - reach * 0.3, eased(reach * (0.35 + 0.35 * rand())), 0, 0.3 + 0.7 * rand());
        add(t + reach, eased(wear * 0.7));
      }
    }
    add(to, Math.min(wear * (0.7 + 0.6 * rand()), (cuts[after] ?? 0) * 0.85));
  });
  return along;
}
