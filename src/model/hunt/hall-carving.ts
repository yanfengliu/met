/**
 * The Great Hall's carved stone, built from a few plain shapes: scrolled consoles, and the frieze's cartouches, a boss in a hoop between two scrolls
 * (P1 at the north end's balustrade, P2 along the west wall). Each lump is closed on its own and sinks into the stone behind it.
 */
import * as THREE from 'three';

import type { MeshBuilder, V2 } from '../lib/index.js';
import { arc } from './hall-build.js';

const QUARTER = new THREE.Matrix4().makeRotationY(-Math.PI / 2);

/**
 * A bracket of one outline: its side view as (out, up) points from its foot in the wall round to its head in the wall, cut to `width` across x and standing
 * out along +Z. Its back, between the last point and the first, stays open in the stone.
 */
export function bracket(b: MeshBuilder, side: readonly V2[], width: number, place: THREE.Matrix4): void {
  const mark = b.vertexCount;
  const w = width / 2;
  const [X, Y] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)];
  b.planar(side, [], new THREE.Vector3(0, 0, w), X, Y);
  b.planar(side.map(([x, y]): V2 => [-x, y]), [], new THREE.Vector3(0, 0, -w), X.clone().negate(), Y);
  side.slice(1).forEach(([u, v], i) => {
    const [x, y] = side[i] ?? [u, v];
    b.polygon([new THREE.Vector3(x, y, w), new THREE.Vector3(x, y, -w), new THREE.Vector3(u, v, -w), new THREE.Vector3(u, v, w)]);
  });
  b.transform(mark, place.clone().multiply(QUARTER));
}

/** A tube round a line of points, tapering as `radius` says, with both ends closed to a point. One of three sides on the plane z = 0 turns an edge out to +Z. */
export function tube(b: MeshBuilder, line: readonly THREE.Vector3[], radius: (k: number) => number, sides = 5): void {
  const n = line.length;
  const at = (k: number): THREE.Vector3 => line[Math.min(n - 1, Math.max(0, k))] ?? new THREE.Vector3();
  const rings: THREE.Vector3[][] = [];
  let side = new THREE.Vector3(0, 0, 1);
  for (let k = 0; k < n; k++) {
    const along = at(k + 1).clone().sub(at(k - 1)).normalize();
    const across = new THREE.Vector3().crossVectors(along, side);
    if (across.lengthSq() < 1e-8) across.crossVectors(along, new THREE.Vector3(0, 1, 0));
    across.normalize();
    side = new THREE.Vector3().crossVectors(across, along).normalize();
    const r = radius(k / (n - 1));
    rings.push(Array.from({ length: sides }, (_, i) => {
      const a = ((i + 0.25 * sides) / sides) * Math.PI * 2;
      return at(k).clone().addScaledVector(across, r * Math.cos(a)).addScaledVector(side, r * Math.sin(a));
    }));
  }
  const first = at(0);
  const last = at(n - 1);
  b.grid([Array.from({ length: sides }, () => first), ...rings.slice(1, -1), Array.from({ length: sides }, () => last)], { wrapU: true, flip: true });
}

/** A flattened half ball on the plane z = 0, `rx` by `ry` and `out` proud; `turn` radians round Z. */
export function boss(b: MeshBuilder, x: number, y: number, rx: number, ry: number, out: number, turn = 0, sides = 8): void {
  const mark = b.vertexCount;
  const rows = [[1, -0.02], [0.86, 0.52], [0.5, 0.87], [0, 1]].map(([r = 0, h = 0]) => Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2;
    return new THREE.Vector3(rx * r * Math.cos(a), ry * r * Math.sin(a), out * h);
  }));
  b.grid(rows, { wrapU: true });
  b.transform(mark, new THREE.Matrix4().makeTranslation(x, y, 0).multiply(new THREE.Matrix4().makeRotationZ(turn)));
}

/** A flat spiral, from radius `r` in to its eye over `turns`, starting at angle `from`; `way` is 1 counter-clockwise. */
function spiral(cx: number, cy: number, z: number, r: number, turns: number, from: number, way: 1 | -1, steps: number): THREE.Vector3[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    const a = from + way * turns * Math.PI * 2 * t;
    const s = r * (1 - 0.82 * t ** 0.85);
    return new THREE.Vector3(cx + s * Math.cos(a), cy + s * Math.sin(a), z + 0.02 * t);
  });
}

