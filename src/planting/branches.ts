/**
 * A tree's branches, grown toward the light: points scattered through the crown each pull the nearest branch their way, a step at a time, and go once a
 * branch reaches them (space colonisation, Runions 2007). Limbs then take the thickness their twigs add up to. Metres, the stem's foot at the origin.
 * The same habit and seed always grow the same tree.
 */
import { seeded } from '../model/site/random.js';

export interface Habit {
  readonly seed: number;
  /** The top of the crown. */
  readonly height: number;
  /** The stem below the lowest limb. */
  readonly clear: number;
  /** How wide the crown grows. */
  readonly spread: number;
  /** Crown radius by height, from 0 at the crown's foot to 1 at its top, as a share of half the spread. */
  readonly outline: (t: number) => number;
  /** Clumps the leaves gather in, their size against what would just fill the crown, and the points that pull the branches into them. */
  readonly clumps: number;
  readonly plump?: number;
  readonly points: number;
  /** One step of growth. */
  readonly step: number;
  /** How far up the crown the stem runs on as a leader, 0 to 1. */
  readonly leader: number;
  /** How strongly shoots turn upward. */
  readonly lift: number;
  /** The stem's radius at its foot. */
  readonly girth: number;
  /** Levels the clumps gather at, as a conifer's or a magnolia's boughs do, and the share of a level's height they stray over, 0.3 where nothing is said; none for a crown without tiers. */
  readonly tiers?: number;
  readonly loose?: number;
  /** How much smaller the clumps at the crown's top are than those at its foot, as a share of these; all of one kind of size where nothing is said. */
  readonly taper?: number;
  /** How far the crown's middle stands off the stem's foot along x and z, metres, the stem leaning after it: a tree at a wall's foot grows out to the light. */
  readonly off?: readonly [number, number];
  /**
   * A block of stone beside the stem, along the tree's own x: up to `top` no clump grows into it, past `at` metres toward `way` and behind `front` along z.
   * People go by farther out: under their heads' height none reaches past `walk` along z.
   */
  readonly beside?: { readonly way: 1 | -1; readonly at: number; readonly front: number; readonly top: number; readonly walk: number };
  /** Clumps kept inside a box instead of a round crown: pruned hedges on stems. */
  readonly box?: { readonly x: number; readonly z: number };
}

export interface Clump {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly r: number;
}

export interface Branches {
  /** Joints: x, y, z. Joint 0 is the stem's foot. */
  readonly at: Float32Array;
  /** The joint each grew from; -1 for the foot. */
  readonly from: Int32Array;
  readonly radius: Float32Array;
  /** How many joints grew on from each. */
  readonly forks: Uint8Array;
  readonly count: number;
  readonly clumps: readonly Clump[];
}

const TIP = 0.005;
/** The branches' cross sections add up at a fork with this power (da Vinci's rule is 2; measured trees lie between 2 and 3). */
const JOIN = 2.35;
/** The least radius a branch gains for each metre it reaches (E: boughs are 60 to 100 times as long as they are thick). */
const SPAN = 0.006;

