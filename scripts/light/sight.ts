/**
 * What each probe answers for. The page asks a probe about points a little off the surfaces round it, and takes its word for those inside the probe's box of
 * sight: six distances along the axes (src/viewer/light/field.ts). A box cannot follow a slanting wall or a doorway, so it is fitted to the very points the page may
 * ask about: it takes in as many as it can of those the probe sees, and as few as it can of those that lie behind something. No imports at run time.
 */

/** Points round a probe: where (in grid steps), whether it sees them, and how much each counts. */
export class Views {
  count = 0;
  readonly offsets: Float32Array;
  readonly seen: Uint8Array;
  readonly weights: Float32Array;

  constructor(capacity: number) {
    this.offsets = new Float32Array(capacity * 3);
    this.seen = new Uint8Array(capacity);
    this.weights = new Float32Array(capacity);
  }

  add(x: number, y: number, z: number, seen: boolean, weight: number): void {
    if (this.count >= this.seen.length) return;
    this.offsets[3 * this.count] = x;
    this.offsets[3 * this.count + 1] = y;
    this.offsets[3 * this.count + 2] = z;
    this.seen[this.count] = seen ? 1 : 0;
    this.weights[this.count] = weight;
    this.count += 1;
  }
}

/** A point answered wrongly, by light from behind a wall, harms far more than one left to the other probes. */
const HARM = 12;
/** The distances a probe can say: 15 steps up to `reach`. The first is left to probes inside solids. */
const LEVELS = 15;

/**
 * Fits `box` (along -x, +x, -y, +y, -z, +z, in grid steps) to `views`, side by side, starting from what it holds: how far the probe sees straight along each axis.
 * Farther than that a side goes only for points the probe is known to see; up to there it stays open even where nothing asked.
 */
export function fitBox(views: Views, box: Float32Array, at: number, reach: number): void {
  const { offsets, seen, weights, count } = views;
  const straight = Array.from({ length: 6 }, (_, side) => Math.ceil(((box[at + side] ?? 0) / reach) * LEVELS - 1e-3));
  const inside = (j: number, but: number): boolean => {
    for (let side = 0; side < 6; side += 1) {
      if (side === but) continue;
      const v = (offsets[3 * j + (side >> 1)] ?? 0) * (side & 1 ? 1 : -1);
      if (v > (box[at + side] ?? 0)) return false;
    }
    return true;
  };
  const gains = new Float64Array(LEVELS + 1);
  for (let round = 0; round < 3; round += 1) {
    let moved = false;
    for (let side = 0; side < 6; side += 1) {
      gains.fill(0);
      for (let j = 0; j < count; j += 1) {
        const v = (offsets[3 * j + (side >> 1)] ?? 0) * (side & 1 ? 1 : -1);
        if (v <= 0 || v > reach || !inside(j, side)) continue;
        const level = Math.max(1, Math.ceil((v / reach) * LEVELS));
        gains[level] = (gains[level] ?? 0) + (weights[j] ?? 0) * (seen[j] === 1 ? 1 : -HARM);
      }
      let best = 1;
      let most = gains[1] ?? 0;
      let sum = most;
      for (let level = 2; level <= LEVELS; level += 1) {
        sum += gains[level] ?? 0;
        if (sum > most + 1e-9 || (sum >= most - 1e-9 && level <= (straight[side] ?? 0))) {
          most = sum;
          best = level;
        }
      }
      const next = (best / LEVELS) * reach;
      if (Math.abs(next - (box[at + side] ?? 0)) > 1e-6) moved = true;
      box[at + side] = next;
    }
    if (!moved) break;
  }
}
