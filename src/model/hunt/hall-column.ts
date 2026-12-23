/**
 * The Great Hall's Ionic column (P1, Daderot 2020; P2, TheCatalyst31 2025, for the capital): a round base of two tori that stands on the floor without a
 * plinth, twenty-four flutes that end square under a plain neck, and an angular capital, a volute at each corner, so that every side shows two (Scamozzi's
 * form). Visitors walk between them, so the shaft is cut with its flutes; its proportions are those of ../lib/ionic-column.ts, whose square plinth and finer
 * base this one leaves out. Units metres; origin on the floor in the axis; the abacus's sides face ±X and ±Z.
 */
import * as THREE from 'three';

import { MeshBuilder, type V2 } from '../lib/index.js';
import { disc, FLUTES, turn, type Turn } from '../lib/turned-column.js';
import { arc, part, plate } from './hall-build.js';
import { lump } from './hall-carving.js';

const PERIOD = (2 * Math.PI) / FLUTES;
/** The fillets' share of the shaft's girth, a flute's depth in half widths, and the steps across one. */
const FILLET = 0.26;
const DEPTH = 0.92;
const ACROSS = 3;
/** The base's height in diameters, and the steps round it. */
const BASE = 0.42;
const ROUND = 24;

/** A half round from y0 to y1, `bulge` out from radius `r`. */
function torus(r: number, y0: number, y1: number, bulge: number, steps: number): Turn[] {
  const h = (y1 - y0) / 2;
  return Array.from({ length: steps + 1 }, (_, k): Turn => {
    const t = Math.PI * (k / steps - 0.5);
    return [r + bulge * Math.cos(t), y0 + h + h * Math.sin(t), Math.cos(t) / bulge, Math.sin(t) / h];
  });
}

/** The base for D = 1: a broad torus on the floor, a hollow, a lesser torus and a fillet. */
function base(b: MeshBuilder, D: number): void {
  const runs: Turn[][] = [
    [[0.6, 0, 1, -0.4], ...torus(0.6, 0, 0.178, 0.044, 3).slice(1, -1), [0.578, 0.178, 0, 1]],
    [[0.578, 0.178, 1, 0.25], [0.545, 0.228, 1, 0.2], [0.55, 0.275, 1, -0.6]],
    [[0.55, 0.275, 0.6, -1], ...torus(0.535, 0.275, 0.372, 0.032, 3).slice(1, -1), [0.53, 0.372, 0, 1]],
    [[0.53, 0.372, 1, 0], [0.53, BASE, 1, 0]],
  ];
  const sized = runs.map((run) => run.map(([r, y, out, up]): Turn => [r * D, y * D, out, up]));
  turn(b, sized, ROUND);
  disc(b, 0.6 * D, 0, ROUND, false);
  disc(b, 0.53 * D, BASE * D, ROUND, true);
}

/** The shaft's radius at `t` of its height for D = 1: straight for a third, then drawn in to five sixths. */
const girth = (t: number): number => 0.5 - (0.5 / 6) * (1 - Math.cos((Math.PI / 2) * Math.max(0, (t - 1 / 3) * 1.5)));

/** A level of the fluted surface: its height, how far its flutes are open there (the angle of a flute's round end), and whether that end looks up. */
interface Level {
  readonly y: number;
  readonly open: number;
  readonly end: number;
}

