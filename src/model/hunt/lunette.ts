/**
 * The lunette over each arch's screen: a stone tympanum with three lights between two mullions, standing on a moulded sill, and in each light a dense
 * bronze lattice before dark glass.
 * Evidence: Schneider 2019 (front-axis, zoomed) for every size, read with the photographer at eye height across the avenue and corrected to the screen's
 * plane: the lights fill a semicircle of radius 3.455 m that runs 0.37 m below the springing; the mullions are 0.5 m wide with a small cap; the lattice
 * is squares of 0.43 m, each crossed by one diagonal, so that eight bars meet at every second node; the glass reads near black. PerpetualTraveler 2022
 * (entrance-up) for the depth: the lattice lies about 0.35 m behind the tympanum's face, inside a hollow-moulded surround.
 * Frame: origin on the arch's axis at the springing line, in the tympanum's face; +Z out of the building.
 */
import * as THREE from 'three';

import { MeshBuilder, ProfilePen, type V2 } from '../lib/index.js';
import { cached } from '../lib/cache.js';
import { sheet } from '../lib/sheet.js';
import { sweepInto } from '../lib/sweep.js';
import { CarvedBuilder, clipToConvex, ridgeInto, studInto } from './carve.js';
import { ARCH_INNER_SPAN, ARCH_SPRING_Y, LUNETTE_SILL_Y, SCREEN_Z, SILL_FOOT_Y } from './dims.js';

/** The lights' outer radius, the mullions' near and far edges from the axis, and how far the lights stand below the springing. */
export const LUNETTE = { radius: 3.455, inner: 0.98, outer: 1.5, foot: LUNETTE_SILL_Y - ARCH_SPRING_Y } as const;
/** The tympanum's face, in line with the screen's below it. */
export const LUNETTE_FACE_Z = SCREEN_Z + 0.25;
/** How deep the tympanum is, and where the lattice's back and the glass lie behind its face. */
const DEPTH = 0.5;
const LATTICE_Z = -0.36;
const GLASS_Z = -0.4;
/** The hollow round each light's arched head: how far it spreads on the face, and how deep it goes. The mullions' edges are square. */
const HOLLOW = { spread: 0.13, depth: 0.1 } as const;
/** The lattice: its frame inside each light (deeper at the foot), its squares, its bars. */
const LATTICE = { frame: 0.12, foot: 0.2, cell: 0.43, bar: 0.085, ridge: 0.045 } as const;

/** The three lights, from −X: the outline of each, counter-clockwise, its arc drawn in by `inset` (out where negative), its foot up by `foot` and its sides along the mullions in by `side`. */
export function lightOutline(light: -1 | 0 | 1, inset: number, foot: number, side = inset): V2[] {
  const r = LUNETTE.radius - inset;
  const y0 = LUNETTE.foot + foot;
  // Meet the straight sides exactly. A last-bit difference in asin between engines used to change which
  // of the apparently collinear corners the front and back of the tympanum triangulated.
  const spring = (x: number): V2 => [x, Math.sqrt(r * r - x * x)];
  if (light === 0) {
    const w = LUNETTE.inner - side;
    const half = Math.asin(w / r);
    const head = arc(r, Math.PI / 2 - half, Math.PI / 2 + half, 10);
    head[0] = spring(w);
    head[head.length - 1] = spring(-w);
    return [[-w, y0], [w, y0], ...head];
  }
  const near = LUNETTE.outer + side;
  const right: V2[] = [[near, y0], [r, y0], ...arc(r, 0, Math.acos(near / r), 14)];
  right[right.length - 1] = spring(near);
  // The left light is the right one mirrored, which turns it clockwise, so it is read backwards.
  return light === 1 ? right : right.map(([x, y]) => [-x, y] as const).reverse();
}

function arc(r: number, from: number, to: number, steps: number): V2[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const a = from + ((to - from) * k) / steps;
    return [r * Math.cos(a), r * Math.sin(a)] as const;
  });
}

const LIGHTS = [-1, 0, 1] as const;

