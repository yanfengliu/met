/**
 * The outside of a crown as it looks from afar: a seamless square of leafy boughs, each a dome of sprays, with the dark of the crown between them. The trees
 * drawn as whole bodies wear it (./far-trees.ts). Channels:
 *   red: how light the leaf is, 0.5 on average over the tile; green and blue: how the surface leans along the tile's two sides, 0.5 for not at all;
 *   alpha: how far out it stands, 0 in a gap.
 */
import { seeded } from '../model/site/random.js';

const SIDE = 512;
export { SIDE as FOLIAGE_SIDE };
/** The tile's side on a crown, metres: a leaf of 11 cm is then five or six texels long. */
export const FOLIAGE_TILE = 9.6;
const TEXEL = FOLIAGE_TILE / SIDE;
/** The boughs' ends, in rows by turns: between 80 cm and 1.6 m across, as the photograph from the air shows them (docs/research/exterior-images.md #74). */
const ROW = 9;
/** A choice: sprays about 30 cm long, two or three deep, each one of a few dozen cut beforehand. */
const SPRAYS = 4200;
const CUTS = 48;
const LEAVES = 6;

const texel = (x: number, y: number): number => (y & (SIDE - 1)) * SIDE + (x & (SIDE - 1));

/** The boughs' relief: how high each texel stands, 0 to 1, and how it leans. */
function boughs(random: () => number): { readonly high: Float32Array; readonly lean: Float32Array } {
  const high = new Float32Array(SIDE * SIDE);
  const lean = new Float32Array(SIDE * SIDE * 2);
  const step = SIDE / ROW;
  for (let row = 0; row < ROW; row += 1) {
    for (let column = 0; column < ROW; column += 1) {
      const cx = (column + (row % 2) * 0.5 + 0.7 * (random() - 0.5)) * step;
      const cy = (row + 0.7 * (random() - 0.5)) * step;
      const r = step * (0.42 + 0.36 * random());
      const [top, ripple, way] = [0.5 + 0.5 * random(), 3 + Math.floor(random() * 3), random() * 6.3];
      const [wayC, wayS] = [Math.cos(way), Math.sin(way)];
      const reach = Math.ceil(r * 1.16);
      const [x0, y0] = [Math.round(cx), Math.round(cy)];
      for (let j = -reach; j <= reach; j += 1) {
        const dy = y0 + j - cy;
        for (let i = -reach; i <= reach; i += 1) {
          const dx = x0 + i - cx;
          const d2 = dx * dx + dy * dy;
          if (d2 >= (1.16 * r) ** 2) continue;
          // No bough is round: each has three to five shoulders, a wave round it, whose angle is that of (dx, dy) as many times over.
          const d = Math.sqrt(d2) || 1;
          const [c, s] = [dx / d, dy / d];
          let [re, im] = [c, s];
          for (let n = 1; n < ripple; n += 1) {
            const real = re * c - im * s;
            im = re * s + im * c;
            re = real;
          }
          const own = r * (1 + 0.16 * (im * wayC + re * wayS));
          if (d >= own) continue;
          const rise = top * Math.sqrt(1 - (d / own) ** 2);
          const at = texel(x0 + i, y0 + j);
          if (rise <= (high[at] ?? 0)) continue;
          high[at] = rise;
          lean[2 * at] = dx / own;
          lean[2 * at + 1] = dy / own;
        }
      }
    }
  }
  return { high, lean };
}

/** A spray cut out once: its texels from its foot, how light each is, 0 for the shade it throws on what lies under it, and how each leans. */
interface Cut {
  readonly x: Int8Array;
  readonly y: Int8Array;
  readonly tone: Float32Array;
  readonly leanX: Float32Array;
  readonly leanY: Float32Array;
}

