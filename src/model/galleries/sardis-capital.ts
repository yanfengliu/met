/** Marble of the Ionic capital of the Sardis column. Profiles read from
 * DP144130 and the side view in docs/research/gallery-153.md. Local
 * coordinates are in metres from the antique base, front toward +Z. */
import { Matrix4, Vector3 } from 'three';
import type { MeshBuilder } from '../lib/builder.js';

const tau = 2 * Math.PI;
const cx = .637, cy = 3.069;
const { abs, sin, cos } = Math;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const circle = (n: number) => range(n).map(i => tau * i / n);
/** Points round a bolster in degrees from its outer side: close together below and toward the ribbon beside it, where visitors look up at it, further
 * apart over its top. The broken one has more along its break. */
const above = [0, 11.25, 22.5, 33.75, 45, 57, 72, 90, 108, 123, 135, 146.25, 157.5, 168.75] as const;
const whole = [...above, ...range(16).map(i => 180 + 11.25 * i)], worn = [...above, 180, 191, 202, 213, 225, 236, ...range(15).map(i => 247.5 + 7.5 * i)];
/** An egg's section without the point that lies deepest in the stone behind it. */
const egg = circle(8).filter((_, i) => i !== 6);
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
// A hundredth of the builder's 1 nm point tolerance. On nearly planar
// quads the last bit of a sine can decide the diagonal, hence the
// averaged normals and which vertices survive thinning. Round first.
const coordinate = (x: number): number => Math.round(x * 1e11) / 1e11;

/** Every carving is a solid. Keep the end faces sharp where a rib breaks. `round` sections close
 * across their corners, the others from their middle. */
function skin(b: MeshBuilder, rows: Vector3[][], { flat = false, lip = false, round = false } = {}): void {
  for (const row of rows) for (const p of row) p.set(coordinate(p.x), coordinate(p.y), coordinate(p.z));
  b.grid(rows, { wrapU: true, flat, flattest: true });
  for (const front of [false, true]) {
    const edge = rows[front ? rows.length - 1 : 0];
    if (!edge) throw Error('Missing section of the Ionic order.');
    const ring = front ? edge : [...edge].reverse();
    if (round) {
      b.polygon(ring);
      continue;
    }
    const centre = ring.reduce((p, q) => p.add(q), new Vector3()).divideScalar(ring.length);
    // The winding scroll has a re-entrant lip. Its section is visible
    // in full from just inside the heel, below the deep outer groove.
    if (lip && edge[0]) centre.lerp(edge[0], .65);
    const normal = ring.reduce((n, p, i) =>
      n.add(new Vector3().crossVectors(p.clone().sub(centre), (ring[(i + 1) % ring.length] ?? p).clone().sub(centre))), new Vector3()).normalize();
    const mid = b.vertexAt(centre, normal);
    const ids = ring.map(p => b.vertexAt(p, normal));
    ids.forEach((a, j) => { b.triangle(mid, a, ids[(j + 1) % ids.length] ?? a); });
  }
}

function reflect(b: MeshBuilder, x: number, z: number, add: () => void): void {
  const start = b.vertexCount, index = b.triangleCount * 3;
  add();
  if (x < 0 || z < 0) b.transform(start, new Matrix4().makeScale(x, 1, z), index);
}

/** A bolster with a broad belt in the middle, paired bands of carving
 * and a fillet under each scroll. A narrow break truncates the outer
 * turn of the left-hand scroll. Leave a short flat where it broke off. */
function bolster(b: MeshBuilder, broken: boolean): void {
  const profile = [[0, .275], [.044, .275], [.06, .281], [.08, .277],
    [.088, .266], [.284, .272], [.29, .283], [.305, .286], [.313, .278],
    [.473, .294], [.489, .314], [.513, .318], [.532, .325], [.535, .31],
    [.606, .303], [.644, .315], [.694, .32], [.725, .317]] as const;
  const rows = [-1, 1].flatMap(side => (side > 0 ? profile.slice(1) : [...profile].reverse()).map(([d, radius]) =>
    (broken ? worn : whole).map(degrees => {
      const a = tau * degrees / 360, ca = cos(a), sa = sin(a);
      const tip = d < .55 ? 0 : (d - .55) / .175;
      let r = radius + tip * (.011 + sa * .043 + ca * .033 + .016 * sa * sa);
      r += .0042 * sin(a * 5 - d * 12) * sin(a * 3 + d);
      if (broken && side > 0 && ca > -.35 && sa < -.23) {
        r -= tip * Math.min(.071, .89 * (-sa - .23), .48 * (ca + .35)) * (.927 + .073 * sin(a * 43));
      }
      return v(cx + r * ca, cy + r * sa, d * side);
    })));
  skin(b, rows);
}

