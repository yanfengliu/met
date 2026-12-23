/**
 * The Great Hall's carved stone, built from a few plain shapes: scrolled consoles, and the frieze's cartouches, a shell in a hoop between rosettes
 * and scrolls (P2 at the north end). Each lump is closed on its own and sinks into the stone behind it.
 */
import * as THREE from 'three';

import type { MeshBuilder, V2 } from '../lib/index.js';
import { arc } from './hall-build.js';

const QUARTER = new THREE.Matrix4().makeRotationY(-Math.PI / 2);

/**
 * A bracket of one outline: its side view as (out, up) points from its foot in the wall round to its head in the wall, cut to `width` across x and standing
 * out along +Z. Its back, between the last point and the first, stays open in the stone. Its front is shaded round where the side view only bends, and sharp at its corners.
 */
export function bracket(b: MeshBuilder, side: readonly V2[], width: number, place: THREE.Matrix4): void {
  const mark = b.vertexCount;
  const w = width / 2;
  const [X, Y] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)];
  b.planar(side, [], new THREE.Vector3(0, 0, w), X, Y);
  b.planar(side.map(([x, y]): V2 => [-x, y]), [], new THREE.Vector3(0, 0, -w), X.clone().negate(), Y);
  const faces = side.slice(1).map(([u, v], i): V2 => {
    const [x, y] = side[i] ?? [u, v];
    const long = Math.hypot(u - x, v - y) || 1;
    return [(v - y) / long, (x - u) / long];
  });
  const facing = (own: V2, next: V2 | undefined): V2 => (next !== undefined && own[0] * next[0] + own[1] * next[1] > 0.8 ? [own[0] + next[0], own[1] + next[1]] : own);
  faces.forEach((own, i) => {
    const [[x, y] = [0, 0], [u, v] = [0, 0]] = [side[i], side[i + 1]];
    const [n, m] = [facing(own, faces[i - 1]), facing(own, faces[i + 1])];
    b.quad(b.vertex(x, y, w, n[0], n[1], 0), b.vertex(x, y, -w, n[0], n[1], 0), b.vertex(u, v, -w, m[0], m[1], 0), b.vertex(u, v, w, m[0], m[1], 0));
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

/** A plainer swelling for small carving: a peak `out` proud over the plane z = `z`, on an oval `rx` by `ry` about (x, y) turned by `turn`, shaded round. Its back is open. */
export function lump(b: MeshBuilder, x: number, y: number, z: number, rx: number, ry: number, out: number, sides: number, turn = 0): void {
  const [u, v] = [Math.cos(turn), Math.sin(turn)];
  const tip = b.vertex(x, y, z + out, 0, 0, 1);
  const rim = arc(0, 0, 1, 1, Math.PI / 2, 2.5 * Math.PI, sides).slice(0, -1).map(([c, s]) => b.vertex(x + rx * c * u - ry * s * v, y + rx * c * v + ry * s * u, z, c * u - s * v, c * v + s * u, 0.35));
  rim.forEach((p, k) => { b.triangle(p, rim[(k + 1) % sides] ?? p, tip); });
}

/** A pointed leaf `long` from its stalk at (x, y) on the plane z = `z`, `wide` to each side of a rib that stands `out` proud; `turn` leans it from upright toward -X. Its back is open. */
export function leaf(b: MeshBuilder, x: number, y: number, z: number, long: number, wide: number, out: number, turn: number): void {
  const mark = b.vertexCount;
  b.grid([[0, 0, 0], [0.12, 0.55, 0.7], [0.4, 1, 1], [0.75, 0.6, 0.75], [1, 0, 0]].map(([t = 0, w = 0, h = 0]) => [-1, 0, 1].map((k) => new THREE.Vector3(k * wide * w, long * t, k === 0 ? out * h : 0))), { flat: true });
  b.transform(mark, new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationZ(turn)));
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
function hoop(b: MeshBuilder, x: number, y: number, rx: number, ry: number, r: number, z: number, steps = 10, sides = 3): void {
  const rows = Array.from({ length: steps + 1 }, (_, k) => {
    const t = ((k % steps) / steps) * Math.PI * 2;
    const [c, s] = [Math.cos(t), Math.sin(t)];
    const l = Math.hypot(c / rx, s / ry);
    const [nx, ny] = [c / rx / l, s / ry / l];
    return Array.from({ length: sides }, (_, i) => {
      const a = ((i + 0.25) / sides) * Math.PI * 2;
      return new THREE.Vector3(x + rx * c + nx * r * Math.cos(a), y + ry * s + ny * r * Math.cos(a), z + r * Math.sin(a));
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

/** A flower of five petals about (x, y), `r` to their tips, `out` proud, with a button in its middle. */
function rosette(b: MeshBuilder, x: number, y: number, r: number, out: number): void {
  const n = 10;
  const row = (k: number, notch: number, z: number): THREE.Vector3[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + 0.31;
    const s = r * k * (i % 2 === 0 ? 1 : notch);
    return new THREE.Vector3(x + s * Math.cos(a), y + s * Math.sin(a), z);
  });
  b.grid([row(1, 0.62, -0.02), row(0.94, 0.62, out), row(0.36, 1, out * 0.45), row(0.2, 1, out * 1.05), row(0, 1, out * 1.15)], { wrapU: true });
}

/**
 * A cartouche of the frieze, `w` wide and `h` high about the origin, on the plane z = 0 (P2 at the north end, seen from near by its lens): a ribbed shell in a
 * leafy hoop on a foot of leaves, a tall leaf at each side of it, in the upper corners a rosette over a wave of two scrolls, and an upright stave at each
 * end. `half` keeps one side of it, for the piers' corners.
 */
export function cartouche(b: MeshBuilder, w: number, h: number, half: -1 | 0 | 1 = 0): void {
  if (half === 0) {
    hoop(b, 0, 0.12 * h, 0.078, 0.29 * h, 0.021, 0.045);
    boss(b, 0, 0.12 * h, 0.066, 0.25 * h, 0.115, 0, 8);
    boss(b, 0, -0.36 * h, 0.125, 0.12 * h, 0.085, 0, 7);
  }
  const line = (points: readonly V2[], z: number): THREE.Vector3[] => points.map(([x, y]) => new THREE.Vector3(x, y, z));
  for (const s of half === 0 ? [-1, 1] as const : [half]) {
    const x = (k: number): number => s * k * (w / 2);
    // The tall leaf that leans out from the shell's foot.
    tube(b, line([[x(0.1), -0.3 * h], [x(0.2), -0.12 * h], [x(0.3), 0.12 * h], [x(0.37), 0.42 * h]], 0.035), (t) => 0.034 * Math.sin(Math.PI * (0.16 + 0.76 * t)), 3);
    rosette(b, x(0.655), 0.19 * h, 0.075, 0.055);
    // The wave: a stem from the shell's foot that curls over into one scroll, and a second one from there to the stave.
    tube(b, spiral(x(0.5), -0.25 * h, 0.035, 0.17 * h, 1.35, s > 0 ? Math.PI * 0.75 : Math.PI * 0.25, s > 0 ? -1 : 1, 9), (t) => 0.026 * (1 - 0.35 * t), 3);
    tube(b, spiral(x(0.76), -0.2 * h, 0.035, 0.13 * h, 1.2, s > 0 ? Math.PI * 0.85 : Math.PI * 0.15, s > 0 ? -1 : 1, 7), (t) => 0.022 * (1 - 0.35 * t), 3);
    curl(b, x(0.44), -0.56 * h, 0.4 * h, s > 0 ? Math.PI * 0.62 : Math.PI * 0.38, s * 0.95, 0.022);
    b.box([Math.min(x(0.92), x(1)), -0.5 * h, -0.01], [Math.max(x(0.92), x(1)), 0.5 * h, 0.05], ['-z']);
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
