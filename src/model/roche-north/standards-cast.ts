/** Patterns for Hunt's castings. Dimensions in millimetres until the completed object
 * is instanced in metres. The shapes are solids even where the section clips a curl. */
import { BufferAttribute, Matrix4, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';

export const TAU = Math.PI * 2;

export function turned(b: MeshBuilder, n: number, points: readonly V2[]): void {
  latheInto(b, { points, closed: false }, { segments: n, profileCreaseDeg: 35 });
}

/** A radial repeat of one casting. The coordinates of the first are sent through
 * the same float conversion as all its copies. */
export function repeat(b: MeshBuilder, count: number, make: (one: MeshBuilder) => void, start = 0): void {
  const one = new MeshBuilder();
  make(one);
  const g = one.build();
  for (let i = 0; i < count; i++) b.append(g, new Matrix4().makeRotationY(i * TAU / count + start));
}

/** The ends of a band or a sweep are convex. Use centre fans for a reeded
 * shaft, whose end is concave in section but has a clear radial line to its axis. */
export function band(b: MeshBuilder, rows: readonly Vector3[][], reeded = false, flat = false, creases: readonly number[] = []): void {
  let first = 0;
  for (const index of creases) {
    b.grid(rows.slice(first, index + 1), { wrapU: true, flat });
    first = index;
  }
  b.grid(rows.slice(first), { wrapU: true, flat });
  function cap(row: Vector3[], up: number): void {
    if (!reeded) {
      b.polygon(up > 0 ? row : row.slice().reverse());
      return;
    }
    const y = row[0]?.y ?? 0;
    const centre = b.vertex(0, y, 0, 0, up, 0);
    const rim = row.map(p => b.vertex(p.x, p.y, p.z, 0, up, 0));
    for (const [i, a] of rim.entries()) {
      const c = rim[(i + 1) % rim.length] ?? 0;
      b.triangle(centre, up > 0 ? a : c, up > 0 ? c : a);
    }
  }
  cap(rows[0] ?? [], -1);
  cap(rows.at(-1) ?? [], 1);
}

export function circle(n: number, at: (a: number, i: number) => Vector3): Vector3[] {
  return Array.from({ length: n }, (_, i) => at(i * TAU / n, i));
}

export function radial(a: number, r: number, y: number): Vector3 {
  return new Vector3(r * Math.sin(a), y, r * Math.cos(a));
}

type Section = readonly [x: number, y: number, z: number, halfWidth: number, depth?: number];

/** Scroll seen from +Z. A narrow axis in depth makes the swept stem a ribbon
 * and a broad one rounds the nose of a volute. */
export function scroll(b: MeshBuilder, n: number, spine: readonly Section[]): void {
  const rows = spine.map((point, i) => {
    const [x, y, z, width, depth = width] = point;
    const a = spine[i - 1] ?? point, c = spine[i + 1] ?? point;
    const dx = c[0] - a[0], dy = c[1] - a[1];
    const length = Math.hypot(dx, dy);
    return circle(n, angle => {
      const side = Math.cos(angle) * width / length;
      return new Vector3(x - side * dy, y + side * dx, z + depth * Math.sin(angle));
    });
  });
  band(b, rows);
}

/** The metal is dark in the recesses. Green salts run down the belly of the pedestal,
 * breaking at the shoulder, and the finial knobs catch light on rubbed yellow metal.
 * The sculpture shader reads square roots of linear RGB, roughness and metallicity.
 * Its world-aligned reflections, mineral pits and fine grain work at walking distance. */
export function patina(g: BufferGeometry): void {
  const p = g.getAttribute('position'), n = g.getAttribute('normal');
  const rgb = new Uint8Array(3 * p.count), finish = new Uint8Array(2 * p.count);
  const near = (y: number, at: number, width: number): number => Math.max(0, 1 - Math.abs(y - at) / width);
  const clamp = (x: number): number => Math.min(1, Math.max(0, x));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(x, z);
    const r = Math.hypot(x, z);
    const up = n.getY(i);
    const wash = Math.sin(13 * a + 1.7 * y) + .6 * Math.cos(9 * a - 2.5 * y);
    const pits = Math.sin(90 * x + 62 * z + 48 * y) * Math.sin(83 * y - 174 * z);
    const streak = Math.sin(17 * a + .6 * y) - .74 * Math.cos(28 * a + 12 * x);
    const crust = y < .76 ? .26 + .23 * wash + .15 * streak : .105 * wash;
    const light = .12 * up + .21 * pits + .17 * Math.sin(11 * y + 5 * a);
    const oxidised = clamp(.39 + light + crust);
    const level = y - (r < .32 ? .43 : 0);
    const knob = level > 3.875;
    const drips = clamp(.88 - .09 * Math.cos(8 * a) + .14 * wash + .12 * streak + .19 * up);
    // Tarnish under the rolls and where the ornament returns to the core.
    const shadow = .4 * near(y, .224, .024) + .5 * near(y, 1.095, .058)
      + .72 * near(y, 1.21, .18) * clamp((.184 - r) * 16)
      + .48 * near(y, .76, .28) * clamp((.33 - r) * 21)
      + .47 * near(y, 1.53, .13) * clamp((.15 - r) * 35)
      + .6 * near(y, 2.78, .23) * clamp((.39 - r) * 5)
      + .49 * near(level, 3.49, .12) + .54 * near(level, 3.75, .052);
    const dark = (y < .245 ? .86 * drips : y < .79 ? drips : 1) * (1 - shadow) * (up < -.5 ? .61 : 1);
    const wear = knob ? .78 : clamp(.4 * pits + .23 * up - .15);
    const lampRadius = r < .32 ? r : Math.hypot(Math.abs(x) - .481, Math.abs(z) - .481);
    // A warm patch reflected on the inner faces of the dish and socket.
    const glow = near(level, 3.362, .15) * clamp(1 - lampRadius * 5.3);
    const channel = (low: number, high: number, brass: number): number =>
      Math.round(((low + (high - low) * oxidised) * (1 - wear) + brass * wear) * dark);
    rgb.set([channel(27, 102, 136) + 60 * glow, channel(49, 151, 107) + 23 * glow, channel(40, 118, 66)], i * 3);
    finish[i * 2] = Math.round(111 + 82 * oxidised - 36 * wear);
    finish[i * 2 + 1] = Math.round(179 - 69 * oxidised + 39 * wear);
  }
  // The shared carving program uses UVs for special finishes on other sculptures.
  g.deleteAttribute('uv');
  g.setAttribute('color', new BufferAttribute(rgb, 3, true));
  g.setAttribute('detailFinish', new BufferAttribute(finish, 2, true));
}
