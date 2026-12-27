/** The surviving drums, new infill and Ionic capital from Sardis (26.59.1).
 * Local +Z looks back up the long gallery, toward the Hamilton statue.
 * All profiles here are in metres above the granite support. */
import { Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/builder.js';
import { seenAt, seenPlain } from '../lib/shown.js';
import { sardisCapital } from './sardis-capital.js';
import { FOOT, HEIGHT, PLATFORM } from './sardis-plan.js';

const tau = 2 * Math.PI;
type Row = readonly [number, number];

/** A fluted drum's section is not convex. Fan it from the centre and
 * split the cap normals from the ridges at the broken ends. */
function closed(b: MeshBuilder, rings: Vector3[][], flat = false, splits: readonly number[] = []): void {
  let first = 0;
  for (const end of [...splits, rings.length - 1]) {
    b.grid(rings.slice(first, end + 1), { wrapU: true, flat, flattest: true });
    first = end;
  }
  for (const end of [0, 1]) {
    const ring = rings[end * (rings.length - 1)];
    if (!ring) throw new Error('Open drum');
    const y = ring.reduce((sum, p) => sum + p.y, 0) / ring.length;
    const normal = new Vector3(0, end ? 1 : -1, 0);
    const mid = b.vertex(0, y, 0, 0, normal.y, 0);
    const edge = ring.map(p => b.vertexAt(p, normal));
    edge.forEach((a, i) => {
      const d = edge[(i + 1) % edge.length];
      if (d !== undefined) b.triangle(mid, end ? a : d, end ? d : a);
    });
  }
}

function polishedSupport(b: MeshBuilder): void {
  const w = PLATFORM / 2, cut = .243;
  const ring = [[-w + cut, w], [w - cut, w], [w, w - cut], [w, -w + cut],
    [w - cut, -w], [-w + cut, -w], [-w, -w + cut], [-w, w - cut]] as const;
  const edge = [[0, .014], [.018, .014], [.023, 0], [FOOT - .006, 0], [FOOT, .006]] as const;
  closed(b, edge.map(([y, inset]) => ring.map(([x, z]) => new Vector3(x - Math.sign(x) * inset, y, z - Math.sign(z) * inset))), true);
}

function turned(b: MeshBuilder, profile: readonly Row[]): void {
  // Its edge strays 0.9 mm from a circle: a pixel at a metre's distance.
  const n = 72;
  const splits: number[] = [];
  for (const [index, [y, r]] of profile.entries()) {
    const prior = profile[index - 1], next = profile[index + 1];
    if (!prior || !next) continue;
    const a = Math.atan2(r - prior[1], y - prior[0]);
    const c = Math.atan2(next[1] - r, next[0] - y);
    if (Math.abs(a - c) > .97) splits.push(index);
  }
  const rings = profile.map(([h, r]) => Array.from({ length: n }, (_, j) => {
    const a = tau * j / n;
    const wear = .0014 * Math.cos(a * 11 + h * 3) + .00135 * Math.cos(a * 23 - h * 7);
    return new Vector3((r + wear) * Math.sin(a), h, (r + wear) * Math.cos(a));
  }));
  closed(b, rings, false, splits);
}

function base(b: MeshBuilder): void {
  turned(b, [[0, .857], [.009, .92], [.017, .93], [.035, .93], [.041, .924],
    [.045, .902], [.047, .912], [.057, .922], [.067, .915], [.075, .874],
    [.094, .848], [.116, .824], [.144, .805], [.156, .807], [.165, .842],
    [.174, .858], [.182, .864], [.196, .864], [.204, .858], [.21, .845],
    [.213, .817], [.217, .821], [.223, .834], [.234, .836], [.242, .829],
    [.265, .817], [.289, .812], [.315, .815], [.338, .832], [.346, .839],
    [.356, .85], [.363, .856], [.372, .856], [.378, .848], [.381, .829],
    [.388, .841], [.397, .844], [.407, .842], [.414, .830], [.421, .761]]);
  // The torus carries five staggered courses of imbricated leaves.
  // The broad folds are modelled here, smaller cuts by the stone finish.
  const leaves = 102;
  // Its section in degrees over the level: a visitor sees its underside only from further off, and neither end, on the mouldings above and below.
  const rings = [-80, -58, -43, -29.5, -17, -4.3, 8.4, 21.1, 33.8, 46.5, 59.2, 71.9, 84.6].map(degrees => {
    const t = Math.PI * degrees / 180;
    const h = .536 + .116 * Math.sin(t);
    // Two samples per leaf. Their phases differ by exactly π, so
    // alternate one cosine to keep opposite ridges symmetric.
    const fold = .0027 * Math.cos(5 * t);
    return Array.from({ length: 2 * leaves }, (_, i) => {
      const a = tau * i / (2 * leaves);
      const r = .738 + Math.cos(t) * (.118 + (i % 2 ? fold : -fold));
      return new Vector3(r * Math.sin(a), h, r * Math.cos(a));
    });
  });
  closed(b, rings);
  turned(b, [[.651, .658], [.66, .714], [.669, .733], [.687, .741],
    [.702, .737], [.715, .728], [.727, .70], [.742, .679], [.751, .672]]);
}

// At the flat end of a flute, its centre is sunk further toward the
// axis than the arris. The rounded tip runs out against the torus.
function fluted(b: MeshBuilder, upper: boolean): void {
  const row: readonly Row[] = upper
    ? [[1.613, 1], [1.688, 1], [2.748, 1], [2.761, .946], [2.766, .769], [2.771, .517], [2.776, .251], [2.781, 0], [2.888, 0]]
    : [[.734, 0], [.826, 0], [.83, .298], [.835, .582], [.84, .817], [.846, .951], [.86, 1], [1.326, 1], [1.397, 1]];
  const n = 24, points = 7;
  closed(b, row.map(([h, fraction], j) => Array.from({ length: n * points }, (_, i) => {
    const arc = Math.PI * ((i % points) / (points - 1) - .5);
    const flute = Math.floor(i / points);
    const a = tau * (flute + .439 * Math.sin(arc) + (upper ? .106 : .014)) / n;
    // On the upper fragment the break drops one step to the viewer's
    // left. A pale modern cylinder occupies the gap behind this edge.
    const step = upper && j === 0 && flute >= 7 && flute <= 20 ? -.094 : 0;
    const edge = upper ? j === 0 : j === row.length - 1;
    const chip = (edge ? .012 : .001) * Math.sin(7 * a + .7) * Math.pow(Math.cos(17 * a + h), 4);
    const d = Math.cos(arc);
    const r = (upper ? .546 - .013 * (h - 1.6) : .673 - .021 * (h - .74)) - (upper ? .058 : .071) * d * fraction;
    const tip = upper ? j >= 3 && j <= 7 : j >= 1 && j <= 5;
    const end = tip ? d * (upper ? .085 : -.076) * Math.sqrt(1 - fraction * fraction) : 0;
    return new Vector3((r + chip) * Math.sin(a), h + step + chip + end, (r + chip) * Math.cos(a));
  })));
}

function drums(b: MeshBuilder): void {
  base(b);
  fluted(b, false);
  // Plain stone between the two, its ends inside them.
  turned(b, [[1.378, .488], [1.506, .49], [1.533, .482], [1.648, .482]]);
  fluted(b, true);
}

function head(b: MeshBuilder): void {
  turned(b, [[2.879, .526], [2.883, .538], [2.887, .55], [2.895, .568], [2.907, .574],
    [2.915, .573], [2.923, .568], [2.929, .552], [2.943, .545], [2.962, .544],
    [2.977, .55], [2.99, .56], [3.023, .599], [3.129, .662], [3.201, .693], [3.261, .692]]);
  sardisCapital(b);
}

function create(): BufferGeometry {
  const all = new MeshBuilder();
  polishedSupport(all);
  // Visitors walk right round its support, the drums 0.6 m from their eyes. The head is over them: what shows from 4 m, where it is seen whole, is kept of it,
  // two pixels at the nearest. The carvings of the head are let into one another; the drums only stand on one another.
  for (const [part, seen, out] of [[drums, seenPlain, 0.6], [head, seenAt, 4]] as const) {
    const b = new MeshBuilder();
    part(b);
    b.transform(0, new Matrix4().makeTranslation(0, FOOT, 0));
    all.append(seen(b.build(), { eyes: 1.6, out }));
  }
  all.transform(0, new Matrix4().makeScale(1 / PLATFORM, 1 / (HEIGHT + FOOT), 1 / PLATFORM));
  const g = all.build();
  g.name = 'temple-of-artemis-at-sardis';
  return g;
}

let stored: BufferGeometry | undefined;
export function sardis(): BufferGeometry { return stored ??= create(); }
