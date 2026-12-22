/** Shared handling of highlights, tarnish and tool marks on the fountain casts.
 * The body's shallow folds use local extra samples instead of subdividing the
 * entire figure, so the cost follows the size of the feature. */
import { bell, finish, spot } from './carve.js';
import type { Built, Out, Palette } from './out.js';
import { add, cross, dot, mul, noise, norm, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

const bronze: Palette = {
  scudder: { colour: '#5c5143', roughness: .348, metalness: .71 },
  macmonnies: { colour: '#624c41', roughness: .296, metalness: .72 },
  locks: { colour: '#554837', roughness: .359, metalness: .70 },
  animal: { colour: '#504036', roughness: .385, metalness: .69 },
  foot: { colour: '#605443', roughness: .414, metalness: .66 },
  throat: { colour: '#281c13', roughness: .57, metalness: .49 },
  marble: { colour: '#dfb076', roughness: .31, metalness: .014 },
};

export function patina(out: Out, damp: number): Built {
  const built = finish(out, bronze);
  const { position: p, normal: n } = built.mesh, { colour, finish: f } = built;
  for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
    const x = p[i] ?? 0, y = p[i + 1] ?? 0, z = p[i + 2] ?? 0;
    const layers = noise(22 * x, 25 * y, 22 * z);
    const mottling = noise(95 * x, 101 * y, 94 * z);
    if ((f[j + 1] ?? 1) < .1) {
      // The Siena marble shows cloudy cream inclusions and darker ochre
      // seams. The broad veining crosses the turned mouldings.
      const band = noise(11 * x, y * 63 + z * 32 + x * 34 + layers, z * 11);
      const seam = Math.sin(x * 32 + y * 73 + z * 42 + 1.25 * layers + .42 * mottling);
      const vein = bell((seam + .31) * 4.3) * (.63 + mottling * .47);
      const cloudy = smooth(-.19, .52, .63 * layers + .48 * mottling + .68 * band);
      const cream = (.38 * cloudy + .41 * bell((seam - .24) * 4.7)) * smooth(-.53, .6, band);
      const value = 1.09 + .18 * band + .14 * layers + .14 * mottling - .28 * vein;
      colour[i] = Math.min(1, (colour[i] ?? 0) * value + .22 * cream);
      colour[i + 1] = Math.min(1, (colour[i + 1] ?? 0) * value * (1 + .15 * layers) + .34 * cream);
      colour[i + 2] = Math.min(1, (colour[i + 2] ?? 0) * value * (1 + .22 * layers + .2 * band) + .49 * cream);
      continue;
    }
    const low = smooth(damp + .052, damp - .025, y);
    const fine = noise(x * 227, y * 242, z * 219);
    const exposed = Math.max(0, n[i + 1] ?? 0);
    const ox = smooth(.29, .83, .44 * layers + .52 * mottling + .32 * fine + .155 * low);
    const wax = 1 + .12 * layers + .12 * mottling + .07 * fine + .075 * exposed;
    const green = ox * (.28 + low * .22);
    colour[i] = (colour[i] ?? 0) * wax * (1 - green * .29);
    colour[i + 1] = (colour[i + 1] ?? 0) * wax * (1 + green * .85);
    colour[i + 2] = (colour[i + 2] ?? 0) * wax * (1 + green * 1.78);
    f[j] = (f[j] ?? .35) + .03 * mottling + .024 * fine - .032 * exposed + .055 * green;
    f[j + 1] = (f[j + 1] ?? .7) - .14 * green;
  }
  return built;
}

/** Rework an isolated part in its own frame. Use the actual, triangulated
 * surface to carry the highlight around small concavities and ridges. */
