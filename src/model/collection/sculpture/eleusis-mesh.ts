/** Convert a hand-carved field to one watertight slab. Dimensions in docs/research/eleusis.md. */
import { Out } from './out.js';
import type { Built } from './out.js';
import type { Relief } from './eleusis-tools.js';
import { smooth } from './vec.js';

const WIDTH = 1.55;
const HEIGHT = 2.27;
const BACK = -.0625;
const FIELD = BACK + .085;
const CAST = { colour: '#a8a090', roughness: .71, metalness: 0 };
const MARBLE = { colour: '#bbb098', roughness: .48, metalness: 0 };

/**
 * Bisect both triangles meeting on the longest side together. A shared midpoint gets one error,
 * the larger of its own deviation and those of every subdivision below it, so neither side can
 * split without the other. The 2 × 3 root tiles divide the slab into twelve triangles.
 */
function refinement(r: Relief, crest: number): { split: Uint16Array; limit: number } {
  const { w, h, stride, z, stain, fragment } = r;
  const hist = new Uint32Array(4096);
  const split = new Uint16Array(z.length);
  // Quantize the error in 1/64 mm steps. Give the edge of a patch of marble some extra samples.
  const deviation = (k: number, d: number): number => {
    const a = k - d, b = k + d;
    return Math.min(220, Math.abs(2 * (z[k] ?? 0) - (z[a] ?? 0) - (z[b] ?? 0)) * 32)
      + Math.abs(2 * (stain[k] ?? 0) - (stain[a] ?? 0) - (stain[b] ?? 0)) * 110
      + (fragment[k] === fragment[a] && fragment[k] === fragment[b] ? 0 : 79);
  };
  const score = (k: number, error: number, border: boolean): void => {
    // Keep the crest at exactly 40 mm, even after thinning a flat section of the ledge.
    const rank = k === crest ? hist.length - 1 : Math.min(hist.length - 1, Math.ceil(error));
    split[k] = rank;
    hist[rank] = (hist[rank] ?? 0) + (border ? 4 : 2);
  };
  for (let step = 1; step < r.size; step *= 2) {
    const row = stride * step;
    for (let j = 0; j <= h; j += step) {
      const vertical = (j & step) !== 0;
      for (let i = vertical ? 0 : step; i <= w; i += 2 * step) {
        const k = j * stride + i;
        let e = deviation(k, vertical ? row : step);
        if (step > 1) {
          for (const dy of [-1, 1]) {
            if (j + dy < 0 || j + dy > h) continue;
            for (const dx of [-1, 1]) {
              if (i + dx < 0 || i + dx > w) continue;
              e = Math.max(e, (split[k + (dy * row + dx * step) / 2] ?? 0) + 1);
            }
          }
        }
        score(k, e, i === 0 || i === w || j === 0 || j === h);
      }
    }
    for (let j = step; j < h; j += 2 * step) {
      for (let i = step; i < w; i += 2 * step) {
        const k = j * stride + i;
        const children = Math.max(split[k - step] ?? 0, split[k + step] ?? 0, split[k - row] ?? 0, split[k + row] ?? 0);
        score(k, Math.max(deviation(k, row - step), deviation(k, row + step), children + 1), false);
      }
    }
  }
  // The closed slab adds two triangles per interior midpoint and four on its rim, including the back.
  let budget = (r.near ? 105_900 : 14_960) - 42;
  let limit = hist.length - 1;
  for (; limit > 0; limit--) {
    budget -= hist[limit] ?? 0;
    if (budget < 0) return { split, limit: limit + 1 };
  }
  return { split, limit };
}