/** An oval hoop of round section on the plane z = `z`: half axes `rx` and `ry` to the middle of the section, whose radius is `r`. */
function hoop(b: MeshBuilder, rx: number, ry: number, r: number, z: number, steps = 12, sides = 4): void {
  const rows = Array.from({ length: steps + 1 }, (_, k) => {
    const t = ((k % steps) / steps) * Math.PI * 2;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const l = Math.hypot(c / rx, s / ry);
    const [nx, ny] = [c / rx / l, s / ry / l];
    return Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2;
      return new THREE.Vector3(rx * c + nx * r * Math.cos(a), ry * s + ny * r * Math.cos(a), z + r * Math.sin(a));
    });
  });
  b.grid(rows, { wrapU: true, flip: true });
}

/** A leaf that curls off a scroll: a crescent about (cx, cy) at radius `r`, from angle `from` over `turn`, thickest in its middle, its tip lifted. */
function curl(b: MeshBuilder, cx: number, cy: number, r: number, from: number, turn: number, thick: number): void {
  const line = Array.from({ length: 5 }, (_, k) => {
    const t = k / 4;
    const a = from + turn * t;
    const s = r * (1 + 0.22 * t * t);
    return new THREE.Vector3(cx + s * Math.cos(a), cy + s * Math.sin(a), 0.03 + 0.05 * t);
  });
  tube(b, line, (t) => thick * Math.sin(Math.PI * (0.12 + 0.8 * t)), 3);
}

/**
 * A cartouche of the frieze, `w` wide and `h` high about the origin, on the plane z = 0 (P1, P2): an oval boss in a heavy hoop between two scrolls, a leaf
 * in each corner and an upright stave at each end. `half` keeps one side of it, for the piers' corners.
 */
export function cartouche(b: MeshBuilder, w: number, h: number, half: -1 | 0 | 1 = 0): void {
  const u = w / 1.1;
  if (half === 0) {
    hoop(b, 0.148 * u, 0.4 * h, 0.036, 0.06);
    boss(b, 0, 0.02 * h, 0.078 * u, 0.25 * h, 0.14, 0, 8);
  }
  for (const s of half === 0 ? [-1, 1] as const : [half]) {
    const cx = s * 0.318 * u;
    tube(b, spiral(cx, 0.02 * h, 0.05, 0.4 * h, 1.2, s > 0 ? Math.PI * 0.86 : Math.PI * 0.14, s > 0 ? -1 : 1, 10), (t) => 0.043 * (1 - 0.3 * t), 3);
    boss(b, cx, 0.02 * h, 0.04 * u, 0.1 * h, 0.1, 0, 6);
    // Leaves curling off the scroll into the corners, and the stave that ends the cartouche.
    for (const [from, turn] of [[0.36, 0.95], [-0.36, -0.95], [-2.75, 0.85]] as const) {
      curl(b, cx, 0.02 * h, 0.53 * h, s > 0 ? from : Math.PI - from, s * turn, 0.034);
    }
    b.box([s * 0.525 * u - 0.024, -0.5 * h, -0.01], [s * 0.525 * u + 0.024, 0.5 * h, 0.07], ['-z']);
  }
}

/** A tall console with a scroll at its head and another at its foot, `height` up from the origin and `out` proud at the head, its back on z = 0. */
export function scrollConsole(b: MeshBuilder, place: THREE.Matrix4, width: number, height: number, out: number): void {
  const h = height;
  const p = out;
  const side: V2[] = [
    [-0.02, 0], [0.3 * p, 0], [0.62 * p, 0.05 * h], [0.7 * p, 0.12 * h], [0.55 * p, 0.2 * h], [0.4 * p, 0.27 * h], [0.4 * p, 0.42 * h], [0.55 * p, 0.55 * h],
    ...arc(0.62 * p, 0.8 * h, 0.4 * p, 0.17 * h, -Math.PI / 2.4, Math.PI / 2, 6), [-0.02, 0.97 * h],
  ];
  bracket(b, side, width, place);
  // A leaf down its face, and the scrolls' eyes on its cheeks.
  const mark = b.vertexCount;
  boss(b, 0, 0.36 * h, 0.3 * width, 0.27 * h, 0.22 * p);
  b.transform(mark, place.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.38 * p)));
}