/** Leaves to both sides of a twig, one at its tip. */
function cut(turn: number, random: () => number): Cut {
  const leaf = 0.05 / TEXEL;
  const box = Math.ceil(8 * leaf);
  const wide = 2 * box + 1;
  const tone = new Float32Array(wide * wide).fill(-1);
  const leans = new Float32Array(wide * wide * 2);
  for (let n = 0; n < LEAVES; n += 1) {
    const along = ((n + 0.5) / LEAVES) * 5 * leaf;
    const side = n === LEAVES - 1 ? 0 : n % 2 === 0 ? 1 : -1;
    const way = turn + side * (0.75 + 0.3 * random());
    const [c, s] = [Math.cos(way), Math.sin(way)];
    const [cx, cy] = [along * Math.cos(turn) + 0.95 * leaf * c, along * Math.sin(turn) + 0.95 * leaf * s];
    const [long, broad] = [leaf * (0.95 + 0.3 * random()), leaf * (0.5 + 0.16 * random())];
    const [light, leanX, leanY] = [0.84 + 0.32 * random(), 0.4 * (random() - 0.5), 0.4 * (random() - 0.5)];
    for (let j = -box; j <= box; j += 1) {
      for (let i = -box; i <= box; i += 1) {
        const u = ((i - cx) * c + (j - cy) * s) / long;
        const v = ((j - cy) * c - (i - cx) * s) / broad;
        const off = u * u + v * v;
        const at = (j + box) * wide + i + box;
        if (off <= 1) {
          tone[at] = light * (1 + 0.16 * u);
          leans[2 * at] = leanX;
          leans[2 * at + 1] = leanY;
        } else if (off < 1.7 && tone[at] === -1) tone[at] = 0;
      }
    }
  }
  const kept = Array.from(tone.keys()).filter((at) => (tone[at] ?? -1) >= 0);
  return {
    x: Int8Array.from(kept, (at) => (at % wide) - box), y: Int8Array.from(kept, (at) => Math.floor(at / wide) - box), tone: Float32Array.from(kept, (at) => tone[at] ?? 0),
    leanX: Float32Array.from(kept, (at) => leans[2 * at] ?? 0), leanY: Float32Array.from(kept, (at) => leans[2 * at + 1] ?? 0),
  };
}

const byte = (v: number): number => Math.round(255 * Math.min(1, Math.max(0, v)));

/** The tile's bytes: the same every time. */
export function foliageTexels(): Uint8Array<ArrayBuffer> {
  const random = seeded(3307);
  const { high, lean } = boughs(random);
  const light = new Float32Array(SIDE * SIDE);
  const data = new Uint8Array(SIDE * SIDE * 4);
  for (let at = 0; at < light.length; at += 1) {
    const h = high[at] ?? 0;
    light[at] = 0.07 + 0.2 * h;
    data[4 * at + 1] = 128 + 60 * (lean[2 * at] ?? 0);
    data[4 * at + 2] = 128 + 60 * (lean[2 * at + 1] ?? 0);
    data[4 * at + 3] = 200 * h;
  }
  const cuts = Array.from({ length: CUTS }, (_, k) => cut(((k + random()) / CUTS) * 2 * Math.PI, random));
  // Sprays lie on the boughs, the highest last, over those below them.
  const sprays = Array.from({ length: SPRAYS }, () => {
    const [x, y] = [Math.floor(random() * SIDE), Math.floor(random() * SIDE)];
    const at = texel(x, y);
    return { x, y, at, h: (high[at] ?? 0) + 0.24 * (random() - 0.5) };
  }).filter(({ h }) => h > 0.1).sort((a, b) => a.h - b.h);
  for (const { x, y, at: root, h } of sprays) {
    const spray = cuts[Math.floor(random() * CUTS)];
    if (spray === undefined) continue;
    const own = (0.3 + 0.46 * h) * (0.56 + 0.88 * random());
    const [leanX, leanY] = [0.46 * (lean[2 * root] ?? 0) + 0.8 * (random() - 0.5), 0.46 * (lean[2 * root + 1] ?? 0) + 0.8 * (random() - 0.5)];
    const out = byte(0.12 + 0.88 * h);
    for (let k = 0; k < spray.x.length; k += 1) {
      const at = texel(x + (spray.x[k] ?? 0), y + (spray.y[k] ?? 0));
      const tone = spray.tone[k] ?? 0;
      if (tone === 0) {
        light[at] = (light[at] ?? 0) * 0.82;
        continue;
      }
      light[at] = own * tone;
      data[4 * at + 1] = byte(0.5 + 0.5 * (leanX + (spray.leanX[k] ?? 0)));
      data[4 * at + 2] = byte(0.5 + 0.5 * (leanY + (spray.leanY[k] ?? 0)));
      data[4 * at + 3] = out;
    }
  }
  let sum = 0;
  for (const value of light) sum += value;
  const share = (0.5 * light.length) / sum;
  for (let at = 0; at < light.length; at += 1) data[4 * at] = byte((light[at] ?? 0) * share);
  return data;
}
