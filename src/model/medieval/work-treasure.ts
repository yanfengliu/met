/** The Vrap treasure in 303, after The Met's photographs. The catalogue sizes include the bowls' handles. */
import { section } from './pen.js';
import type { P2, P3, Pen } from './pen.js';
import { BRONZE, GILT, GOLD, put, round, SILVER } from './work-parts.js';
import type { Draw } from './work-parts.js';

/** Turn an oval about its short and long radii. Correct the profile normals for that change of scale. */
function oval(pen: Pen, points: readonly P2[], ratio: number): void {
  const { verts, edges } = section(points, false, 43).ring;
  const sides = 20, columns: number[] = [];
  for (let i = 0; i < sides; i += 1) {
    const a = (2 * Math.PI * i) / sides, x = Math.cos(a), z = -Math.sin(a);
    for (const v of verts) {
      const index = pen.vertex(v.d * x * ratio, v.y, v.d * z, v.nd * x / ratio, v.ny, v.nd * z);
      if (v === verts[0]) columns.push(index);
    }
  }
  columns.forEach((a, i) => {
    const b = columns[(i + 1) % sides] ?? a;
    for (const [j, k] of edges) {
      if (verts[j]?.d === 0) pen.tri(a + j, b + k, a + k);
      else if (verts[k]?.d === 0) pen.tri(a + j, b + j, a + k);
      else pen.quad(a + j, b + j, b + k, a + k);
    }
  });
}

/** A band of short chased ribs, each ridge joining the wall along both long sides. */
function ribs(pen: Pen, n: number, r0: number, y0: number, r1: number, y1: number): void {
  for (let i = 0; i < n; i += 1) {
    const point = (t: number, top: boolean, lift: number): P3 => {
      const step = 2 * Math.PI / n, a = step * (i + t);
      const r = (top ? r1 : r0) * Math.cos(step) / Math.cos(step * ((i % 2) + t - 1)) + lift;
      return [r * Math.cos(a), top ? y1 : y0, -r * Math.sin(a)];
    };
    for (const start of [0, 0.5]) {
      const l = start ? 0.0009 : -0.00015, r = start ? -0.00015 : 0.0009;
      pen.face([point(start, false, l), point(start + 0.5, false, r), point(start + 0.5, true, r), point(start, true, l)]);
    }
  }
}

// 464114 is circular. The two gold cups, 464116 and 464117, are 13.1 and 13.5 cm across in the handle direction.
export const handledBowl = (kind: 'silver' | 'wide' | 'round'): Draw => (pen, { w, h, d }) => {
  const silver = kind === 'silver', wide = kind === 'wide';
  const r = (silver ? d : w) / 2, short = silver ? r : wide ? 0.0655 : 0.0675, end = (silver ? w : d) - short;
  const sectionOfCup: P2[] = silver
    ? [[0, 0], [0.32, 0], [0.51, 0.055], [0.76, 0.19], [0.87, 0.34], [0.925, 0.62], [0.94, 0.64], [0.954, 0.93], [1, 0.98], [1, 1], [0.934, 0.972], [0.912, 0.64], [0.85, 0.355], [0.72, 0.21], [0.55, 0.125], [0.525, 0.144], [0.49, 0.099], [0.37, 0.086], [0.34, 0.116], [0.303, 0.065], [0, 0.065]]
    : [[0, 0], [0.25, 0], [0.49, 0.069], [0.71, 0.24], [0.88, 0.51], [0.969, 0.79], [1, 1], [0.978, 1], [0.945, 0.795], [0.856, 0.53], [0.689, 0.277], [0.475, 0.112], [0, 0.041]];
  pen.with(put(0, 0, 0, silver ? 0 : Math.PI / 2), () => {
    const profile = sectionOfCup.map(([x, y]): P2 => [r * x, y * h]);
    if (silver) {
      pen.use(SILVER).lathe(profile, 20, 38);
      ribs(pen, 40, r * 0.87, h * 0.34, r * 0.925, h * 0.62);
    } else oval(pen.use(GOLD), profile, short / r);
    // The concave edge of the grip beds into the lip. The pierced gold leaves have a pointed end.
    const half = silver ? 4 : 2, bed = silver ? 0.968 : 0.974;
    const grip: P2[] = Array.from({ length: 2 * half + 1 }, (_, i) => {
      const a = (Math.PI / 10) * (half - i);
      return [short * bed * Math.cos(a), r * bed * Math.sin(a)];
    });
    const wing = wide ? 0.64 : 0.677;
    const edge = silver
      ? [[0.53, 0.97], [0.79, 0.905], [1.08, 0.8], [1.37, 0.635], [1.57, 0.395], [1.69, 0.171]] as const
      : [[0.91, 0.98 * wing], [1.125, 0.96 * wing], [1.34, 0.822 * wing], [1.51, 0.57 * wing], [1.577, 0.28 * wing]] as const;
    for (const [x, y] of edge) grip.push([short * x, -r * y]);
    grip.push([end, 0]);
    for (const [x, y] of [...edge].reverse()) grip.push([short * x, r * y]);
    const holes = silver ? [] : [-0.0054, 0.0054].map((y) => round(1.106 * short, y, 0.0026, 0.0026, 8).reverse());
    pen.with(put(0, (silver ? 0.952 : 0.899) * h, 0, 0, Math.PI / 2), () => { pen.board(grip, 0, 0.00165, 'fbs', holes); });
  });
};

