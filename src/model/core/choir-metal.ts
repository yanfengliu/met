/**
 * How the Valladolid choir screen's ironwork is drawn (./choir-screen.ts): its metal, one material whose colours, iron, black paint and old gilding, lie on
 * the vertices, and the strokes its ornament is made of, in the screen's own plane: x from its axis, y over the hall's floor, z out of the plane. Scrolls,
 * leaves and flowers are single skins with a ridge, seen from both sides, since the photographs show both faces alike.
 */
import { ShapeUtils, Vector2 } from 'three';
import type { MeshStandardMaterial } from 'three';

import { armourFarMaterial } from '../collection/armour/far.js';
import { tone } from '../mmw/armor-mesh.js';
import type { P2, Pen } from '../mmw/armor-mesh.js';

/** Colours read on docs/research/interior-images.md #P8 and #72 against the plaster behind: iron gone brown, black-green paint, gilding dulled to ochre. */
export const IRON = tone('#2b2621', 0.5, 0.2);
export const BLACK = tone('#1f231d', 0.55, 0.05);
export const GILT = tone('#a48d5e', 0.44, 0.35);
/** The balusters' leaved cups, their gilding half worn off: the leaves' ribs, the hollows between them, and the two seen together from afar. */
export const RIB = tone('#988056', 0.45, 0.3);
export const HOLLOW = tone('#362c1f', 0.6, 0.1);
export const WORN = tone('#776241', 0.5, 0.3);

/** The armours' shader (../collection/armour/far.ts), which reads colour, roughness and metalness off the vertices; unlike them the walk meets it. */
export const screenMetal: MeshStandardMaterial = (() => {
  const material = armourFarMaterial.clone();
  material.name = 'core.screenMetal';
  delete material.userData['solid'];
  material.onBeforeCompile = (shader, renderer) => { armourFarMaterial.onBeforeCompile(shader, renderer); };
  material.customProgramCacheKey = () => armourFarMaterial.customProgramCacheKey();
  return material;
})();

/** A smooth line through `points`, with a point more for every `turn` radians it bends between two of them. */
export function smooth(points: readonly P2[], turn = 0.5): P2[] {
  const n = points.length - 1;
  const at = (i: number): P2 => points[Math.min(n, Math.max(0, i))] ?? [0, 0];
  const out: P2[] = [at(0)];
  for (let i = 0; i < n; i += 1) {
    const p = at(i), q = at(i + 1), a = at(i - 1), b = at(i + 2);
    const mx = (q[0] - a[0]) / 2, my = (q[1] - a[1]) / 2, nx = (b[0] - p[0]) / 2, ny = (b[1] - p[1]) / 2;
    const steps = Math.max(1, Math.ceil(Math.abs(Math.atan2(mx * ny - my * nx, mx * nx + my * ny)) / turn));
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      const t2 = t * t, t3 = t * t * t;
      const h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2;
      out.push([h0 * p[0] + h1 * mx + h2 * q[0] + h3 * nx, h0 * p[1] + h1 * my + h2 * q[1] + h3 * ny]);
    }
  }
  return out;
}

/** A value read off evenly spaced `stops` at `t`, 0 to 1. */
function along(stops: readonly number[], t: number): number {
  const s = t * (stops.length - 1);
  const k = Math.min(stops.length - 2, Math.floor(s));
  const a = stops[Math.max(0, k)] ?? 0;
  return a + ((stops[k + 1] ?? a) - a) * (s - k);
}

/** What springs from a scroll, a leaf or, on a ridged one, a run of an acanthus's points: how far along it, on which side of travel, how long, and a leaf's lean from the scroll's own way. */
export type Leaf = readonly [t: number, side: 1 | -1, length: number, lean?: number];

/**
 * A scroll along `points`, its width read off `widths`, with a ridge down its middle `ridge` of its width high (0: a flat strap, half the triangles; under 0:
 * the ridge away from +Z, for a screen's back), and its leaves. `turn` as in `smooth`.
 */