/** Places clumps in the crown's shell, each apart from the others, so sky shows between them. */
function placeClumps(h: Habit, random: () => number): Clump[] {
  const depth = h.height - h.clear;
  const half = h.spread / 2;
  const out: Clump[] = [];
  const size = (h.plump ?? (h.box ? 0.62 : 0.78)) * Math.cbrt((half * half * depth) / h.clumps);
  let apart = size * 1.35;
  for (let tries = 0; out.length < h.clumps && tries < 4000; tries += 1) {
    if (tries % 200 === 199) apart *= 0.92;
    let t = 0.05 + 0.93 * random();
    if (h.tiers) t = (Math.floor(t * h.tiers) + 0.5 + (h.loose ?? 0.3) * (random() - 0.5)) / h.tiers;
    const own = size * (1 - (h.taper ?? 0) * t);
    const turn = random() * Math.PI * 2;
    // More of them out near the edge, where the light is.
    const share = Math.sqrt(0.12 + 0.88 * random());
    let x: number;
    let z: number;
    if (h.box) {
      x = (random() - 0.5) * h.box.x;
      z = (random() - 0.5) * h.box.z;
    } else {
      const reach = Math.max(0, half * h.outline(t) - own * 0.55);
      x = Math.cos(turn) * reach * share + (h.off?.[0] ?? 0);
      z = Math.sin(turn) * reach * share + (h.off?.[1] ?? 0);
    }
    const y = h.clear + Math.min(depth - size * 0.6, Math.max(size * 0.45, depth * t));
    if (h.beside && y < h.beside.top && x * h.beside.way + 0.6 * own > h.beside.at && z - 0.6 * own < h.beside.front) continue;
    if (h.beside && y - 0.7 * own < 2.1 && z + 1.25 * own > h.beside.walk) continue;
    if (out.some((c) => Math.hypot(c.x - x, (c.y - y) * (h.tiers ? 1.6 : 1.25), c.z - z) < apart)) continue;
    out.push({ x, y, z, r: own * (0.8 + 0.45 * random()) });
  }
  return out;
}