/** The shaft from `y0` to `y1`: a sweep up from its foot, the flutes, a plain neck and an astragal. It stands on the base, and the capital closes its top, whose radius it returns. */
function shaft(b: MeshBuilder, D: number, y0: number, y1: number): number {
  const H = y1 - y0;
  const r = (y: number): number => D * girth((y - y0) / H);
  const half = (PERIOD * (1 - FILLET)) / 2;
  const wide = (D / 2) * half;
  const [rise, start] = [0.075 * D, y0 + 0.095 * D];
  const [bead, neck] = [y1 - 0.07 * D, y1 - 0.135 * D];
  const top = r(neck);
  turn(b, [
    [[0.53 * D, y0, 1, 0], [0.508 * D, y0 + 0.6 * rise, 1, 0.25], [0.5 * D, start, 1, 0]],
    [[top, neck, 1, 0], [top, bead, 1, 0]],
    [[top, bead, 0.2, -1], ...torus(top, bead, y1, 0.036 * D, 3).slice(1, -1), [top, y1, 0, 1]],
  ], FLUTES);
  disc(b, 0.53 * D, y0, FLUTES, false);
  const levels: Level[] = [
    { y: start, open: 0, end: 1 }, { y: start + 0.42 * wide, open: 0.9, end: 1 }, { y: start + wide, open: Math.PI / 2, end: 0 }, { y: y0 + 0.56 * H, open: Math.PI / 2, end: 0 },
    // Their heads are cut nearly square (P2).
    { y: neck - 0.02 * D, open: Math.PI / 2, end: 0 }, { y: neck, open: 0, end: -1 },
  ];
  const strips: number[][][] = [];
  const flutes: number[][][] = [];
  for (const { y, open, end } of levels) {
    const e = Math.sin(open);
    const at = r(y);
    const [w, deep] = [at * half, at * half * DEPTH];
    const lean = -(r(y + 0.05) - r(y - 0.05)) / 0.1;
    // Flute and strip meet at an arris: both work its place out from the same numbers, so that not a hair opens between them.
    const arris = (k: number, side: -1 | 1): number => (k % FLUTES) * PERIOD + side * half * e;
    const ring = (a: number): number => b.vertex(at * Math.cos(a), y, -at * Math.sin(a), Math.cos(a), lean, -Math.sin(a), a, y);
    strips.push(Array.from({ length: FLUTES }, (_, k) => [ring(arris(k, 1)), ring(arris(k + 1, -1))]));
    flutes.push(Array.from({ length: FLUTES }, (_, k) => Array.from({ length: ACROSS + 1 }, (_c, i) => {
      const t = (Math.PI * i) / ACROSS;
      const c = k * PERIOD;
      const side = i === 0 ? -1 : i === ACROSS ? 1 : 0;
      const a = side === 0 ? c - half * e * Math.cos(t) : arris(k, side);
      const d = side === 0 ? deep * e * Math.sin(t) : 0;
      const [sideways, inward, lift] = [(Math.cos(t) * e) / w, (Math.sin(t) * e) / deep, (end * Math.cos(open)) / w];
      const [ox, oz, tx, tz] = [Math.cos(c), -Math.sin(c), -Math.sin(c), -Math.cos(c)];
      return b.vertex((at - d) * Math.cos(a), y, -(at - d) * Math.sin(a), ox * inward + tx * sideways, lift, oz * inward + tz * sideways, a, y);
    })));
  }
  for (let j = 0; j + 1 < levels.length; j++) {
    for (let k = 0; k < FLUTES; k++) {
      for (const rows of [strips, flutes]) {
        const [lower, upper] = [rows[j]?.[k] ?? [], rows[j + 1]?.[k] ?? []];
        for (let i = 0; i + 1 < lower.length; i++) {
          const [p = 0, q = 0, s = 0, t = 0] = [lower[i], lower[i + 1], upper[i + 1], upper[i]];
          // At its two tips a flute's points lie together.
          if (rows === flutes && j === 0) b.triangle(p, s, t);
          else if (rows === flutes && j + 2 === levels.length) b.triangle(p, q, s);
          else b.quad(p, q, s, t);
        }
      }
    }
  }
  return top;
}

/** The abacus's plan at `half` its width: sides hollowed toward the shaft between corners cut square to the diagonal. */
function abacusPlan(half: number, hollow: number, cut: number): V2[] {
  const side = [-1, -1 / 3, 1 / 3, 1].map((t): V2 => [(half - cut) * t, half - hollow * (1 - t * t)]);
  return [[1, 0], [0, -1], [-1, 0], [0, 1]].flatMap(([c = 0, s = 0]) => side.map(([x, z]): V2 => [x * c - z * s, x * s + z * c]));
}

/** A solid on that plan: `profile` gives each edge's (set-back, height) from the foot to the top. */
function abacus(b: MeshBuilder, half: number, hollow: number, cut: number, profile: readonly V2[]): void {
  const rings = profile.map(([d, y]) => abacusPlan(half - d, hollow, cut).map(([x, z]) => new THREE.Vector3(x, y, z)));
  const last = rings.length - 1;
  rings.forEach((ring, j) => {
    if (j === last) return;
    ring.forEach((p, k) => {
      const n = (k + 1) % ring.length;
      const [q, s, t] = [ring[n], rings[j + 1]?.[n], rings[j + 1]?.[k]];
      if (q !== undefined && s !== undefined && t !== undefined) b.polygon([p, q, s, t]);
    });
  });
  const [X, Z] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1)];
  const flat = (j: number): V2[] => (rings[j] ?? []).map(({ x, z }): V2 => [x, z]);
  b.planar(flat(last).map(([x, z]): V2 => [z, x]), [], new THREE.Vector3(0, profile[last]?.[1] ?? 0, 0), Z, X);
  b.planar(flat(0), [], new THREE.Vector3(0, profile[0]?.[1] ?? 0, 0), X, Z);
}

/** A volute for D = 1: its radius, how far its outer edge lies from the axis along X and Z alike, the angle its two faces turn from the sides', and half its thickness at that edge. */
const VOLUTE = { r: 0.195, edge: 0.585, turn: 0.54, rim: 0.03 } as const;

/**
 * A ridge that coils on a volute's face at z = 0, with an eye in its middle at the origin: out from under the abacus, clockwise over the outer edge and in to the
 * eye, or the other way round where `way` is −1. `turns` are its beginning and how far it winds.
 */
