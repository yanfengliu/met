/**
 * The Great Hall's flowers (docs/research/interior-images.md #P1): over the desk a wide cloud of slender branches thick with white blossom, russet only
 * where they leave the vase; in each of the four pier niches a mound of round cream-white blooms among dark leaves that fills the niche to its arch and
 * spills forward off its shelf. The kinds are dogwood and cherry over the desk, garden roses and quince in the niches, as a spring arrangement has them;
 * single stems and the blush among the white are this model's own. Every petal, leaf and stem is a closed solid, and one vertex-coloured material serves all.
 */
import { Color, Float32BufferAttribute, Vector3, type BufferGeometry } from 'three';

import { MeshBuilder, planeAxes } from '../lib/builder.js';
import { seededRandom } from '../lib/organic.js';

const BARK = new Color('#5b4034');
const TWIG = new Color('#84664f');
const GREEN = [new Color('#46612f'), new Color('#5f7d3a'), new Color('#7f9a4c'), new Color('#37502b')] as const;
/** Young quince leaves, the dark red-brown that P1 shows round the vase's mouth. */
const RUSSET = [new Color('#6b3a2e'), new Color('#84503a'), new Color('#7a4a30')] as const;
const WHITE = [new Color('#fbf8f0'), new Color('#f7f3e8'), new Color('#fdfbf6'), new Color('#faf1ea'), new Color('#f6dedd')] as const;
const CREAM = [new Color('#f8f4e4'), new Color('#f2efd8'), new Color('#fbf8ee'), new Color('#f7e9df'), new Color('#eef0d2')] as const;
const HEART = new Color('#d3c069');
const TURN = Math.PI * (3 - Math.sqrt(5));

type Rng = () => number;
const pick = (from: readonly Color[], random: Rng): Color => from[Math.floor(random() * from.length)] ?? HEART;

/** The rows of a round bloom from its stalk to its middle: radius and height over its base in radii, how deep its rim is notched, its turn, and its shade. */
const BLOOM: readonly (readonly [w: number, h: number, notch: number, phase: number, shade: number])[] = [
  [0, -0.3, 0, 0, 0.5], [1, 0.06, 0.09, 0, 1], [0.72, 0.14, 0, 0.35, 0.74], [0.79, 0.4, 0.09, 0.35, 1], [0.48, 0.42, 0, 0.7, 0.74], [0.45, 0.62, 0.12, 0.7, 0.98], [0, 0.52, 0, 0.7, 0.82],
];
/** Points round a bloom, three to a petal: the notch beside it and its two shoulders. */
const BLOOM_ROUND = 12;

/** What the arrangements are put together from. */
class Stems {
  private readonly b = new MeshBuilder();
  private readonly colours: number[] = [];

  private colour(c: Color, shade = 1): void {
    while (this.colours.length < this.b.vertexCount * 3) this.colours.push(c.r * shade, c.g * shade, c.b * shade);
  }

  /** A branch through `line`, three-sided, tapering from `r` to a point, or to a cut end `end` thick. */
  branch(line: readonly Vector3[], r: number, tint: Color, end = 0): void {
    const { b } = this;
    const [first, second] = line;
    const last = line.at(-1);
    if (first === undefined || second === undefined || last === undefined) return;
    const { u, v } = planeAxes(second.clone().sub(first).normalize());
    const n = line.length;
    const rows = line.map((p, k) => Array.from({ length: 3 }, (_, i) => {
      const a = (i / 3) * 2 * Math.PI;
      const w = k === n - 1 ? end : r * (1 - 0.72 * (k / (n - 1)));
      return p.clone().addScaledVector(u, w * Math.cos(a)).addScaledVector(v, w * Math.sin(a));
    }));
    b.grid(rows, { wrapU: true });
    b.polygon([...(rows[0] ?? [])].reverse());
    if (end > 0) b.polygon(rows.at(-1) ?? []);
    this.colour(tint);
  }