function scroll(b: MeshBuilder, broken: boolean): void {
  // Section from the outer lip across the crest to the deep recess.
  const half = [[.23, -.007], [.34, .015], [.32, .035], [.25, .054],
    [.1, .066], [-.12, .065], [-.23, .054], [-.25, .044], [-.34, .043],
    [-.36, .036], [-.41, .023], [-.53, .012], [-.73, .002], [-.72, -.009]] as const;
  const radius = (t: number) => .383 - .031 * t + .00061 * t * t;
  const sweep = (from: number, to: number) => {
    // A sixth of a radian apart round the worn outer turn. From there in, as far apart as
    // leaves the rim within 1.8 mm of its curve, about a pixel from below.
    const step = (to - from) / Math.ceil((to - from) * 6);
    const turns = [from];
    for (let t = from; t < to - .001;) {
      t += t < 4.2 ? step : Math.min(.32, Math.sqrt(.0144 / (radius(t) + .034)));
      turns.push(to - t < .06 ? t = to : t);
    }
    const count = turns.length - 1;
    const sections = turns.map((t, i) => {
      const scale = 1 - t * .042, r = radius(t);
      const cut = broken && t < 5.5;
      const wear = cut ? Math.min(1, i * .44, (count - i) * .5) : 1;
      return half.map(([s, h]) => {
        const rad = r + .101 * scale * s;
        const patina = .0029 * cos(31 * t) * sin(t * 9);
        const depth = .721 + h * (.26 + .74 * scale) * (.44 + .56 * wear)
          + patina * Math.max(0, 1 - abs(3.18 - t)) * (broken ? 3.7 : 1);
        return v(cx + rad * sin(t), cy + rad * cos(t), depth);
      });
    });
    skin(b, sections, { lip: true });
  };
  if (broken) {
    sweep(0, 1.78);
    sweep(3.63, 15.76);
  } else sweep(0, 15.76);
  const eye = [[.711, .062], [.721, .057], [.742, .05], [.747, .046],
    [.756, .046], [.758, .043]] as const;
  skin(b, eye.map(([d, r]) => circle(16).map(a => v(cx + r * cos(a), cy + r * sin(a), d))), { round: true });
}

/** A leaf, dart or round bead. In this frame U travels around the
 * axis of the rib, at right angles to its rise. */
function rib(b: MeshBuilder, path: Vector3[], radii: number[], forward: Vector3, depth: number, n = 6, round = circle(n)): void {
  skin(b, path.map((p, i) => {
    const t = (path[i + 1] ?? p).clone().sub(path[i - 1] ?? p).normalize();
    const x = new Vector3().crossVectors(forward, t).normalize();
    const z = new Vector3().crossVectors(t, x);
    const r = radii[i] ?? .005;
    return round.map(a => p.clone().addScaledVector(x, r * cos(a)).addScaledVector(z, depth * r * sin(a)));
  }), { round: true });
}

/** The two rolls meet above this concave central ribbon. */
function pulvinus(b: MeshBuilder): void {
  const edge = [[0, 3.161], [.68, 3.161], [.727, 3.178], [.742, 3.2], [.733, 3.21],
    [.726, 3.217], [.711, 3.263], [.706, 3.305], [.717, 3.363], [.736, 3.394],
    [.752, 3.4], [.754, 3.409], [.775, 3.421], [.784, 3.438], [.78, 3.458],
    [.762, 3.473], [.71, 3.486]] as const;
  skin(b, range(13).map(i => {
    const x = (i - 6) * cx / 6;
    return [-1, 1].flatMap(sign => (sign > 0 ? edge : [...edge].reverse().slice(0, -1)).map(([z, h]) =>
      v(x, h + (.045 - .045 * cos(Math.PI * x / cx)) * Math.max(0, (3.42 - h) / .259), -sign * z)));
  }));
}

// The rosette and rising pair of leaves stand in front of the fillet.
// Surface in the valleys behind them is continuous all the way across.
function blossom(b: MeshBuilder): void {
  const front = v(0, 0, 1);
  rib(b, [v(0, 3.295, .693), v(0, 3.295, .76), v(0, 3.295, .798)],
    [.054, .029, .014], v(0, 1, 0), 1, 12);
  for (const a of circle(8)) {
    const petal = [[.01, .753], [.033, .774], [.048, .785], [.057, .781]] as const;
    rib(b, petal.map(([r, z]) => v(r * sin(a), 3.295 + r * cos(a), z)),
      [.007, .017, .022, .013], front, .67, 8);
  }
  for (const sign of [-1, 1]) reflect(b, sign, 1, () => {
    for (let j = -1; j <= 1; j++) {
      const shoot = [[.005, 3.218, .748], [.058, 3.226, .744], [.106, 3.256, .733],
        [.133, 3.316, .728], [.179, 3.358, .737], [.221, 3.374, .749], [.251, 3.359, .74]] as const;
      rib(b, shoot.map(([x, y, z]) => v(x + .014 * j, y - x * j * .036, z - .006 * abs(j))),
        [.009, .012, .014, .012, .009, .013, .009], front, 1.1);
    }
    // The fan peels away from each scroll over the closest leaf.
    for (let j = 0; j < 5; j++) {
      const x = .236 + .019 * j, y = 3.17 - .036 * j - .009 * cos(sign * j);
      rib(b, [v(.492, 3.246, .702), v(.397, 3.218, .746), v((.4 + x) * .5, (3.25 + y) * .5, .75),
        v(x, y, .746)], [.006, .013, .023, .017], front, 1.1);
    }
  });
}

