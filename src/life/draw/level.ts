/**
 * How finely each person is drawn. Three meshes, each with every second row and column of the one before: the finest within about three metres, the coarsest from about eleven on.
 * What decides is how many pixels a metre takes up where the person stands: a change of mesh then moves an outline by a fraction of a pixel, and the shading comes from the same sheet at every level.
 * Pure arithmetic, tested in level.test.ts.
 */
export const HIDDEN = -1;
export const LEVELS = 3;

/** Pixels to the metre from which the two finer meshes are used: 3.1 m and 11 m away in a picture 900 pixels high that takes in 45 degrees. */
const FROM = [350, 98] as const;
/** Most people drawn with each of them: the nearest have it. */
const MOST = [4, 14] as const;
/** Whoever has a finer mesh keeps it until they are this much smaller than whoever would get it. */
const KEEP = 1.08;

/** A reflection on the floor is smaller and softer. Use the same size thresholds there, and never draw more than the eye gets. */
export function reflectedLevel(main: number, size: number): number {
  return main === HIDDEN ? HIDDEN : Math.max(main, size > FROM[0] ? 0 : size > FROM[1] ? 1 : 2);
}

export class Levels {
  readonly level: Int8Array;
  private readonly order: number[] = [];
  private readonly weight: Float32Array;

  /** `cost(person, level)` is the number of triangles. */
  constructor(count: number, private readonly cost: (person: number, level: number) => number, private readonly budget: number) {
    this.level = new Int8Array(count).fill(HIDDEN);
    this.weight = new Float32Array(count);
  }

  /** Chooses a level for everyone from `size`, pixels to the metre, 0 for those not in view. Returns the triangles drawn. */
  choose(size: ArrayLike<number>): number {
    const { level, order, weight, cost } = this;
    order.length = 0;
    for (let i = 0; i < level.length; i++) {
      const s = size[i] ?? 0, was = level[i] ?? HIDDEN;
      if (s <= 0) {
        level[i] = HIDDEN;
        continue;
      }
      weight[i] = s * (was === 0 ? KEEP * KEEP : was === 1 ? KEEP : 1);
      order.push(i);
    }
    order.sort((a, b) => (weight[b] ?? 0) - (weight[a] ?? 0));
    let triangles = 0;
    const room: [number, number] = [MOST[0], MOST[1]];
    for (const i of order) {
      const w = weight[i] ?? 0, was = level[i] ?? HIDDEN;
      // The bonus of the finest mesh does not count toward keeping the middle one.
      const l = w > FROM[0] * KEEP && room[0]-- > 0 ? 0 : (was === 0 ? w / KEEP : w) > FROM[1] * Math.sqrt(KEEP) && room[1]-- > 0 ? 1 : 2;
      level[i] = l;
      triangles += cost(i, l);
    }
    // Over the budget, the farthest of those drawn finely make do with less.
    for (const from of [1, 0])
      for (let k = order.length - 1; k >= 0 && triangles > this.budget; k--) {
        const i = order[k] ?? 0;
        if (level[i] !== from) continue;
        level[i] = from + 1;
        triangles += cost(i, from + 1) - cost(i, from);
      }
    return triangles;
  }
}