  /** An open blossom at `base` looking along `face`: four or five round petals cut as one leaf of paper with a raised heart, its back drawn to a point. */
  blossom(base: Vector3, face: Vector3, r: number, tint: Color, turn: number, petals: 4 | 5, light = 1): void {
    const { b } = this;
    const { u, v } = planeAxes(face);
    const rim: Vector3[] = [];
    const point = (p: Vector3, side: number): number => b.vertexAt(p, p.clone().sub(base).normalize().multiplyScalar(0.55).addScaledVector(face, side));
    for (let k = 0; k < petals; k++) {
      // The gap before the petal, its two shoulders and its tip between them.
      for (const [t, w, h] of [[-0.5, 0.5, 0.06], [-0.3, 0.88, 0.22], [0, 1.05, 0.3], [0.3, 0.9, 0.2]] as const) {
        const a = turn + ((k + t) / petals) * 2 * Math.PI;
        rim.push(base.clone().addScaledVector(u, r * w * Math.cos(a)).addScaledVector(v, r * w * Math.sin(a)).addScaledVector(face, r * h));
      }
    }
    const side = (way: number, shade: number): number[] => rim.map((p, k) => {
      const at = point(p, way);
      this.colour(tint, light * (k % 4 === 0 ? shade * 0.8 : shade));
      return at;
    });
    const [front, back] = [side(1, 1), side(-1, 0.94)];
    const heart = b.vertexAt(base.clone().addScaledVector(face, r * 0.14), face);
    this.colour(HEART);
    const stalk = b.vertexAt(base.clone().addScaledVector(face, -r * 0.14), face.clone().negate());
    this.colour(tint, 0.8 * light);
    const n = rim.length;
    for (let k = 0; k < n; k++) {
      const next = (k + 1) % n;
      b.triangle(heart, front[k] ?? 0, front[next] ?? 0);
      b.triangle(stalk, back[next] ?? 0, back[k] ?? 0);
    }
  }

  /** A full round bloom, a garden rose or a peony: three rows of petals, each row's notched rim standing over the shadow of the next. */
  bloom(base: Vector3, face: Vector3, r: number, tint: Color, random: Rng): void {
    const { b } = this;
    const { u, v } = planeAxes(face);
    const turn = 6 * random();
    const rows = BLOOM.map(([w, h, notch, phase]) => Array.from({ length: BLOOM_ROUND }, (_, k) => {
      // No two petals are alike: each point of a rim strays a little.
      const a = turn + phase + ((k + 0.3 * (random() - 0.5)) / BLOOM_ROUND) * 2 * Math.PI;
      const wide = r * w * (1 + (k % 3 === 0 ? -1.2 * notch : 0.4 * notch) + 0.8 * notch * (random() - 0.5));
      return base.clone().addScaledVector(u, wide * Math.cos(a)).addScaledVector(v, wide * Math.sin(a)).addScaledVector(face, r * (h + notch * (random() - 0.3)));
    }));
    const mark = b.vertexCount;
    b.grid(rows, { wrapU: true });
    const each = (b.vertexCount - mark) / rows.length;
    for (let k = mark; k < b.vertexCount; k++) {
      const [, , notch = 0, , full = 1] = BLOOM[Math.floor((k - mark) / each)] ?? [];
      const shade = notch > 0 && ((k - mark) % each) % 3 === 0 ? 0.88 * full : full;
      this.colours.push(tint.r * shade, tint.g * (shade < 1 ? shade * 1.01 : 1), tint.b * shade * shade);
    }
  }

  /** A bud, or a cluster too far off to tell: a three-sided spindle from `a` to `c`. */
  bud(a: Vector3, c: Vector3, wide: number, tint: Color): void {
    const { b } = this;
    const axis = c.clone().sub(a).normalize();
    const { u, v } = planeAxes(axis);
    const middle = a.clone().lerp(c, 0.55);
    const ring = Array.from({ length: 3 }, (_, k) => {
      const t = (k / 3) * 2 * Math.PI;
      const out = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
      return b.vertexAt(middle.clone().addScaledVector(out, wide), out);
    });
    const [foot, tip] = [b.vertexAt(a, axis.clone().negate()), b.vertexAt(c, axis)];
    for (let k = 0; k < 3; k++) {
      const [p, q] = [ring[k] ?? 0, ring[(k + 1) % 3] ?? 0];
      b.triangle(p, q, tip);
      b.triangle(q, p, foot);
    }
    this.colour(tint);
  }