export function slab(r: Relief): Built {
  const { z, w, h, stride, fragment, size } = r;
  const out = new Out('cast', !r.near);
  // Prefilter the heights before reducing the mesh. Leave the fine tool marks to the finish.
  const source = z.slice();
  const at = (k: number): number => source[k] ?? 0;
  let crest = 0;
  for (let j = 1; j < h; j++) {
    for (let i = 1; i < w; i++) {
      const k = j * stride + i;
      const a = at(k - 1) + at(k + 1) + at(k - stride) + at(k + stride);
      const b = at(k - 1 - stride) + at(k + 1 - stride) + at(k - 1 + stride) + at(k + 1 + stride);
      z[k] = .12 * a + .05 * b + .32 * at(k);
      if ((z[k] ?? 0) > (z[crest] ?? 0)) crest = k;
    }
  }
  const { split, limit } = refinement(r, crest);
  const ids = new Int32Array(z.length).fill(-1);
  const sx = WIDTH / w, sy = HEIGHT / h;
  // Restore the projection of the top lip lost to the prefilter.
  const scale = 40 / (z[crest] ?? 40);
  const vertical = (k: number): number => scale * (z[k] ?? 0);
  const vertex = (k: number): number => {
    const stored = ids[k] ?? -1;
    if (stored >= 0) return stored;
    const i = k % stride, j = Math.floor(k / stride);
    const height = vertical(k);
    const l = vertical(i > 0 ? k - 1 : k), a = vertical(j > 0 ? k - stride : k);
    const b = vertical(i < w ? k + 1 : k), d = vertical(j < h ? k + stride : k);
    const nx = (l - b) * .0005 / sx;
    const ny = (d - a) * .0005 / sy;
    const original = fragment[k] ?? 0;
    const warm = original === 6 ? 1 - smooth(0, 1, ((r.x(i) - 228) / 25) ** 2 + ((r.y(j) - 326) / 64) ** 2) : 0;
    let id = 0;
    const point = (): void => {
      id = out.vertex(i * sx - WIDTH / 2, HEIGHT - j * sy, FIELD + height * .001, nx, ny, 1, 1, warm);
    };
    if (original) out.as('marble', point);
    else point();
    ids[k] = id;
    return id;
  };
  const face = (p: number, q: number, a: number): void => {
    const middle = (p + q) / 2;
    // A final diagonal on an odd stride can have an integer mean one row out. Test its parity in X and Y.
    if (Number.isInteger(middle) && ((p % stride + q % stride) & 1) === 0 && (split[middle] ?? 0) >= limit) {
      face(a, p, middle);
      face(q, a, middle);
    } else {
      out.tri(vertex(p), vertex(q), vertex(a));
    }
  };
  out.part('carving', () => {
    for (let j = 0; j < h; j += size) {
      for (let i = 0; i < w; i += size) {
        const p = j * stride + i;
        const q = p + size * (stride + 1);
        face(p, q, p + size);
        face(q, p, p + stride * size);
      }
    }
  });

  const rear = out.vertexCount;
  const edge = (start: number, step: number, count: number, nx: number, ny: number): void => {
    let front = -1, back = -1, cap = -1;
    for (let i = 0; i <= count; i++) {
      const k = start + i * step;
      if ((ids[k] ?? -1) < 0) continue;
      const x = (k % stride) * sx - WIDTH / 2;
      const y = HEIGHT - Math.floor(k / stride) * sy;
      const f = out.vertex(x, y, FIELD + vertical(k) * .001, nx, ny, 0, .90);
      const b = out.vertex(x, y, BACK, nx, ny, 0, .76);
      const c = out.vertex(x, y, BACK, 0, 0, -1);
      if (front >= 0) {
        out.quad(front, f, b, back);
        out.tri(rear, cap, c);
      }
      front = f;
      back = b;
      cap = c;
    }
  };
  out.part('edges', () => {
    out.vertex(0, HEIGHT / 2, BACK, 0, 0, -1);
    edge(0, 1, w, 0, 1);
    edge(w, stride, h, 1, 0);
    edge(h * stride + w, -1, w, 0, -1);
    edge(h * stride, -stride, h, -1, 0);
  });
  const built = out.finish({ cast: CAST, marble: MARBLE });
  // Warmer stain through the middle of the large fragment.
  for (let i = 0; i < rear; i++) {
    const warm = out.amount[i] ?? 0;
    if (!warm) continue;
    built.colour[3 * i + 1] = (built.colour[3 * i + 1] ?? 0) * (1 - .17 * warm);
    built.colour[3 * i + 2] = (built.colour[3 * i + 2] ?? 0) * (1 - .31 * warm);
  }
  return built;
}