export function chase(out: Out, build: () => void, sculpt: (p: V3, i: number) => V3): void {
  const first = out.vertexCount, start = out.idx.length;
  build();
  const position = (i: number): V3 => [out.pos[3 * i] ?? 0, out.pos[3 * i + 1] ?? 0, out.pos[3 * i + 2] ?? 0];
  for (let i = first; i < out.vertexCount; i++) {
    const p = sculpt(position(i), i);
    for (let k = 0; k < 3; k++) {
      out.pos[3 * i + k] = Math.fround(p[k] ?? 0);
      out.nor[3 * i + k] = 0;
    }
  }
  for (let i = start; i < out.idx.length; i += 3) {
    const a = out.idx[i] ?? 0, b = out.idx[i + 1] ?? 0, c = out.idx[i + 2] ?? 0, p = position(a);
    const [u, v, w] = cross(sub(position(b), p), sub(position(c), p));
    for (const j of [a * 3, b * 3, c * 3]) {
      out.nor[j] = (out.nor[j] ?? 0) + u;
      out.nor[j + 1] = (out.nor[j + 1] ?? 0) + v;
      out.nor[j + 2] = (out.nor[j + 2] ?? 0) + w;
    }
  }
  for (let i = first * 3; i < out.nor.length; i += 3) {
    const n = norm([out.nor[i] ?? 0, out.nor[i + 1] ?? 0, out.nor[i + 2] ?? 0]);
    for (let k = 0; k < 3; k++) out.nor[i + k] = Math.fround(n[k] ?? 0);
  }
}

/** A small dimple and the rolled lower lip on the convex surface of the abdomen.
 * Run before the head and other parts are attached. Share each bisected edge
 * exactly, even where the neighbouring triangle remains at a coarser spacing. */
export function navel(out: Out, centre: V3, size: number): void {
  if (out.far) return;
  const pos = (i: number): V3 => [out.pos[i * 3] ?? 0, out.pos[i * 3 + 1] ?? 0, out.pos[i * 3 + 2] ?? 0];
  const n = (i: number): V3 => [out.nor[i * 3] ?? 0, out.nor[i * 3 + 1] ?? 0, out.nor[i * 3 + 2] ?? 0];
  for (let round = 0; round < 3; round++) {
    const old = out.idx.splice(0), count = out.vertexCount;
    const edges = new Map<number, number>();
    const mid = (a: number, b: number): number => {
      const k = Math.min(a, b) * count + Math.max(a, b);
      const found = edges.get(k);
      if (found !== undefined) return found;
      const x = pos(a), y = pos(b), m = mul(add(x, y), .5);
      const v = sub(m, centre);
      if (dot(v, v) > (size * (35 - 6 * round)) ** 2) return -1;
      const normA = n(a), normB = n(b), normal = norm(add(normA, normB));
      const bump = dot(sub(y, x), sub(normB, normA)) / 8;
      const j = out.vertex(...add(m, mul(normal, bump)), ...normal);
      edges.set(k, j);
      return j;
    };
    for (let i = 0; i < old.length; i += 3) {
      const a = old[i] ?? 0, b = old[i + 1] ?? 0, c = old[i + 2] ?? 0;
      const u = mid(a, b), v = mid(b, c), w = mid(c, a);
      const split = (p: number, q: number, r: number, h: number, k: number): void => {
        out.tri(p, h, r);
        if (k < 0) out.tri(h, q, r);
        else {
          out.tri(h, q, k);
          out.tri(h, k, r);
        }
      };
      if (u >= 0 && v >= 0 && w >= 0) {
        out.tri(a, u, w);
        out.tri(b, v, u);
        out.tri(c, w, v);
        out.tri(u, v, w);
      } else if (u >= 0 && w < 0) split(a, b, c, u, v);
      else if (v >= 0 && u < 0) split(b, c, a, v, w);
      else if (w >= 0) split(c, a, b, w, u);
      else out.tri(a, b, c);
    }
  }
  const relief = (x: number, y: number): number => {
    const u = x + .11 * y;
    const r = Math.hypot(u, y * .83);
    return -3.4 * spot(u / 7.4, y / 10.8) - 3.5 * spot(u / 3.6, (y - 1) / 3.2)
      + .68 * bell((r - 8.6) / 3.9) + 1.8 * spot((u - 1.4) / 4.4, (y + 2.7) / 2.25);
  };
  for (let i = 0; i < out.vertexCount; i++) {
    const [x, y, z] = mul(sub(pos(i), centre), 1 / size);
    if (Math.abs(x) > 25 || Math.abs(y) > 30 || Math.abs(z) > 24) continue;
    const h = relief(x, y);
    const dx = relief(x + .5, y) - relief(x - .5, y), dy = relief(x, y + .5) - relief(x, y - .5);
    out.pos[i * 3 + 2] = (out.pos[i * 3 + 2] ?? 0) + h * size;
    const normal = norm(add(n(i), [-dx, -dy, 0]));
    for (let k = 0; k < 3; k++) out.nor[i * 3 + k] = normal[k] ?? 0;
    out.shade[i] = 1 - .36 * spot(x / 4, y / 5);
  }
}
