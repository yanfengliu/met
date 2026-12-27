/**
 * The few shapes that stand for all works from afar. Each of a varied lot of works offers far shapes of its own, turned in rings and pared down, at several
 * numbers of triangles; then the shapes are picked one by one that best hold the outlines of all, a triangle costing as much as makes the sum fit its limit.
 */
import type { FormShape } from '../../src/build/forms.js';
import type { Size } from '../../src/model/galleries/forms/work.js';
import type { Drawn } from './boards.js';
import { cornered } from './corners.js';
import type { Cornered } from './corners.js';
import { heedOf, medoids, outlineOf, STRANGE, unlike } from './outline.js';
import type { Outline } from './outline.js';
import { pare } from './pare.js';
import { cutOut, turned } from './rings.js';
import { skinOf, solidOf } from './solid.js';

export interface Work { readonly id: number; readonly size: Size; readonly outline: Outline; readonly family: string; /** How much its outline counts. */ readonly weight: number; readonly near: FormShape }
/** A far shape in its unit box, and the work it was made from. */
export interface Far { readonly shape: Cornered; readonly outline: Outline; readonly from: number; readonly family: string; readonly triangles: number; /** Its corners' tones where they are drawn, not found (./boards.ts). */ readonly tones?: Drawn }

/** The triangles a skin is pared to. With fewer it is a chip: tiers of boxes and prisms serve better. */
const STAGES = [150, 120, 96, 76, 60, 46, 36];

/** The shape stretched to fill the unit box, its normals with it. */
function boxed({ position, normal, index }: Cornered): Cornered {
  const lo = [0, 1, 2].map((k) => position.reduce((m, v, i) => (i % 3 === k ? Math.min(m, v) : m), Infinity)), hi = [0, 1, 2].map((k) => position.reduce((m, v, i) => (i % 3 === k ? Math.max(m, v) : m), -Infinity)), size = hi.map((v, k) => Math.max(1e-6, v - (lo[k] ?? 0)));
  const out = normal.map((v, i) => v * (size[i % 3] ?? 1));
  for (let i = 0; i < out.length; i += 3) { const l = Math.hypot(out[i] ?? 0, out[i + 1] ?? 0, out[i + 2] ?? 0) || 1; for (let k = 0; k < 3; k += 1) out[i + k] = (out[i + k] ?? 0) / l; }
  return { position: position.map((v, i) => (v - (lo[i % 3] ?? 0)) / (size[i % 3] ?? 1) - (i % 3 === 1 ? 0 : 0.5)), normal: out, index };
}

/** The axis, the points of a ring and the most bands of the turned shapes each family is offered. A pot is round, and a dish on edge round about another axis; a beast is cut along its back. */
type Turn = readonly [axis: 0 | 1 | 2, sides: number, most: number];
const BEING: readonly Turn[] = [[1, 6, 13], [1, 8, 11], [0, 6, 11], [0, 8, 9], [2, 6, 9], [2, 8, 3]], POT: readonly Turn[] = [[1, 6, 6], [1, 8, 7], [1, 10, 7]], THING: readonly Turn[] = [[1, 4, 6], [0, 4, 4], [2, 4, 4], [1, 6, 7], [1, 8, 7], [0, 6, 7], [2, 6, 5], [0, 8, 4]];
/** And the outlines they are offered cut out: the axis and the points. */
const OUTS: readonly (readonly [0 | 1 | 2, number])[] = [[2, 8], [2, 12], [2, 16], [0, 8], [0, 12]];
/** The fewest triangles a living thing is offered: with fewer it has no head on its shoulders. */
const ALIVE = 56;

const UNIT: Size = { w: 1, h: 1, d: 1 };

/** What one work offers: of each number of triangles the likest, and none that a smaller one is as like as. */
export function offers(work: Work): Far[] {
  const grid = solidOf(work.near, work.size), skin = skinOf(grid), made: Cornered[] = [];
  const being = work.family === 'being', pared = being || work.family === 'pot' ? [] : pare(skin, STAGES).map((s) => cornered(s));
  made.push(...pared);
  // A figure's upper quarter, with its head and shoulders, takes more of the rings than its robe.
  for (const [axis, sides, most] of being ? BEING : work.family === 'pot' ? POT : THING) made.push(...turned(grid, axis, sides, most, being && axis === 1 ? (share) => (share > 0.7 ? 6 : 1) : undefined));
  if (!being) for (const [axis, sides] of OUTS) made.push(cutOut(grid, axis, sides));
  const all = made.map((shape) => { const unit = boxed(shape), outline = { ...outlineOf({ position: Float32Array.from(unit.position), index: Uint32Array.from(unit.index) }, UNIT), share: work.outline.share }; return { shape: unit, outline, from: work.id, family: work.family, triangles: unit.index.length / 3, off: unlike(work.outline, outline, heedOf(work.family)) }; }).sort((a, b) => a.triangles - b.triangles || a.off - b.off);
  let least = Infinity;
  return all.filter((f) => { if (f.off > least - 0.004 || (being && f.triangles < ALIVE)) return false; least = f.off; return true; });
}