export function scroll(pen: Pen, points: readonly P2[], widths: readonly number[], leaves: readonly Leaf[] = [], ridge = 0.35, z = 0, turn = 0.62): void {
  const way = smooth(points, turn);
  const n = way.length - 1;
  const lengths = [0];
  for (let k = 1; k <= n; k += 1) {
    const p = way[k - 1] ?? [0, 0], q = way[k] ?? [0, 0];
    lengths.push((lengths[k - 1] ?? 0) + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const whole = lengths[n] ?? 1;
  const stand = (k: number): { x: number; y: number; tx: number; ty: number; w: number } => {
    const a = way[Math.max(0, k - 1)] ?? [0, 0], b = way[Math.min(n, k + 1)] ?? [0, 0], p = way[k] ?? [0, 0];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { x: p[0], y: p[1], tx: (b[0] - a[0]) / l, ty: (b[1] - a[1]) / l, w: along(widths, (lengths[k] ?? 0) / whole) / 2 };
  };
  let last = -1;
  for (let k = 0; k <= n; k += 1) {
    const { x, y, tx, ty, w } = stand(k);
    const h = 2 * w * ridge;
    const l = Math.hypot(w, h) || 1;
    const ox = (-ty * h) / l, oy = (tx * h) / l, oz = w / l;
    const first = pen.vertex(x - ty * w, y + tx * w, z, ox, oy, oz);
    if (ridge !== 0) {
      pen.vertex(x, y, z + h, ox, oy, oz);
      pen.vertex(x, y, z + h, -ox, -oy, oz);
    }
    pen.vertex(x + ty * w, y - tx * w, z, -ox, -oy, oz);
    if (last >= 0) {
      pen.quad(last + 1, first + 1, first, last);
      if (ridge !== 0) pen.quad(last + 3, first + 3, first + 2, last + 2);
    }
    last = first;
  }
  // A point of the scroll's edge on one side, `s` along it, pushed `out` from the edge and `on` along the way.
  const edge = (s: number, side: number, out: number, on: number, lift: number): number => {
    let k = 0;
    while (k < n - 1 && (lengths[k + 1] ?? 0) < s) k += 1;
    const p = stand(k), q = stand(k + 1);
    const f = Math.min(1.2, Math.max(0, (s - (lengths[k] ?? 0)) / ((lengths[k + 1] ?? 1) - (lengths[k] ?? 0) || 1)));
    const tx = p.tx + (q.tx - p.tx) * f, ty = p.ty + (q.ty - p.ty) * f, w = side * (0.85 * (p.w + (q.w - p.w) * f) + out);
    return pen.vertex(p.x + (q.x - p.x) * f - ty * w + tx * on, p.y + (q.y - p.y) * f + tx * w + ty * on, z, -side * ty * lift, side * tx * lift, 1);
  };
  for (const [t, side, length, lean = 0.75] of leaves) {
    if (ridge !== 0) {
      const pitch = 0.72 * length;
      for (const o of [-1, 0, 1]) {
        const s = t * whole + o * pitch, l = (1 - 0.22 * Math.abs(o)) * length;
        const a = edge(s - 0.4 * pitch, side, 0, 0, 0), b = edge(s + 0.45 * pitch, side, 0, 0, 0.3);
        const back = edge(s - 0.1 * pitch, side, 0.42 * l, 0, 1), tip = edge(s + 0.45 * pitch, side, 0.72 * l, 0.32 * l, 0.6);
        if (side > 0) pen.quad(a, b, tip, back);
        else pen.quad(back, tip, b, a);
      }
      continue;
    }
    let k = 0;
    while (k < n && (lengths[k] ?? 0) < t * whole) k += 1;
    const { x, y, tx, ty, w } = stand(k);
    leaf(pen, x - side * ty * w * 0.6, y + side * tx * w * 0.6, Math.atan2(ty, tx) + side * lean, length, 0.62 * length, side * 0.35, z);
  }
}

/** A strap of the cresting: stouter than the wire its middle line was read as, 5 to 9 cm across in #72. */
export function strap(pen: Pen, points: readonly P2[], widths: readonly number[], leaves: readonly Leaf[] = [], ridge = 0.35, z = 0, turn = 0.62): void {
  scroll(pen, points, widths.map((w) => (w > 0.04 ? 1.45 : 1.25) * w), leaves, ridge, z, turn);
}

/** The outline of an acanthus leaf along its length 1, and across its width 1. */
const BLADE: readonly P2[] = [[0, 0], [0.27, -0.5], [0.43, -0.27], [0.7, -0.4], [1, 0], [0.7, 0.4], [0.3, 0.5]];
/** A leaf from (x, y) on its way `angle`, its middle raised to the side of the screen `z` lies on, its tip bent aside by `bend` of its length. */
export function leaf(pen: Pen, x: number, y: number, angle: number, length: number, width: number, bend = 0, z = 0): void {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const put = (u: number, v: number, up: number, nx: number, ny: number): number => {
    const a = u * length, b = v * width + bend * u * u * length;
    return pen.vertex(x + a * cos - b * sin, y + a * sin + b * cos, z + up, nx * cos - ny * sin, nx * sin + ny * cos, 1);
  };
  const middle = put(0.42, 0, (z < 0 ? -0.3 : 0.3) * width, 0, 0);
  const rim = BLADE.map((q) => put(q[0], q[1], 0, 0.5 * (q[0] - 0.42), 1.1 * q[1]));
  rim.forEach((a, k) => { pen.tri(middle, a, rim[(k + 1) % rim.length] ?? a); });
}

/**
 * A cut-out laid on a face on the side of the screen's plane `z` lies, once at each of `places` ([x, y, 1 or −1: mirrored]): its `outline` counter-clockwise,
 * its edges shaded as if rounded off.
 */
export function inlay(pen: Pen, outline: readonly P2[], places: readonly (readonly [x: number, y: number, way: 1 | -1])[], z: number): void {
  const n = outline.length;
  const side = Math.sign(z) || 1;
  const cuts = ShapeUtils.triangulateShape(outline.map((q) => new Vector2(q[0], q[1])), []);
  for (const [x, y, way] of places) {
    const ids = outline.map((q, k) => {
      const a = outline[(k + n - 1) % n] ?? q, b = outline[(k + 1) % n] ?? q;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      return pen.vertex(x + way * q[0], y + q[1], z, (way * 0.8 * dy) / l, (-0.8 * dx) / l, side);
    });
    for (const { 0: a = 0, 1: b = 0, 2: c = 0 } of cuts) pen.tri(ids[a] ?? 0, ids[way * side > 0 ? b : c] ?? 0, ids[way * side > 0 ? c : b] ?? 0);
  }
}

/** A flower of `petals` round (x, y), `r` its radius, its heart raised `up`; each petal has a blunt end, or, `pointed`, a sharp one and a triangle less. Four petals stand on the diagonals, so that they do not read as a cross. */
export function flower(pen: Pen, x: number, y: number, r: number, petals: number, up = 0.3 * r, z = 0, pointed = false): void {
  const heart = pen.vertex(x, y, z + up, 0, 0, 1);
  const petal: readonly P2[] = pointed ? [[0, 1], [0.5, 0.5]] : [[-0.27, 1], [0.27, 1], [0.5, 0.48]];
  const rim = Array.from({ length: petals }, (_, k) => petal.map((q) => {
    const a = (2 * Math.PI * (k + q[0] + (petals === 4 ? 0.5 : 0))) / petals + Math.PI / 2;
    const cos = Math.cos(a), sin = Math.sin(a);
    return pen.vertex(x + r * q[1] * cos, y + r * q[1] * sin, z, 0.5 * cos, 0.5 * sin, 1);
  })).flat();
  rim.forEach((a, k) => { pen.tri(heart, a, rim[(k + 1) % rim.length] ?? a); });
}

/** A flat lozenge or stroke on a face, `w` by `h` about (x, y), on the side of the plane `z` lies: a diamond when `sharp`. */
export function mark(pen: Pen, x: number, y: number, w: number, h: number, z: number, sharp = false): void {
  const s = Math.sign(z) || 1;
  const at: readonly P2[] = sharp ? [[-w / 2, 0], [0, -h / 2], [w / 2, 0], [0, h / 2]] : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  pen.face(at.map((q) => [x + s * q[0], y + q[1], z] as const));
}

/** `points` seen in a mirror standing at `x`. */
export const mirrored = (points: readonly P2[], x = 0): P2[] => points.map(([a, b]): P2 => [2 * x - a, b]);
export const turned = (leaves: readonly Leaf[]): Leaf[] => leaves.map(([t, side, length, lean]): Leaf => (lean === undefined ? [t, side === 1 ? -1 : 1, length] : [t, side === 1 ? -1 : 1, length, lean]));
