/**
 * Each square coffer between the brackets holds an eight-petalled rosette. The views from below (exterior-images.md #4 and #22) show the paired slots
 * in the leaf, the rolled tip, the plate tapering to the dark roll and the two concentric rings at the centre of the rosette.
 * Evidence: Epicgenius 2023 (frame 31, square on, 235 px a metre) for the brackets' fronts: under a thin plate a roll 0.38 m long and 0.18 m thick with a clean strap round
 * its middle, and close under it, touching it, the blunt pale curl at the end of an acanthus leaf, with two drilled eyes; behind that the leaf runs level to the bed,
 * 0.3 m under the soffit. PerpetualTraveler 2022 (entrance-up, 570 px to a bracket's pitch) for the undersides: a leaf as wide as the bracket; coffers 0.38 m square on
 * dark ground holding rosettes 0.32 m across, of eight petals round a ring and a button. The finish draws the cuts in all of them (../finish-carving.ts).
 * Rain never comes here, so all of it is brown, and black where two parts meet.
 */
import * as THREE from 'three';

import { LEAF } from '../finish-carving.js';
import { cached } from '../lib/cache.js';
import { against } from '../lib/shown.js';
import type { V3 } from '../lib/index.js';
import { CarvedBuilder } from './carve.js';
import { COFFER_D, MODILLION } from './cornice-parts.js';
import { drawnAs, leafGridInto } from './relief.js';

const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The plate under the soffit, half its width, its thickness, its reach and how far its front leans back; and the roll at the front, by the middle of its round out from the bed and down, its radius and half its length. */
const PLATE = { half: 0.27, thick: 0.05, out: 0.62, lean: 0.045 } as const;
const ROLL = { z: 0.5, y: -0.15, r: 0.09, half: 0.205 } as const;
/** The body's top lies in the plate. */
const LID_Y = 0.01 - PLATE.thick;
/** The leaf's line from the bed out: how far out, how far down and half its width; flat under the body, round its curl, and back into the dark over it. */
const LINE: readonly (readonly [z: number, y: number, half: number])[] = [[0, -0.305, 0.2], [0.23, -0.33, 0.2], [0.43, -0.332, 0.195], [0.525, -0.345, 0.17], [0.592, -0.297, 0.16], [0.56, -0.24, 0.15], [0.44, -0.225, 0.195]];
/** Across it, in shares of that width. */
const ACROSS = [-1, -0.55, 0, 0.55, 1] as const;
/** The curl narrows to a blunt point at each side: there its three rows draw together to one height and stand back, by so much for each place across; whole, and with a corner lost. */
const TIP_Y = -0.3;
const CURL: readonly (readonly (readonly [drawn: number, back: number])[])[] = [
  [[0.85, 0.06], [0.2, 0.012], [0, 0], [0.2, 0.012], [0.85, 0.06]],
  [[0.8, 0.055], [0.12, 0.008], [0, 0.004], [0.35, 0.03], [1, 0.1]],
];
/** The steps round the roll, from its back over its foot, front and top, in degrees over the level, and the soot there. */
const ROUND: readonly (readonly [deg: number, soot: number])[] = [[-180, 1], [-120, 0.98], [-65, 0.86], [-20, 0.7], [25, 0.62], [70, 0.82], [115, 1], [180, 1]];