/** The tympanum: a plate round the three lights with their hollow surrounds and deep reveals, the mullions' shafts and caps, and the sill under all. */
export function tympanum(): THREE.BufferGeometry {
  return cached('hunt-tympanum', {}, () => {
    const b = new CarvedBuilder();
    // The plate runs 3 cm into the arch's reveal, so no crack shows beside the reveal's facets, and down behind the sill.
    const R = ARCH_INNER_SPAN / 2 + 0.03;
    const bottom = SILL_FOOT_Y - ARCH_SPRING_Y;
    const outline: V2[] = [[-R, bottom], [R, bottom], ...arc(R, 0, Math.PI, 40)];
    const x = new THREE.Vector3(1, 0, 0);
    const y = new THREE.Vector3(0, 1, 0);
    const face = LIGHTS.map((l) => lightOutline(l, -HOLLOW.spread, 0, 0));
    const edge = LIGHTS.map((l) => lightOutline(l, 0, 0));
    b.joints = 'none';
    b.soot = 0.12;
    b.planar(outline, face, new THREE.Vector3(0, 0, 0), x, y);
    b.soot = 0.3;
    b.planar(outline.map(([u, v]) => [-u, v] as const).reverse(), edge.map((o) => o.map(([u, v]) => [-u, v] as const).reverse()), new THREE.Vector3(0, 0, -DEPTH), x.clone().negate(), y);
    wall(b, outline, 0, outline, -DEPTH, false, 0.3, 0.3);
    LIGHTS.forEach((_, i) => {
      const outer = face[i] ?? [];
      const inner = edge[i] ?? [];
      // The surround is a hollow between two arrises: soot keeps to its outer arris and to the reveal behind it.
      const middle = outer.map(([u, v], k) => {
        const [p, q] = inner[k] ?? [u, v];
        return [u + 0.62 * (p - u), v + 0.62 * (q - v)] as const;
      });
      wall(b, outer, 0, middle, -HOLLOW.depth * 0.78, true, 0.5, 0.08);
      wall(b, middle, -HOLLOW.depth * 0.78, inner, -HOLLOW.depth, true, 0.08, 0.05);
      wall(b, inner, -HOLLOW.depth, inner, -DEPTH, true, 0.3, 0.75);
    });
    // The mullions' caps under the lights' heads, 0.27 m above and 2.7 m over the sill, and the plain block each stands on.
    const [m0, m1] = [LUNETTE.inner, LUNETTE.outer];
    for (const s of [-1, 1]) {
      const slab = (y0: number, y1: number, out: number, soot: number): void => {
        b.soot = soot;
        const [a, c] = [s * (m0 - out), s * (m1 + out)];
        b.box([Math.min(a, c), y0, 0], [Math.max(a, c), y1, 0.03 + out]);
      };
      slab(LUNETTE.foot, LUNETTE.foot + 0.4, 0.0, 0.05);
      slab(2.72, 2.76, 0.005, 0.2);
      slab(2.84, 2.9, 0.012, 0.25);
      slab(2.9, 2.98, 0.032, 0.1);
      slab(2.98, 3.03, 0.05, 0.35);
    }
    // The sill: a fascia, a hollow and an ovolo under a fillet, its top falling outward (front-axis: 0.34 m of small mouldings over the banner's head).
    const h = LUNETTE_SILL_Y - SILL_FOOT_Y;
    const sill = new ProfilePen(0, 0).to(0.09, 0).to(0.09, 0.32 * h).to(0.12, 0.36 * h).quarter(0.09, 0.3 * h, false, 3).to(0.23, 0.68 * h).quarter(0.04, 0.16 * h, true, 2).to(0.29, 0.84 * h).to(0.29, 0.97 * h).to(0, h).close();
    b.joints = 'upright';
    b.soot = (_x, py, pz) => (pz > 0.2 ? 0.15 : 0.55) + (py < bottom + 0.02 ? 0.3 : 0);
    sweepInto(b, sill, [[-R + 0.03, bottom, 0], [R - 0.03, bottom, 0]]);
    return b.build();
  });
}

/** Quads between two outlines of equal length at two depths; the front faces into the outline when `inward`. */
function wall(b: MeshBuilder, front: readonly V2[], zf: number, back: readonly V2[], zb: number, inward: boolean, sootFront = 0, sootBack = 0): void {
  const n = front.length;
  // Shade the arcs smooth and the corners sharp: each edge has its own normals, turned toward its neighbour's where the two nearly agree.
  const normals = front.map((p, k) => {
    const q = front[(k + 1) % n] ?? p;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const s = inward ? -1 : 1;
    const [e, f] = [back[k] ?? p, back[(k + 1) % n] ?? q];
    // How far the wall leans: the outline's shift per metre of depth.
    const shift = ((e[0] + f[0] - p[0] - q[0]) / 2) * ((q[1] - p[1]) / l) - ((e[1] + f[1] - p[1] - q[1]) / 2) * ((q[0] - p[0]) / l);
    return new THREE.Vector3((s * (q[1] - p[1])) / l, (-s * (q[0] - p[0])) / l, (s * shift) / Math.max(1e-6, zf - zb)).normalize();
  });
  const joined = (k: number, j: number): THREE.Vector3 => {
    const [m, o] = [normals[((k % n) + n) % n] ?? new THREE.Vector3(), normals[((j % n) + n) % n] ?? new THREE.Vector3()];
    return m.dot(o) > 0.9 ? m.clone().add(o).normalize() : m;
  };
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const [p, q, r, t] = [front[k], front[j], back[j], back[k]];
    if (p === undefined || q === undefined || r === undefined || t === undefined) continue;
    const [m0, m1] = [joined(k, k - 1), joined(k, k + 1)];
    if (b instanceof CarvedBuilder) b.soot = sootFront;
    const a = b.vertex(p[0], p[1], zf, m0.x, m0.y, m0.z);
    const c = b.vertex(q[0], q[1], zf, m1.x, m1.y, m1.z);
    if (b instanceof CarvedBuilder) b.soot = sootBack;
    const d = b.vertex(r[0], r[1], zb, m1.x, m1.y, m1.z);
    const e = b.vertex(t[0], t[1], zb, m0.x, m0.y, m0.z);
    if (inward) b.quad(a, c, d, e);
    else b.quad(a, e, d, c);
  }
}