export function coil(b: MeshBuilder, r: number, way: 1 | -1, steps = 12, turns: V2 = [0.36, 1.75]): void {
  const turned = (loop: THREE.Vector3[]): THREE.Vector3[] => (way > 0 ? loop : loop.reverse());
  const rows = Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps;
    const a = (turns[0] - t * turns[1]) * 2 * Math.PI;
    const share = 0.9 - 0.66 * t ** 0.8;
    const w = r * (0.115 - 0.05 * t);
    const at = (d: number, z: number): THREE.Vector3 => new THREE.Vector3(way * (share * r + d) * Math.cos(a), (share * r + d) * Math.sin(a), z);
    return [at(-w, 0), at(0.25 * w, 1.25 * w), at(w, 0)];
  });
  for (const i of [0, 1]) b.grid(rows.map((row) => row.slice(i, i + 2)), { flip: way > 0 });
  b.polygon(turned([...(rows[0] ?? [])]));
  b.polygon(turned([...(rows.at(-1) ?? [])].reverse()));
  const eye = arc(0, 0, 0.2 * r, 0.2 * r, 0, 2 * Math.PI, 6).slice(0, -1).map(([x, y]) => new THREE.Vector3(x, y, 0));
  const tip = new THREE.Vector3(0, 0, 0.2 * r);
  eye.forEach((p, k) => { b.polygon([p, eye[(k + 1) % eye.length] ?? p, tip]); });
}

/** The volute at the corner toward (+X, +Z), its eye at y = 0: a drum for each of the two faces, which lean apart from a common outer edge, each with its coil. */
function volute(b: MeshBuilder, D: number): void {
  const [r, half, edge] = [VOLUTE.r * D, VOLUTE.rim * D, VOLUTE.edge * D];
  const [c, s] = [Math.cos(VOLUTE.turn), Math.sin(VOLUTE.turn)];
  // Seen from the front (+Z) the volute lies on the right, from the side (+X) on the left.
  for (const [way, right] of [[1, new THREE.Vector3(c, 0, s)], [-1, new THREE.Vector3(-s, 0, -c)]] as const) {
    const mark = b.vertexCount;
    plate(b, arc(0, 0, r, r, 0, 2 * Math.PI, 14).slice(0, -1), [], -2 * half, 0);
    coil(b, r, way);
    const up = new THREE.Vector3(0, 1, 0);
    const off = right.clone().cross(up);
    const eye = new THREE.Vector3(edge, 0, edge).addScaledVector(right, -way * r).addScaledVector(off, half);
    b.transform(mark, new THREE.Matrix4().makeBasis(right, up, off).setPosition(eye));
  }
}

/** The capital, `high` from the astragal's top at `y0`, where the shaft's radius is `rt`. */
function capital(b: MeshBuilder, D: number, y0: number, high: number, rt: number): void {
  const swell = 0.1 * D;
  const deep = 0.13 * D;
  turn(b, [[[rt, y0, 1, -0.3], [rt + 0.72 * swell, y0 + 0.36 * deep, 1, -0.75], [rt + swell, y0 + deep, 1, 0]]], FLUTES);
  disc(b, rt + swell, y0 + deep, FLUTES, true);
  const top = y0 + high;
  abacus(b, 0.53 * D, 0.1 * D, 0.05 * D, [[0.06 * D, y0 + 0.09 * D], [0.03 * D, top - 0.13 * D]]);
  abacus(b, 0.615 * D, 0.1 * D, 0.045 * D, [[0.07 * D, top - 0.135 * D], [0.022 * D, top - 0.085 * D], [0, top - 0.075 * D], [0, top]]);
  const corner = part((c) => {
    volute(c, D);
    c.transform(0, new THREE.Matrix4().makeTranslation(0, top - 0.275 * D, 0));
    // The echinus's eggs that the volutes leave to be seen, and the flower in the middle of the abacus's side.
    for (const k of [-1, 0, 1]) lump(c, k * 0.125 * D, y0 + 0.075 * D, rt + swell * (0.62 - 0.32 * k * k), 0.05 * D, 0.07 * D, 0.055 * D, 6);
    lump(c, 0, top - 0.072 * D, 0.49 * D, 0.07 * D, 0.065 * D, 0.07 * D, 8);
  });
  for (let q = 0; q < 4; q++) b.append(corner, new THREE.Matrix4().makeRotationY((q * Math.PI) / 2));
}

/** A column `diameter` through at its foot and `height` high from the floor to the abacus's top. */
export function hallColumn(diameter: number, height: number): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const foot = BASE * diameter;
  const high = 0.49 * diameter;
  base(b, diameter);
  capital(b, diameter, height - high, high, shaft(b, diameter, foot, height - high));
  return b.build();
}