/** One of the brackets; `which` tells the worn ones apart. Origin at its back's top, +Z out, hanging toward −Y. */
export function modillion(which: number): THREE.BufferGeometry {
  return cached('hunt-modillion', { which }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.1, 0.12];
    const curl = CURL[which] ?? [];
    const leaf = LINE.map(([z, y, half], j) => ACROSS.map((u, i) => {
      const [drawn, back] = (j > 2 && j < 6 ? curl[i] : undefined) ?? [0, 0];
      return v3(u * half, y + (TIP_Y - y) * drawn, z - back);
    }));
    const climbed = LINE.map((_, j) => LINE.slice(1, j + 1).reduce((sum, [z, y], k) => sum + Math.hypot(z - (LINE[k]?.[0] ?? 0), y - (LINE[k]?.[1] ?? 0)), 0));
    leafGridInto(b, 'bracket', leaf, (i, j) => [leaf[j]?.[i]?.x ?? 0, climbed[j] ?? 0]);
    // Behind the curl the body goes up into the plate; its flanks are paler along their edge, dark within.
    const last = leaf.at(-1) ?? [];
    const left = last[0], right = last.at(-1);
    if (left === undefined || right === undefined) throw new Error('A bracket needs a leaf behind its curl.');
    const front = left.z;
    b.soot = 1;
    // The curl ends in a straight line. Only its two corners are needed on this flat face.
    b.polygon([left, right, v3(right.x, LID_Y, front), v3(left.x, LID_Y, front)]);
    b.polygon([v3(-0.2, LID_Y, 0), v3(-0.195, LID_Y, front), v3(0.195, LID_Y, front), v3(0.2, LID_Y, 0)]);
    for (const s of [0, -1] as const) {
      const n = v3(s === 0 ? -1 : 1, 0, 0);
      const outline = [v3(n.x * 0.2, LID_Y, 0), ...leaf.map((row) => row.at(s) ?? n), v3(n.x * 0.195, LID_Y, front)];
      b.soot = 0.36;
      const rim = outline.map((p) => b.vertexAt(p, n));
      b.soot = 0.85;
      const hub = b.vertexAt(v3(n.x * 0.19, -0.18, 0.24), n);
      rim.forEach((p, k) => { b.triangle(hub, (s === 0 ? p : rim[(k + 1) % rim.length]) ?? p, (s === 0 ? rim[(k + 1) % rim.length] : p) ?? p); });
    }
    const half = (s: 1 | -1): number => s * ROLL.half - (which === 1 && s === 1 ? 0.02 : 0);
    const roll = ROUND.map(([deg]) => [half(-1), half(1)].map((x) => v3(x, ROLL.y + ROLL.r * Math.sin((deg * Math.PI) / 180), ROLL.z + ROLL.r * Math.cos((deg * Math.PI) / 180))));
    leafGridInto(b, 'roll', roll, (i, j) => [half(i === 0 ? -1 : 1), (ROUND[j]?.[1] ?? 1) * LEAF.along]);
    // A rosette like the coffers', half as big, closes each end of it.
    drawnAs(b, 'rosette', (_x, y, z) => [(z - ROLL.z) * 1.9, (y - ROLL.y) * 1.9 + LEAF.along / 2], () => {
      b.polygon(roll.slice(1).map(([p]) => p ?? Y));
      b.polygon(roll.slice(1).map((row) => row[1] ?? Y).reverse());
    });
    // The plate's front leans back to the roll, in a shade that ends under its upper edge.
    const [h, t, out] = [PLATE.half, PLATE.thick, PLATE.out];
    b.soot = (_x, y) => (y < 0 ? 0.9 : 0.25);
    b.polygon([v3(-h, -t, out - PLATE.lean), v3(h, -t, out - PLATE.lean), v3(h, 0, out), v3(-h, 0, out)]);
    b.soot = 1;
    b.polygon([v3(-h, -t, 0), v3(h, -t, 0), v3(h, -t, out - PLATE.lean), v3(-h, -t, out - PLATE.lean)]);
    b.polygon([v3(-h, 0, out), v3(h, 0, out), v3(h, 0, 0), v3(-h, 0, 0)]);
    const side = (x: number): THREE.Vector3[] => [v3(x, -t, out - PLATE.lean), v3(x, -t, 0), v3(x, 0, 0), v3(x, 0, out)];
    b.polygon(side(h));
    b.polygon(side(-h).reverse());
    return b.build();
  });
}

/** The coffer's frame: half its width along the cornice and out from the wall, how low it hangs, and half the square it leaves. */
const FRAME = { x: 0.26, z: 0.365, low: 0.055, hole: 0.195 } as const;
/** A rosette's rounds from its rim on the bed to its button: radius, and how low it hangs there. */
const ROSETTE: readonly (readonly [r: number, low: number])[] = [[0.18, 0], [0.165, 0.03], [0.09, 0.056], [0, 0.064]];
const SIDES = 8;

/** The coffer between two brackets, facing down: a square frame about dark ground, and on it a rosette. Origin on the soffit at its middle. */
export function coffer(): THREE.BufferGeometry {
  return cached('hunt-coffer', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.12, 0.12];
    const { x, z, low, hole } = FRAME;
    const loop = (hx: number, hz: number, y: number): THREE.Vector3[] => [v3(-hx, y, -hz), v3(hx, y, -hz), v3(hx, y, hz), v3(-hx, y, hz)];
    // The rosette, and its back on the soffit.
    const rounds = ROSETTE.map(([r, down]) => Array.from({ length: SIDES }, (_, k) => {
      const a = (2 * Math.PI * k) / SIDES;
      return v3(r * Math.cos(a), -down, r * Math.sin(a));
    }));
    drawnAs(b, 'rosette', (px, _y, pz) => [px, pz + LEAF.along / 2], () => {
      b.grid([loop(x, z, 0), loop(x, z, -low), loop(hole, hole, -low), loop(hole - 0.02, hole - 0.02, 0), loop(x, z, 0)], { wrapU: true, flat: true });
      b.grid(rounds, { wrapU: true });
      b.polygon([...(rounds[0] ?? [])].reverse());
    });
    // Its sides lie against the brackets' plates, its back is on the bed.
    return against(b.build(), ['-x', -x], ['+x', x], ['-z', -z]);
  });
}

/**
 * Places of brackets along a straight cornice through `origin` (its foot at the wall) running along the unit direction `t`, at the distances `centres`, and of
 * coffers midway between each two and at the distances `coffers`.
 */
export function bracketPlaces(origin: V3, t: V3, centres: readonly number[], coffers: readonly number[] = []): { brackets: THREE.Matrix4[]; coffers: THREE.Matrix4[] } {
  const [o, along] = [new THREE.Vector3(...origin), new THREE.Vector3(...t)];
  const z = new THREE.Vector3().crossVectors(along, Y);
  const frame = (s: number, out: number): THREE.Matrix4 => new THREE.Matrix4().makeBasis(along, Y, z).setPosition(o.clone().addScaledVector(along, s).addScaledVector(z, out).addScaledVector(Y, MODILLION.y));
  const sorted = [...centres].sort((p, q) => p - q);
  return {
    brackets: sorted.map((s) => frame(s, MODILLION.d)),
    coffers: [...sorted.slice(1).map((s, i) => (s + (sorted[i] ?? s)) / 2), ...coffers].map((s) => frame(s, COFFER_D)),
  };
}