  /** A leaf from `base` to `tip`, folded along its middle, `wide` to each side; `face` is roughly its upper side. One that stands in the shade behind others is a plain lozenge. */
  leaf(base: Vector3, tip: Vector3, face: Vector3, wide: number, tint: Color, shaded = false): void {
    const { b } = this;
    const axis = tip.clone().sub(base).normalize();
    const side = new Vector3().crossVectors(axis, face).normalize();
    const top = new Vector3().crossVectors(side, axis).normalize();
    const at = (t: number, w: number, h: number): Vector3 => base.clone().lerp(tip, t).addScaledVector(side, w * wide).addScaledVector(top, h * wide);
    const outline = shaded ? [at(0, 0, 0), at(0.45, 1, 0.1), at(1, 0, -0.1), at(0.45, -1, 0.1)] : [at(0, 0, 0), at(0.28, 0.82, 0.12), at(0.62, 0.86, 0.1), at(1, 0, -0.1), at(0.62, -0.86, 0.1), at(0.28, -0.82, 0.12)];
    const half = outline.length / 2;
    for (const s of [1, -1]) {
      const n = top.clone().multiplyScalar(s);
      const ridge = b.vertexAt(at(0.45, 0, -0.22 + s * 0.1), n);
      const ring = outline.map((p, k) => b.vertexAt(p, n.clone().addScaledVector(side, k % half === 0 ? 0 : k < half ? -0.45 * s : 0.45 * s)));
      ring.forEach((p, k) => {
        const q = ring[(k + 1) % ring.length] ?? 0;
        if (s > 0) b.triangle(ridge, p, q);
        else b.triangle(ridge, q, p);
      });
    }
    this.colour(tint, shaded ? 0.55 : 1);
  }

  /** The dark inside of a mound of leaves: a ragged ball about `centre`, `size` to each side, that shuts out what stands behind. No two of its faces are one green. Its foot, below y = 0, stands in a mouth `mouth` wide to each side. */
  shade(centre: Vector3, size: Vector3, mouth: number, random: Rng): void {
    const { b } = this;
    const [rings, steps] = [6, 9];
    const rows = Array.from({ length: rings + 1 }, (_, j) => Array.from({ length: steps }, (_, k) => {
      const [up, a] = [Math.PI * (j / rings - 0.5), ((k + 0.5 * (j % 2)) / steps) * 2 * Math.PI];
      const r = j === 0 || j === rings ? 1 : 0.76 + 0.4 * random();
      const p = new Vector3(Math.cos(up) * Math.sin(a), Math.sin(up), Math.cos(up) * Math.cos(a)).multiplyScalar(r).multiply(size).add(centre);
      const inward = p.y < 0 ? Math.min(1, mouth / Math.hypot(p.x, p.z)) : 1;
      return p.multiply(new Vector3(inward, 1, inward));
    }));
    for (let j = 0; j < rings; j++) {
      for (let k = 0; k < steps; k++) {
        const n = (k + 1) % steps;
        const [p, q, s, t] = [rows[j]?.[k], rows[j]?.[n], rows[j + 1]?.[n], rows[j + 1]?.[k]];
        if (p === undefined || q === undefined || s === undefined || t === undefined) continue;
        for (const face of [[p, q, s], [p, s, t]]) {
          // At the poles a row is one point.
          if (face.some((v, i) => v.distanceToSquared(face[(i + 1) % 3] ?? v) < 1e-12)) continue;
          b.polygon(face);
          this.colour(pick(GREEN, random), 0.3 + 0.35 * random());
        }
      }
    }
  }

  build(): BufferGeometry {
    const g = this.b.build();
    g.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    return g;
  }
}