export function grow(h: Habit): Branches {
  const random = seeded(h.seed * 7919 + 13);
  const clumps = placeClumps(h, random);
  const pull = new Float32Array(h.points * 3);
  const near = new Int32Array(h.points).fill(-1);
  const gap = new Float32Array(h.points).fill(Infinity);
  for (let k = 0; k < h.points; k += 1) {
    const c = clumps[k % clumps.length];
    if (c === undefined) break;
    const up = 2 * random() - 1;
    const turn = random() * Math.PI * 2;
    const side = Math.sqrt(1 - up * up);
    const r = c.r * Math.cbrt(random());
    pull[3 * k] = c.x + r * side * Math.cos(turn);
    pull[3 * k + 1] = Math.max(h.clear + 0.1, c.y + r * 0.72 * up);
    pull[3 * k + 2] = c.z + r * side * Math.sin(turn);
  }
  const limit = 4200;
  const at = new Float32Array(limit * 3);
  const from = new Int32Array(limit).fill(-1);
  const forks = new Uint8Array(limit);
  let count = 0;
  const add = (x: number, y: number, z: number, parent: number): void => {
    if (count >= limit) return;
    at[3 * count] = x;
    at[3 * count + 1] = y;
    at[3 * count + 2] = z;
    from[count] = parent;
    if (parent >= 0) forks[parent] = (forks[parent] ?? 0) + 1;
    count += 1;
  };
  // The stem, swaying a little, and its leader up into the crown.
  const top = h.clear + (h.height - h.clear) * h.leader;
  const stemSteps = Math.max(2, Math.round(top / (h.step * 1.4)));
  const lean = [(random() - 0.5) * 0.05 * h.height, (random() - 0.5) * 0.05 * h.height, random() * 6.3];
  for (let k = 0; k <= stemSteps; k += 1) {
    const t = k / stemSteps;
    const bow = 0.012 * h.height * Math.sin(t * 5.2 + (lean[2] ?? 0)) * t;
    add((lean[0] ?? 0) * t * t + bow + (h.off?.[0] ?? 0) * t, top * t, (lean[1] ?? 0) * t * t - bow * 0.7 + (h.off?.[1] ?? 0) * t, k - 1);
  }
  const reach2 = (h.spread * 0.9) ** 2;
  const kill2 = (h.step * 1.15) ** 2;
  const seen = (first: number): void => {
    for (let k = 0; k < h.points; k += 1) {
      if (gap[k] === -1) continue;
      const px = pull[3 * k] ?? 0;
      const py = pull[3 * k + 1] ?? 0;
      const pz = pull[3 * k + 2] ?? 0;
      let best = gap[k] ?? Infinity;
      for (let n = first; n < count; n += 1) {
        const y = at[3 * n + 1] ?? 0;
        // Nothing sprouts from the bare stem.
        if (y < h.clear * 0.92) continue;
        const dx = px - (at[3 * n] ?? 0);
        const dy = py - y;
        const dz = pz - (at[3 * n + 2] ?? 0);
        const d = dx * dx + dy * dy + dz * dz;
        if (d < best) {
          best = d;
          near[k] = n;
        }
      }
      gap[k] = best < kill2 ? -1 : best;
    }
  };
  seen(0);
  const sum = new Float32Array(limit * 3);
  for (let round = 0; round < 90 && count < limit; round += 1) {
    const touched = new Set<number>();
    for (let k = 0; k < h.points; k += 1) {
      const d = gap[k] ?? -1;
      const n = near[k] ?? -1;
      if (d === -1 || n < 0 || d > reach2) continue;
      const over = 1 / Math.sqrt(d);
      sum[3 * n] = (sum[3 * n] ?? 0) + ((pull[3 * k] ?? 0) - (at[3 * n] ?? 0)) * over;
      sum[3 * n + 1] = (sum[3 * n + 1] ?? 0) + ((pull[3 * k + 1] ?? 0) - (at[3 * n + 1] ?? 0)) * over;
      sum[3 * n + 2] = (sum[3 * n + 2] ?? 0) + ((pull[3 * k + 2] ?? 0) - (at[3 * n + 2] ?? 0)) * over;
      touched.add(n);
    }
    if (touched.size === 0) break;
    const first = count;
    for (const n of touched) {
      let x = sum[3 * n] ?? 0;
      let y = sum[3 * n + 1] ?? 0;
      let z = sum[3 * n + 2] ?? 0;
      sum[3 * n] = 0;
      sum[3 * n + 1] = 0;
      sum[3 * n + 2] = 0;
      const length = Math.hypot(x, y, z) || 1;
      const parent = from[n] ?? -1;
      // A shoot keeps some of its branch's direction, turns up, and wanders a little.
      let ox = 0;
      let oy = 0;
      let oz = 0;
      if (parent >= 0 && (forks[n] ?? 0) === 0) {
        ox = (at[3 * n] ?? 0) - (at[3 * parent] ?? 0);
        oy = (at[3 * n + 1] ?? 0) - (at[3 * parent + 1] ?? 0);
        oz = (at[3 * n + 2] ?? 0) - (at[3 * parent + 2] ?? 0);
        const l = Math.hypot(ox, oy, oz) || 1;
        ox /= l;
        oy /= l;
        oz /= l;
      }
      x = x / length + 0.45 * ox + 0.3 * (random() - 0.5);
      y = y / length + 0.45 * oy + 0.3 * (random() - 0.5) + h.lift;
      z = z / length + 0.45 * oz + 0.3 * (random() - 0.5);
      const l = h.step / (Math.hypot(x, y, z) || 1);
      if ((forks[n] ?? 0) < 4) add((at[3 * n] ?? 0) + x * l, (at[3 * n + 1] ?? 0) + y * l, (at[3 * n + 2] ?? 0) + z * l, n);
    }
    if (count === first) break;
    seen(first);
  }
  return eased(thicken({ at: at.slice(0, count * 3), from: from.slice(0, count), forks: forks.slice(0, count), count, clumps }, h.girth, stemSteps), stemSteps);
}

/** The thickest branch that goes on from each joint, or -1 at a tip. */
function heirs({ count, from, radius }: Omit<Branches, 'forks' | 'clumps' | 'at'>): Int32Array {
  const heir = new Int32Array(count).fill(-1);
  for (let n = 1; n < count; n += 1) {
    const parent = from[n] ?? 0;
    const best = heir[parent] ?? -1;
    if (best < 0 || (radius[n] ?? 0) > (radius[best] ?? 0)) heir[parent] = n;
  }
  return heir;
}

/**
 * Draws every branch's bends out over its neighbouring joints, the stem's and the tips left where they are: shoots turn joint by joint, wood does not.
 * After three rounds only bends of over 30 degrees are drawn out further.
 */