// The relief is set into the actual sixteen faces of the cup. Positions around a course are measured in facets.
type OnCup = (u: number, v: number, lift: number) => P3;
function scales(pen: Pen, at: OnCup, start: number, height: number): void {
  for (let j = 0; j < 5; j += 1) {
    const v = start + j * height;
    for (let i = 0; i < 16; i += 1) {
      const u = i + (j % 2) / 2;
      const crest = at(u, v + 0.313 * height, 0.0013);
      const rim = [[0, 0], [0.37, 0.172], [0.49, 1.255], [-0.49, 1.255], [-0.37, 0.172]].map(([x = 0, y = 0]) => at(u + x, v + y * height, -0.00009));
      rim.forEach((p, k) => { pen.use(k === 0 || k === 4 ? GILT : GOLD).face([crest, p, rim[(k + 1) % 5] ?? p]); });
    }
  }
}

/** Four walled crowns, heads, draped shoulders and the ribbons between the city personifications on 464119. */
function cities(pen: Pen, at: OnCup): void {
  for (let i = 0; i < 16; i += 4) {
    const mark = (points: readonly P2[], lift = 0.0009): void => {
      pen.face(points.map(([x, y]) => at(i + x, y, lift)));
    };
    for (const s of [-1, 1]) {
      const half = (points: P2[]): void => { mark(s === 1 ? points : points.reverse().map(([x, y]): P2 => [-x, y])); };
      pen.use(GILT);
      half([[0, 0.587], [0.75, 0.608], [0.654, 0.671], [0.252, 0.694], [0, 0.664]]);
      pen.use(BRONZE);
      half([[0, 0.592], [0.76, 0.639], [0.741, 0.65], [0, 0.607]]);
      half([[0.19, 0.691], [0.364, 0.755], [0.325, 0.816], [0.189, 0.808]]);
      half([[0.31, 0.694], [1, 0.747], [1, 0.767], [0.31, 0.706]]);
      half([[1, 0.747], [1.62, 0.806], [1.59, 0.826], [1, 0.767]]);
      half([[1.62, 0.806], [1.948, 0.748], [1.912, 0.781], [1.59, 0.826]]);
      half([[0.068, 0.757], [0.176, 0.758], [0.112, 0.771]]);
    }
    pen.use(GILT);
    mark([[-0.217, 0.796], [0, 0.682], [0.217, 0.796]], 0.0005);
    pen.use(BRONZE);
    mark([[-0.32, 0.807], [0, 0.807], [0, 0.836], [-0.37, 0.836]]);
    mark([[0, 0.807], [0.32, 0.807], [0.37, 0.836], [0, 0.836]]);
    mark([[-0.067, 0.72], [0, 0.715], [0.067, 0.72]]);
    for (const x of [-0.253, 0, 0.253]) mark([[x - 0.063, 0.835], [x + 0.063, 0.835], [x + 0.061, 0.858], [x - 0.061, 0.858]]);
  }
}

export const goblet = (kind: 'cities' | 'covered' | 'open'): Draw => (pen, { w, h, d }) => {
  const r = Math.min(w, d) / 2, covered = kind === 'covered', figures = kind === 'cities';
  // The cover (?) of 464120 rests on the lip, as in The Met's dp30668. Fit both within the same display height.
  const tall = covered ? 0.905 : 1, wide = covered ? 0.9 : 1;
  const base: P2[] = figures
    ? [[0, 0], [0.416, 0], [0.416, 0.012], [0.29, 0.021], [0.167, 0.346], [0.23, 0.367], [0.25, 0.395], [0.215, 0.414], [0.145, 0.432], [0.17, 0.457], [0.15, 0.478]]
    : [[0, 0], [0.49, 0], [0.478, 0.015], [0.399, 0.039], [0.142, 0.29], [0.168, 0.302], [0.15, 0.313], [0.218, 0.356], [0.238, 0.378], [0.218, 0.391], [0.161, 0.431], [0.119, 0.443], [0.119, 0.476]];
  const wall: P2[] = figures
    ? [[0.324, 0.493], [0.588, 0.55], [0.796, 0.624], [0.938, 0.72], [0.977, 0.824], [0.974, 0.897], [1, 0.902], [0.983, 0.909], [0.98, 0.946], [0.994, 0.953], [0.969, 0.961], [0.954, 1]]
    : [[0.31, 0.493], [0.536, 0.54], [0.756, 0.607], [0.911, 0.705], [0.966, 0.797], [1, 0.807], [0.981, 0.817], [0.981, 0.888], [1, 0.899], [0.961, 0.917], [0.961, 1]];
  const inner: P2[] = [[figures ? 0.93 : 0.939, 1], [0.942, 0.82], [0.733, 0.63], [0.491, 0.548], [0, 0.493]];
  const profile = [...base, ...wall, ...(covered ? [] : inner)].map(([x, y]): P2 => [r * x * wide, h * y * tall]);
  if (covered) profile.push([r, h * tall], [r * 0.96, h * 0.923], [r * 0.66, h * 0.967], [r * 0.3, h * 0.994], [0, h]);
  pen.use(GOLD).lathe(profile, 16, 36);
  const at: OnCup = (u, v, lift) => {
    let x = 0;
    for (let j = 1; j < wall.length; j += 1) {
      const a = wall[j - 1], b = wall[j];
      if (a && b && v <= b[1]) { x = a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]); break; }
    }
    const step = Math.PI / 8, a = step * u;
    const radius = x * r * wide * Math.cos(step / 2) / Math.cos((u - Math.floor(u) - 0.5) * step) + lift;
    return [radius * Math.sin(a), v * h * tall, radius * Math.cos(a)];
  };
  if (figures) cities(pen, at);
  else {
    scales(pen, at, 0.514, 0.053);
    ribs(pen.use(GOLD), 32, 0.981 * r * wide, h * tall * 0.817, 0.981 * r * wide, h * tall * 0.888);
  }
};