const jitter = (p: Vector3, by: number, random: Rng): Vector3 => new Vector3(p.x + (random() - 0.5) * by, p.y + (random() - 0.5) * by, p.z + (random() - 0.5) * by);
/** A bend from `a` toward `c` that leaves along the line to `bend`, as `steps` + 1 points. */
const bow = (a: Vector3, bend: Vector3, c: Vector3, steps: number): Vector3[] => Array.from({ length: steps + 1 }, (_, k) => {
  const t = k / steps;
  return a.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(bend, 2 * t * (1 - t)).addScaledVector(c, t * t);
});
/** The point a share `t` of the way along a line of evenly spaced points. */
const on = (line: readonly Vector3[], t: number): Vector3 => {
  const at = Math.min(0.9999, Math.max(0, t)) * (line.length - 1);
  const k = Math.floor(at);
  const [p, q] = [line[k] ?? new Vector3(), line[k + 1] ?? new Vector3()];
  return p.clone().lerp(q, at - k);
};

/** Sizes of the cloud over the desk: how far it reaches to each side of the vase, how high over its mouth, and how deep the branches stand in it. */
export const DESK_BOUQUET = { reach: 1.3, rise: 1.5, neck: 0.13 } as const;

/** The desk's arrangement. The origin is on the floor of the vase's mouth, where the branches stand. */
export function deskBouquet(): BufferGeometry {
  const s = new Stems();
  const random = seededRandom(1970);
  const { reach, rise, neck } = DESK_BOUQUET;
  const [long, short] = [43, 17];
  for (let i = 0; i < long + short; i++) {
    // Long branches spread evenly over a dome that starts a third of the way up it, and shorter ones fill it.
    const outer = i < long;
    const share = outer ? (i + 0.5) / long : (i - long + 0.5) / short;
    const up = 1 - (outer ? 0.6 : 0.7) * share;
    const a = i * TURN + 0.3 * random();
    const flat = Math.sqrt(1 - up * up);
    const length = outer ? 0.86 + 0.14 * random() : 0.48 + 0.26 * random();
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const root = new Vector3(c * 0.09 * flat, 0, d * 0.09 * flat);
    const lip = new Vector3(c * (0.05 + 0.18 * flat), neck, d * (0.05 + 0.18 * flat));
    const tip = new Vector3(c * reach * flat * length, neck + rise * up * length, d * reach * flat * length);
    const bend = new Vector3(c * reach * flat * length * 0.36, neck + rise * up * length * 0.66, d * reach * flat * length * 0.36);
    const line = [root, ...bow(lip, bend, tip, 2)];
    s.branch(line, outer ? 0.0075 : 0.006, outer ? BARK : TWIG);
    const stem = line.slice(1);
    const out = tip.clone().sub(bend).normalize();
    const flower = (p: Vector3, r: number): void => { s.blossom(p, jitter(out, 1.4, random).normalize(), r, pick(WHITE, random), random() * 6, random() < 0.8 ? 4 : 5, outer ? 1 : 0.88); };
    const open = outer ? 4 : 3;
    for (let k = 0; k < open; k++) flower(jitter(on(stem, 0.36 + (0.64 * (k + 0.9 * random())) / open), 0.05, random), 0.057 + 0.019 * random());
    for (let k = 0; k < (outer ? 2 : 1); k++) {
      const from = on(stem, 0.4 + 0.26 * k + 0.1 * random());
      const to = from.clone().addScaledVector(jitter(out, 1.3, random).normalize(), 0.2 + 0.14 * random());
      s.branch([from, to], 0.004, TWIG);
      flower(to, 0.052 + 0.016 * random());
      const p = from.clone().lerp(to, 0.55);
      s.bud(p, p.clone().addScaledVector(jitter(out, 1.6, random).normalize(), 0.05), 0.017, pick(WHITE, random));
    }
    const bud = on(stem, 0.3 + 0.7 * random());
    s.bud(bud, bud.clone().addScaledVector(jitter(out, 1.6, random).normalize(), 0.05 + 0.02 * random()), 0.018 + 0.006 * random(), pick(WHITE, random));
    // Russet and green leaves crowd the mouth.
    if (i % 2 === 0) {
      const base = on(stem, 0.16 * random());
      const way = jitter(new Vector3(c, 0.5, d), 1, random).normalize();
      s.leaf(base, base.clone().addScaledVector(way, 0.16 + 0.12 * random()), new Vector3(0, 1, 0), 0.036 + 0.018 * random(), pick(i % 6 === 0 ? GREEN : RUSSET, random));
    }
  }
  return s.build();
}