function eased(tree: Branches, stem: number): Branches {
  const heir = heirs(tree);
  let { at } = tree;
  /** Whether the way from a to b goes on to c within 30 degrees. */
  const straight = (a: number, b: number, c: number): boolean => {
    let [turn, first, second] = [0, 0, 0];
    for (let axis = 0; axis < 3; axis += 1) {
      const middle = at[3 * b + axis] ?? 0;
      const u = middle - (at[3 * a + axis] ?? 0);
      const v = (at[3 * c + axis] ?? 0) - middle;
      turn += u * v;
      first += u * u;
      second += v * v;
    }
    return turn > 0.866 * Math.sqrt(first * second);
  };
  for (let round = 0; round < 15; round += 1) {
    const next = at.slice();
    for (let n = stem + 1; n < tree.count; n += 1) {
      const [before, after] = [tree.from[n] ?? -1, heir[n] ?? -1];
      if (before < 0 || after < 0 || (round > 2 && straight(before, n, after))) continue;
      for (let axis = 0; axis < 3; axis += 1) next[3 * n + axis] = 0.5 * (at[3 * n + axis] ?? 0) + 0.25 * ((at[3 * before + axis] ?? 0) + (at[3 * after + axis] ?? 0));
    }
    at = next;
  }
  return { ...tree, at };
}

/** Gives each joint the radius its twigs add up to, scaled so that the foot has `girth`. */
function thicken(tree: Omit<Branches, 'radius'>, girth: number, stem: number): Branches {
  const load = new Float64Array(tree.count);
  for (let n = tree.count - 1; n >= 0; n -= 1) {
    if ((load[n] ?? 0) === 0) load[n] = TIP ** JOIN;
    const parent = tree.from[n] ?? -1;
    if (parent >= 0) load[parent] = (load[parent] ?? 0) + (load[n] ?? 0);
  }
  const foot = (load[0] ?? 1) ** (1 / JOIN);
  const scale = (girth * 0.8 - TIP) / Math.max(1e-6, foot - TIP);
  const radius = new Float32Array(tree.count);
  // How far each joint is from the farthest tip it carries: a long bough is stout however few its twigs, or it would hang.
  const reach = new Float32Array(tree.count);
  for (let n = tree.count - 1; n >= 0; n -= 1) {
    radius[n] = Math.max(TIP + ((load[n] ?? 0) ** (1 / JOIN) - TIP) * scale, TIP + SPAN * (reach[n] ?? 0));
    const parent = tree.from[n] ?? -1;
    if (parent < 0) continue;
    const far = (reach[n] ?? 0) + Math.hypot((tree.at[3 * n] ?? 0) - (tree.at[3 * parent] ?? 0), (tree.at[3 * n + 1] ?? 0) - (tree.at[3 * parent + 1] ?? 0), (tree.at[3 * n + 2] ?? 0) - (tree.at[3 * parent + 2] ?? 0));
    reach[parent] = Math.max(reach[parent] ?? 0, far);
  }
  // The foot flares into the ground.
  for (let n = 0; n <= stem; n += 1) {
    const y = tree.at[3 * n + 1] ?? 0;
    radius[n] = (radius[n] ?? 0) * (1 + 0.55 * Math.exp(-y / (girth * 1.6)) + 0.1 * Math.exp(-y / 1.2));
  }
  return { ...tree, radius };
}

/** A run of joints from a fork to a tip, following the thicker branch at every fork. */
export interface Limb {
  readonly joints: readonly number[];
}

/** The branches as runs, thickest first: the first is the stem with its leader. */
export function limbs(tree: Branches): Limb[] {
  const heir = heirs(tree);
  const out: Limb[] = [];
  for (let n = 0; n < tree.count; n += 1) {
    const parent = tree.from[n] ?? -1;
    if (parent >= 0 && heir[parent] === n) continue;
    const joints = parent >= 0 ? [parent] : [];
    for (let k = n; k >= 0; k = heir[k] ?? -1) joints.push(k);
    if (joints.length > 1) out.push({ joints });
  }
  const start = (limb: Limb): number => tree.radius[limb.joints[1] ?? 0] ?? 0;
  return out.sort((a, b) => start(b) - start(a));
}