/** Separated ovolos and darts on the square abacus, and tight beads
 * below the echinus. The line of the top has lost a few chips. */
function crown(b: MeshBuilder): void {
  const profile = [[3.452, .696], [3.465, .705], [3.476, .714],
    [3.49, .714], [3.497, .699], [3.604, .733]] as const;
  skin(b, profile.map(([y, w]) => [v(-w, y, w), v(w, y, w), v(w, y, -w), v(-w, y, -w)]), { flat: true, round: true });
  for (const theta of circle(4)) {
    const front = v(sin(theta), 0, cos(theta));
    const at = (x: number, h: number, z: number) => v(z * sin(theta) + x * cos(theta), h, z * cos(theta) - x * sin(theta));
    for (const i of range(13)) {
      const x = .111 * (i - 6);
      const chip = i === 2 && theta === 0 ? .021 : .002 * (1 - sin(i * 5 + theta * 3));
      rib(b, [at(x, 3.506, .71), at(x, 3.539, .729), at(x, 3.576 - chip / 2, .736), at(x, 3.598 - chip, .735), at(x, 3.61 - chip, .735)],
        [.004, .023, .034, .032, .021], front, .99, 8, egg);
      for (const sign of [-1, 1]) {
        rib(b, [at(x, 3.499, .714), at(x + sign * .027, 3.516, .726), at(x + sign * .044, 3.554, .744),
          at(x + sign * .05, 3.605, .756)], [.005, .007, .008, .008], front, 1.65, 4);
      }
      const root = x - .0555;
      rib(b, [at(root, 3.49, .712), at(root, 3.55, .731), at(root, 3.596, .741)],
        [.004, .011, .006], front, 1.56, 4);
    }
  }
  for (const a of circle(42)) {
    const axis = v(sin(a), 0, cos(a));
    const p = (s: number) => v(.557 * sin(a) + s * cos(a), 2.948, .557 * cos(a) - s * sin(a));
    // The string runs on under the bolsters, out of sight.
    const shown = (s: number) => abs(p(s).x) < .4;
    if (shown(0)) rib(b, [p(-.023), p(-.014), p(.008), p(.021)], [.008, .018, .019, .009], axis, .94);
    for (const s of [.031, .051]) if (shown(s)) rib(b, [p(s - .007), p(s), p(s + .007)], [.011, .021, .012], axis, 1, 5);
  }
}

/** The ovals here are broad at the top and pointed at the bottom.
 * The rim stands proud of the heart and curls in at the top. */
function hearts(b: MeshBuilder): void {
  for (const a of circle(18)) {
    const axis = v(sin(a), 0, cos(a));
    // Only the middle three on each front show: the bolsters cover the rest.
    if (abs(cos(a)) < .9) continue;
    const at = (x: number, h: number, r: number) => v(r * sin(a) + x * cos(a), h, r * cos(a) - x * sin(a));
    rib(b, [at(0, 2.98, .574), at(0, 3.024, .612), at(0, 3.107, .65), at(0, 3.158, .674), at(0, 3.182, .678)],
      [.012, .05, .082, .076, .052], axis, .32, 10);
    for (const s of [-1, 1]) {
      const outline = [[.002, 2.971, .581], [.055, 3.005, .615], [.087, 3.057, .65],
        [.107, 3.126, .696], [.099, 3.158, .709], [.066, 3.177, .714], [.029, 3.169, .722],
        [.019, 3.146, .718], [.036, 3.132, .712], [.051, 3.14, .716]] as const;
      rib(b, outline.map(([x, h, d]) => at(s * x, h, d)),
        [.006, .01, .012, .012, .011, .009, .009, .007, .006, .004], axis, 1.13);
      for (let j = 0; j < 4; j++) {
        const h = 3.001 + .032 * j;
        rib(b, [at(.004 * s, h + .061, .65 + j * .021), at(.029 * s, h + .036, .646 + j * .023),
          at((.037 + .008 * j) * s, h + .02, .626 + j * .022)], [.004, .012, .004], axis, .86, 6);
      }
    }
  }
}

export function sardisCapital(b: MeshBuilder): void {
  pulvinus(b);
  crown(b);
  hearts(b);
  for (const side of [-1, 1]) {
    reflect(b, side, 1, () => { bolster(b, side < 0); });
    reflect(b, 1, side, () => { blossom(b); });
    for (const z of [-1, 1]) reflect(b, side, z, () => { scroll(b, side < 0 && z > 0); });
  }
}