/**
 * Limits of a niche's arrangement: the opening's half width with a finger to spare and its springing while it stands inside the pier, and how far it may spread
 * before it. The consoles beside the niche begin at `consoles`, and there it keeps to the opening for as far as they stand out.
 */
export const NICHE_BOUQUET = { inside: 0.51, springing: 1.25, consoles: 0.72, front: 0.27, back: -0.2, spread: 0.95, rise: 1.6, forward: 0.78, droop: 0.34 } as const;
/** The urn's rim in the arrangement's frame, and how far before it what hangs down hangs. */
const RIM = { r: 0.276, clear: 0.33 } as const;

/** A niche's arrangement: the origin is in the middle of its urn's mouth, +Z is away from the pier. */
export function nicheBouquet(): BufferGeometry {
  const s = new Stems();
  const random = seededRandom(1902);
  const { inside, springing, consoles, front, back, spread, rise, forward, droop } = NICHE_BOUQUET;
  const fit = (p: Vector3, r = 0): Vector3 => {
    // Between the strips it keeps to the opening and under its round head, and it stays off the niche's back and off the shelf's edge.
    const edge = p.y + r > consoles ? front + 0.17 : front;
    const head = Math.sqrt(Math.max(0, inside * inside - Math.max(0, p.y + r - springing) ** 2));
    const wide = p.z - r < edge ? head : head + (spread - head) * Math.min(1, (p.z - r - edge) / 0.12);
    const over = p.y - r < -0.02 && Math.hypot(p.x, p.z) > RIM.r - 0.05 ? RIM.clear + r : back + r;
    return new Vector3(Math.min(wide - r, Math.max(r - wide, p.x)), p.y, Math.min(forward - r, Math.max(over, p.z)));
  };
  // The mound leans out over the shelf. A share `k` of the way from its middle to its skin, toward `way`:
  const mound = (way: Vector3, k: number): Vector3 => new Vector3(way.x * 0.68 * k, 0.33 + way.y * (way.y > 0 ? 0.62 : 0.5) * k, 0.08 + way.z * 0.5 * k);
  const toward = (i: number, of: number, top: number, foot: number): Vector3 => {
    const y = top + (foot - top) * ((i + 0.5) / of);
    const a = ((i * 0.618034) % 1) * 1.16 * Math.PI - 0.08 * Math.PI;
    const flat = Math.sqrt(1 - y * y);
    return new Vector3(Math.cos(a) * flat, y, Math.sin(a) * flat);
  };
  s.shade(new Vector3(0, 0.32, 0.07), new Vector3(0.4, 0.39, 0.18), 0.15, random);
  const blooms = 22;
  const round: { readonly at: Vector3; readonly face: Vector3; readonly r: number }[] = [];
  /** Whether what runs from `p` to `q`, `wide` to each side, neither cuts a bloom nor hides its face; it may pass behind one. */
  const clear = (p: Vector3, q: Vector3, wide: number): boolean => round.every(({ at, face, r }) => [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1].every((t) => {
    const off = p.clone().lerp(q, t).sub(at).divideScalar(r);
    const high = off.dot(face);
    const out = off.addScaledVector(face, -high).length();
    return out > 1 + (0.6 * wide) / r || high < 0.36 * out - 0.36 || high > 1.2;
  }));
  for (let i = 0; i < blooms; i++) {
    const way = toward(i, blooms, 0.94, -0.76);
    const r = 0.084 + 0.042 * random();
    const at = fit(jitter(mound(way, 0.92), 0.07, random), r);
    const face = jitter(way.clone().setZ(way.z + 0.25), 0.5, random).normalize();
    s.bloom(at, face, r, pick(CREAM, random), random);
    round.push({ at, face, r });
    s.branch([new Vector3(way.x * 0.1, -0.1, 0.04), at.clone().addScaledVector(way, -0.3 * r)], 0.008, GREEN[3]);
  }
  /** Whether `p` is in the urn's lip or its neck, and whether a leaf from `p` to `q` passes through them, which its ends may both clear. */
  const inLip = (p: Vector3): boolean => p.y < 0.02 && p.y > -0.15 && Math.abs(Math.hypot(p.x, p.z) - RIM.r) < 0.055;
  const cutsLip = (p: Vector3, q: Vector3, face: Vector3, wide: number): boolean => {
    const side = new Vector3().crossVectors(q.clone().sub(p), face).setLength(0.9 * wide);
    return [0, 0.28, 0.45, 0.62, 1].some((t) => [-1, 0, 1].some((e) => inLip(p.clone().lerp(q, t).addScaledVector(side, t % 1 === 0 ? 0 : e))));
  };
  // Leaves between them, some hanging over the urn's lip, and a second layer in their shade. Each looks for a way out past the blooms.
  const leaves = 90;
  for (let i = 0; i < leaves; i++) {
    const way = toward(i, leaves, 0.96, -0.9);
    const deep = i % 5 < 2;
    const wide = 0.046 + 0.018 * random();
    for (let tries = 0; tries < 7; tries++) {
      const from = fit(jitter(mound(way, deep ? 0.6 : 0.76), 0.08 + 0.03 * tries, random), 0.02);
      const lie = jitter(way.clone().setY(way.y - 0.25), 1.5, random).normalize();
      const to = fit(from.clone().addScaledVector(lie, 0.18 + 0.09 * random()), 0.01);
      if (to.distanceTo(from) < 0.12 || !clear(from, to, wide)) continue;
      const tint = pick(GREEN, random);
      if (!cutsLip(from, to, way, wide)) s.leaf(from, to, way, wide, tint, deep);
      break;
    }
  }
  // Quince branches stand up out of it to the niche's arch, and two hang over the shelf. Their flowers sit on the bare wood.
  const sprays = 7;
  for (let i = 0; i < sprays; i++) {
    const u = ((i * 0.618034 + 0.31) % 1) * 2 - 1;
    const down = i % 4 === 3;
    const tip = fit(down ? new Vector3(u * 0.62 + 0.14 * Math.sign(u), -droop * (0.7 + 0.3 * random()), 0.6) : new Vector3(u * (0.42 + 0.3 * random()), rise * (1 - 0.4 * u * u) * (0.84 + 0.16 * random()), 0.05 + 0.35 * random()));
    const lip = new Vector3(u * 0.2, 0.2, 0.12);
    const bend = fit(down ? new Vector3(u * 0.55, 0.36, 0.62) : new Vector3(tip.x * 0.4, tip.y * 0.7, tip.z * 0.4));
    const line = bow(lip, bend, tip, 3).map((p) => fit(p));
    s.branch(line, down ? 0.012 : 0.0075, i % 2 === 0 ? BARK : TWIG, down ? 0.004 : 0.002);
    const out = tip.clone().sub(bend).normalize();
    for (let k = 0; k < 5; k++) {
      const r = 0.052 + 0.016 * random();
      const face = jitter(new Vector3(out.x * 0.5, 0.2, 0.8), 1.3, random).normalize();
      const p = fit(on(line, 0.42 + (0.58 * (k + 0.9 * random())) / 5).addScaledVector(face, 0.2 * r), 0.055);
      const turn = random() * 6;
      if (clear(p, p, r)) s.blossom(p, face, r, pick(CREAM, random), turn, 4);
    }
    for (let k = 0; k < 2; k++) {
      const p = on(line, 0.45 + 0.5 * random());
      const q = fit(p.clone().addScaledVector(jitter(out, 1.7, random).normalize(), 0.12 + 0.05 * random()));
      if (clear(p, q, 0.03)) s.leaf(p, q, new Vector3(0, 0.5, 0.9), 0.026 + 0.01 * random(), pick(GREEN, random));
    }
  }
  return s.build();
}
