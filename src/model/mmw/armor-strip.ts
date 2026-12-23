/**
 * Mouldings laid on a wall or on a barrel vault: a section run along a path drawn on the surface, mitred at the path's corners. A barrel unrolls flat,
 * so a path on it is drawn in metres along it and metres up its arc, and the mouldings keep their widths.
 */
import type { Moulding, P2, Pen } from './armor-mesh.js';

/** A surface as its viewer sees it: `a` to the right, `b` up, `h` out of it toward them; a point and a normal there, into `out` (x, y, z, nx, ny, nz). */
export type Skin = (a: number, b: number, h: number, na: number, nb: number, nh: number, out: Float64Array) => void;

/** The upright plane z = `z` facing +Z, or turned to face −Z, +X or −X, its `a` counted from `x`; `x` and `z` are the point of a = 0. */
export function wallSkin(x: number, z: number, facing: '+z' | '-z' | '+x' | '-x', y = 0): Skin {
  const [rx, rz] = facing === '+z' ? [1, 0] : facing === '-z' ? [-1, 0] : facing === '+x' ? [0, -1] : [0, 1];
  const [fx, fz] = [-rz, rx];
  return (a, b, h, na, nb, nh, out) => {
    out[0] = x + rx * a + fx * h;
    out[1] = y + b;
    out[2] = z + rz * a + fz * h;
    out[3] = rx * na + fx * nh;
    out[4] = nb;
    out[5] = rz * na + fz * nh;
  };
}

/** The inside of a barrel of radius `r` springing at height `y`, seen from a room on the +Z side of its foot: `a` is x, `b` the arc up from the springing. */
export function barrelSkin(r: number, y: number): Skin {
  return (a, b, h, na, nb, nh, out) => {
    const angle = b / r;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    out[0] = a;
    out[1] = y + (r - h) * sin;
    out[2] = r - (r - h) * cos;
    out[3] = na;
    out[4] = nb * cos - nh * sin;
    out[5] = nb * sin + nh * cos;
  };
}

const point = new Float64Array(6);

/** Runs `moulding` along `path` on `skin`; its section's d stands to the right of travel and its y out of the surface. The ends of an open path stay open. */
export function strip(pen: Pen, skin: Skin, path: readonly P2[], moulding: Moulding, closed = false): void {
  const { ring, ornament } = moulding;
  const count = path.length;
  const stretches = closed ? count : count - 1;
  const at = (i: number): P2 => path[(i + count) % count] ?? [0, 0];
  const lengths: number[] = [0];
  const dirs: P2[] = [];
  for (let k = 0; k < stretches; k += 1) {
    const p = at(k), q = at(k + 1);
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    dirs.push([(q[0] - p[0]) / l, (q[1] - p[1]) / l]);
    lengths.push((lengths[k] ?? 0) + l);
  }
  // At each corner, the way out to the right of travel, long enough to keep the strip's width; a gentle bend shades smooth, a sharp one does not.
  const out: { to: P2; before: P2; after: P2 }[] = [];
  const points = closed ? count + 1 : count;
  for (let i = 0; i < points; i += 1) {
    const before = dirs[closed ? (i - 1 + stretches) % stretches : Math.max(0, i - 1)] ?? [1, 0];
    const after = dirs[closed ? i % stretches : Math.min(stretches - 1, i)] ?? [1, 0];
    const cos = before[0] * after[0] + before[1] * after[1];
    const ra = before[1] + after[1], rb = -before[0] - after[0];
    const scale = 1 / Math.max(0.2, 1 + cos);
    const smooth = cos > 0.8;
    const l = Math.hypot(ra, rb) || 1;
    const mean: P2 = [ra / l, rb / l];
    out.push({ to: [ra * scale, rb * scale], before: smooth ? mean : [before[1], -before[0]], after: smooth ? mean : [after[1], -after[0]] });
  }
  ring.edges.forEach((edge, e) => {
    const lo = ring.verts[edge[0]], hi = ring.verts[edge[1]];
    if (lo === undefined || hi === undefined) return;
    const width = Math.hypot(hi.d - lo.d, hi.y - lo.y) || 1;
    const code = 2 * (ornament[e] ?? 0);
    const put = (v: typeof lo, k: number, side: P2, across: number): number => {
      const c = out[k];
      const p = at(k);
      if (c === undefined) return 0;
      skin(p[0] + c.to[0] * v.d, p[1] + c.to[1] * v.d, v.y, side[0] * v.nd, side[1] * v.nd, v.ny, point);
      return pen.vertex(point[0] ?? 0, point[1] ?? 0, point[2] ?? 0, point[3] ?? 0, point[4] ?? 0, point[5] ?? 0, code > 0 ? (lengths[k] ?? 0) / width : 0, code > 0 ? code + across : 0);
    };
    let near = -1, far = -1;
    for (let k = 0; k < stretches; k += 1) {
      const from = out[k], to = out[k + 1];
      if (from === undefined || to === undefined) continue;
      // Two corners share their vertices where the bend between them is smooth.
      if (near < 0 || from.before !== from.after) {
        near = put(lo, k, from.after, 0);
        far = put(hi, k, from.after, 1);
      }
      const nextNear = put(lo, k + 1, to.before, 0), nextFar = put(hi, k + 1, to.before, 1);
      pen.quad(near, nextNear, nextFar, far);
      near = nextNear;
      far = nextFar;
    }
  });
}

/** Points along an arc about (ca, cb), from angle `from` to `to`, `steps` stretches. */
export function arc(ca: number, cb: number, r: number, from: number, to: number, steps: number): P2[] {
  return Array.from({ length: steps + 1 }, (_, k): P2 => {
    const angle = from + ((to - from) * k) / steps;
    return [ca + r * Math.cos(angle), cb + r * Math.sin(angle)];
  });
}

/** `path` with no stretch longer than `most`, so that a strip follows a curved surface. */
export function divided(path: readonly P2[], most: number, closed = false): P2[] {
  const out: P2[] = [];
  path.forEach((p, k) => {
    out.push(p);
    const q = path[(k + 1) % path.length];
    if (q === undefined || (!closed && k === path.length - 1)) return;
    const cuts = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / most - 1e-9);
    for (let i = 1; i < cuts; i += 1) out.push([p[0] + ((q[0] - p[0]) * i) / cuts, p[1] + ((q[1] - p[1]) * i) / cuts]);
  });
  return out;
}