/** The shapes on offer from `lot` works, as unlike one another as can be. */
export function offered(works: readonly Work[], lot: number): Far[] {
  const { picks } = medoids(works.map((w) => w.outline), works.map((w) => w.weight), works.map((w) => w.family), lot);
  return picks.flatMap((p) => { const w = works[p]; return w ? offers(w) : []; });
}

/** `count` shapes out of `pool` for all works, with at most `most` triangles in all, and each work's shape among them. */
export function shapesFor(works: readonly Work[], pool: readonly Far[], { count, most, say }: { readonly count: number; readonly most: number; readonly say: (line: string) => void }): { readonly shapes: Far[]; readonly of: number[]; readonly off: number[] } {
  const n = works.length, m = pool.length, D = new Float32Array(n * m);
  say(`${String(m)} shapes on offer`);
  // Each pass considers a shape for all the works in order. Keep its scores contiguous.
  pool.forEach((f, j) => { works.forEach((w, i) => { D[j * n + i] = w.weight * (unlike(w.outline, f.outline, heedOf(w.family)) + (w.family === f.family ? 0 : STRANGE)); }); });
  const pick = (price: number): { chosen: number[]; of: number[]; sum: number } => {
    const charge = Float64Array.from(pool, (f) => price * f.triangles);
    const cost = (i: number, j: number): number => (D[j * n + i] ?? 0) + (charge[j] ?? 0);
    const best = Float64Array.from(works, (w) => 1.2 * w.weight + 200 * price), chosen: number[] = [];
    const gains = new Float64Array(m).fill(Infinity);
    const add = (): boolean => {
      let at = -1, gain = 1e-9;
      for (let j = 0; j < m; j += 1) {
        // While the set only grows, the cost of a work can only fall. A previous gain bounds this one from above.
        if ((gains[j] ?? 0) <= gain || chosen.includes(j)) continue;
        let g = 0;
        const start = j * n, extra = charge[j] ?? 0;
        for (let i = 0; i < n; i += 1) {
          const c = (D[start + i] ?? 0) + extra, b = best[i] ?? 0;
          if (c < b) g += b - c;
        }
        gains[j] = g;
        if (g > gain) { gain = g; at = j; }
      }
      if (at < 0) return false;
      chosen.push(at);
      for (let i = 0; i < n; i += 1) best[i] = Math.min(best[i] ?? 0, cost(i, at));
      return true;
    };
    while (chosen.length < count && add()) { /* one more */ }
    // Then each in turn makes room for a better one.
    for (let round = 0; round < 2; round += 1) for (let k = 0; k < chosen.length; k += 1) {
      const out = chosen.splice(0, 1)[0] ?? 0;
      for (let i = 0; i < n; i += 1) { let b = Infinity; for (const j of chosen) b = Math.min(b, cost(i, j)); best[i] = b; }
      // Removing one shape may raise the cost. All bounds start afresh.
      gains.fill(Infinity);
      if (!add()) chosen.push(out);
    }
    const of = works.map((_, i) => { let b = 0; chosen.forEach((j, k) => { if (cost(i, j) < cost(i, chosen[b] ?? 0)) b = k; }); return b; });
    return { chosen, of, sum: of.reduce((s, k) => s + (pool[chosen[k] ?? 0]?.triangles ?? 0), 0) };
  };
  let low = 1e-6, high = 1.2e-2, got = pick(high);
  // A change of records or a new reserved shape may leave less room. Find a price that fits before narrowing the interval.
  for (let i = 0; got.sum > most && i < 4; i += 1) { low = high; high *= 2; got = pick(high); }
  if (got.sum > most) throw new Error('The far shapes do not fit the gallery triangle limit.');
  for (let k = 0; k < 9; k += 1) { const mid = Math.sqrt(low * high), now = pick(mid); say(`price ${mid.toExponential(2)}: ${String(now.sum)} triangles`); if (now.sum > most) low = mid; else { high = mid; got = now; } }
  const shapes = got.chosen.flatMap((j) => { const f = pool[j]; return f ? [f] : []; });
  return { shapes, of: got.of, off: works.map((w, i) => (D[(got.chosen[got.of[i] ?? 0] ?? 0) * n + i] ?? 0) / w.weight) };
}