/** One grille for the whole lunette: in each light a frame, upright and level bars, both diagonals through every second node, and a boss at every second of those. */
export function lunetteLattice(): THREE.BufferGeometry {
  return cached('hunt-lattice', {}, () => {
    const b = new MeshBuilder();
    const { frame, foot, cell, bar, ridge } = LATTICE;
    const u = new THREE.Vector3(1, 0, 0);
    const v = new THREE.Vector3(0, 1, 0);
    for (const l of LIGHTS) {
      const outer = lightOutline(l, 0.002, 0.002);
      const inner = lightOutline(l, frame, foot);
      const flat = new THREE.Vector3(0, 0, LATTICE_Z + 0.055);
      // The frame: a flat border with a raised inner edge the bars die into.
      b.planar(outer, [inner], flat, u, v);
      wall(b, outer, LATTICE_Z + 0.055, outer, LATTICE_Z - 0.02, false);
      wall(b, inner, LATTICE_Z + 0.055, inner, LATTICE_Z - 0.02, true);
      b.planar(outer.map(([x, y]) => [-x, y] as const).reverse(), [inner.map(([x, y]) => [-x, y] as const).reverse()], new THREE.Vector3(0, 0, LATTICE_Z - 0.02), u.clone().negate(), v);
      // Bars run 2 cm into the frame.
      const reach = lightOutline(l, frame - 0.02, foot - 0.02);
      const x0 = l === 0 ? 0 : l * (LUNETTE.outer + frame);
      const y0 = LUNETTE.foot + foot;
      const line = (p: V2, d: V2, width: number, h: number): void => {
        const run = clipToConvex(p, d, reach);
        if (run !== null && Math.hypot(run[1][0] - run[0][0], run[1][1] - run[0][1]) > 0.12) ridgeInto(b, run[0], run[1], LATTICE_Z, width, h);
      };
      for (const k of l === 0 ? [-1, 0, 1] : [1, 2, 3, 4]) line([x0 + (l === 0 ? k : l * k) * cell, 0], [0, 1], bar, ridge);
      for (let j = 1; j <= 7; j++) line([0, y0 + j * cell], [1, 0], bar, ridge);
      // Every second node is a star, those whose column and row add up to an even number, so the diagonals of each direction are two squares apart.
      for (let k = -6; k <= 12; k += 2) {
        line([x0, y0 + k * cell], [Math.SQRT1_2, Math.SQRT1_2], bar, ridge * 0.92);
        line([x0, y0 + k * cell], [-Math.SQRT1_2, Math.SQRT1_2], bar, ridge * 0.92);
      }
      for (let i = -5; i <= 5; i++) {
        for (let j = 1; j <= 7; j++) {
          // A boss holds every second star, those in the odd rows (exterior-images.md #2).
          if ((i + j) % 2 !== 0 || j % 2 === 0) continue;
          const [px, py] = [x0 + i * cell, y0 + j * cell];
          const clear = clipToConvex([px, py], [1, 0], lightOutline(l, frame + 0.05, foot + 0.05));
          if (clear === null || px < clear[0][0] || px > clear[1][0]) continue;
          studInto(b, new THREE.Vector3(px, py, LATTICE_Z + ridge * 0.7), u, v, 0.075, 0.075, 0.035, 8, { sink: 0.012, turn: Math.PI / 8, backShows: true });
        }
      }
    }
    return b.build();
  });
}

/** The glass behind the lattice, one pane a light: a sheet. */
export function lunetteGlass(): THREE.BufferGeometry {
  return cached('hunt-lunette-glass', {}, () => {
    const b = new MeshBuilder();
    for (const l of LIGHTS) b.planar(lightOutline(l, 0.02, 0.02), [], new THREE.Vector3(0, 0, GLASS_Z), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
    return sheet(b.build());
  });
}
