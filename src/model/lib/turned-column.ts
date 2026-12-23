/**
 * The Attic base and the fluted shaft of a column that visitors stand beside, turned as one surface with no gap or lap between the parts. Its normals come from
 * the curves it is cut from, not from its facets, so the steps show in no shading, and each flute ends in a round niche cut in one surface with the plain bands
 * at the shaft's foot and neck. Its sizes are those of ./column.ts's base and ./shaft.ts's shaft. A capital closes it: ./ionic-column.ts, and
 * src/model/hunt/stair-column.ts. Units metres; the plinth stands on y = 0, its sides facing ±X and ±Z.
 */
import * as THREE from 'three';

import type { MeshBuilder, V2 } from './builder.js';
import { BASE_HEIGHT, PLINTH_WIDTH } from './column.js';
import { shaftEnds, shaftRadius, type ShaftSpec } from './shaft.js';

export const FLUTES = 24;
const PERIOD = (Math.PI * 2) / FLUTES;
/** The fillets' share of the shaft's circumference, and a flute's depth in half widths. */
const FILLET = 0.23;
const DEPTH = 0.94;

/** How finely a column is cut. */
export interface Cut {
  /** Steps round the base and the shaft's foot: as many as the flutes, or twice as many. */
  readonly round: 24 | 48;
  /** Steps of the outlines of a torus, the scotia, the sweep into the shaft and the astragal. */
  readonly torus: number;
  readonly scotia: number;
  readonly sweep: number;
  readonly astragal: number;
  /** Steps across a flute, and along its round ends at the foot and at the neck. */
  readonly across: number;
  readonly ends: readonly [foot: number, neck: number];
}

/** A point of a turned outline: radius, height, and the way the surface faces there, out and up. */
export type Turn = readonly [r: number, y: number, out: number, up: number];

/**
 * Turns an outline about the Y axis in runs. Points of one run share their normals, so a bend inside a run shades round and a bend between runs stays
 * sharp. A run goes as a lathe's profile does: the solid on its left.
 */
export function turn(b: MeshBuilder, runs: readonly (readonly Turn[])[], steps: number): void {
  for (const run of runs) {
    const rows = run.map(([r, y, out, up]) => Array.from({ length: steps }, (_, k) => {
      const a = (k / steps) * Math.PI * 2;
      return b.vertex(r * Math.cos(a), y, -r * Math.sin(a), out * Math.cos(a), up, -out * Math.sin(a), k / steps, y);
    }));
    for (let j = 0; j + 1 < rows.length; j++) {
      const lower = rows[j] ?? [];
      const upper = rows[j + 1] ?? [];
      for (let k = 0; k < steps; k++) {
        const n = (k + 1) % steps;
        b.quad(lower[k] ?? 0, lower[n] ?? 0, upper[n] ?? 0, upper[k] ?? 0);
      }
    }
  }
}

/** A flat round face at height `y`, looking up or down. */
export function disc(b: MeshBuilder, r: number, y: number, steps: number, up: boolean): void {
  const ring = Array.from({ length: steps }, (_, k) => {
    const a = (k / steps) * Math.PI * 2;
    return new THREE.Vector3(r * Math.cos(a), y, -r * Math.sin(a));
  });
  b.polygon(up ? ring : ring.reverse());
}

/** A torus's outline from y0 up to y1, `bulge` out from radius `r`. */
function torus(r: number, y0: number, y1: number, bulge: number, steps: number): Turn[] {
  const h = (y1 - y0) / 2;
  return Array.from({ length: steps + 1 }, (_, k): Turn => {
    const t = Math.PI * (k / steps - 0.5);
    return [r + bulge * Math.cos(t), y0 + h + h * Math.sin(t), Math.cos(t) / bulge, Math.sin(t) / h];
  });
}

/** A scotia's outline: a half ellipse hollowed `depth` into the line between two points. */
function scotia([r0, y0]: V2, [r1, y1]: V2, depth: number, steps: number): Turn[] {
  const length = Math.hypot(r1 - r0, y1 - y0);
  const [ox, oy] = [(y1 - y0) / length, (r0 - r1) / length];
  return Array.from({ length: steps + 1 }, (_, k): Turn => {
    const t = (Math.PI * k) / steps;
    const along = (1 - Math.cos(t)) / 2;
    const [dr, dy] = [((r1 - r0) * Math.sin(t)) / 2 - ox * depth * Math.cos(t), ((y1 - y0) * Math.sin(t)) / 2 - oy * depth * Math.cos(t)];
    return [r0 + (r1 - r0) * along - ox * depth * Math.sin(t), y0 + (y1 - y0) * along - oy * depth * Math.sin(t), dy, -dr];
  });
}

/**
 * The Attic base for D = 1: `atticBaseProfile` of ./column.ts with a fillet over the scotia too, up to the shaft's foot at radius `foot`. The tori's ends lie
 * on the fillets they meet.
 */
function baseInto(b: MeshBuilder, D: number, foot: number, cut: Cut): void {
  const half = (PLINTH_WIDTH / 2) * D;
  b.box([-half, 0, -half], [half, D / 6, half]);
  const lower = 0.2917;
  const runs: Turn[][] = [
    [...torus(0.69, 1 / 6, lower, 0.06, cut.torus).slice(0, -1), [0.66, lower, 0, 1]],
    [[0.66, lower, 1, 0], [0.66, 0.3125, 1, 0]],
    scotia([0.66, 0.3125], [0.64, 0.4], 0.043, cut.scotia),
    [[0.64, 0.4, 1, 0], [0.64, 0.4167, 1, 0]],
    [[0.64, 0.4167, 0.4, -1], ...torus(0.61, 0.4167, 0.5, 0.05, cut.torus).slice(Math.floor(cut.torus / 2), -1), [0.61, 0.5, 0, 1], [foot / D, 0.5, 0, 1]],
  ];
  turn(b, runs.map((run) => run.map(([r, y, out, up]): Turn => [r * D, y * D, out, up])), cut.round);
  disc(b, 0.69 * D, D / 6, cut.round, false);
}

/** A level of the shaft: its height, radius, how it leans out per metre up, and how far its flutes are cut: the angle of the flute's round end, 0 to π/2. */
interface Level {
  readonly y: number;
  readonly r: number;
  /** The surface's normal between the flutes, out and up. */
  readonly out: number;
  readonly up: number;
  readonly cut: number;
  /** +1 in a flute's lower end, −1 in its upper end: which way the niche's floor looks. */
  readonly end: number;
  /** Points between two flutes: 2 near the foot, so the plain band is as round as the base, 1 higher up. */
  readonly fine: boolean;
}

/** Where the shaft is given a ring between its foot and its neck, as a share of its height: it is straight for a third and then draws in (./shaft.ts). */
const MIDDLE = 0.52;

/** The shaft's levels where the flutes are, from the plain band under them to the one over them. */
function levels(spec: ShaftSpec, cut: Cut): Level[] {
  const D = spec.diameter;
  const H = spec.height;
  const ends = shaftEnds(spec);
  const width = (D / 2) * PERIOD * (1 - FILLET) * 0.5;
  const start = ends.foot + 0.035 * D;
  const stop = H - ends.astragal - ends.neck - 0.035 * D;
  const level = (y: number, open: number, end: number, fine: boolean): Level => {
    const lean = (shaftRadius(spec, y + 0.01) - shaftRadius(spec, y - 0.01)) / 0.02;
    return { y, r: shaftRadius(spec, y), out: 1, up: -lean, cut: open, end, fine };
  };
  const quarter = (k: number, n: number): number => (Math.PI / 2) * (k / n);
  const [foot, neck] = cut.ends;
  const out: Level[] = [];
  for (let k = 0; k <= foot; k++) out.push(level(start + width * (1 - Math.cos(quarter(k, foot))), quarter(k, foot), 1, cut.round > FLUTES));
  out.push(level(H * MIDDLE, Math.PI / 2, 0, false));
  for (let k = neck; k >= 0; k--) out.push(level(stop - width * (1 - Math.cos(quarter(k, neck))), quarter(k, neck), -1, false));
  return out;
}

/** How far the shaft's foot fillet stands out from the shaft, in diameters. */
const FOOT_FLARE = 0.055;

/** The shaft from the base's top at `y0`, open at both ends: the base runs into its foot, and the capital out of its astragal. */
function shaftInto(b: MeshBuilder, spec: ShaftSpec, y0: number, cut: Cut): void {
  const D = spec.diameter;
  const H = spec.height;
  const ends = shaftEnds(spec);
  const halfAngle = (PERIOD * (1 - FILLET)) / 2;
  const list = levels(spec, cut);
  const bottom = list[0];
  const top = list.at(-1);
  if (bottom === undefined || top === undefined) return;

  // The foot: a fillet on the base, and the sweep (apophyge) that carries it up into the shaft.
  const r0 = D / 2;
  const flare = FOOT_FLARE * D;
  const rise = ends.foot - 0.02 * D;
  const sweepUp = Array.from({ length: cut.sweep + 1 }, (_, k): Turn => {
    const t = (Math.PI / 2) * (k / cut.sweep);
    return [r0 + flare * (1 - Math.sin(t)), y0 + 0.02 * D + rise * (1 - Math.cos(t)), rise * Math.sin(t), flare * Math.cos(t)];
  });
  turn(b, [[[r0 + flare, y0, 1, 0], [r0 + flare, y0 + 0.02 * D, 1, 0]], [...sweepUp, [bottom.r, y0 + bottom.y, 1, 0]]], cut.round);

  // The neck: a plain band, a fillet's underside and the astragal, as round as the flutes are many.
  const yA = H - ends.astragal - ends.neck;
  const rT = shaftRadius(spec, H);
  const lip = rT + 0.014 * D;
  turn(b, [
    [[top.r, y0 + top.y, 1, top.up], [rT, y0 + yA, 1, 0]],
    [[rT, y0 + yA, 0, -1], [lip, y0 + yA, 0.4, -1]],
    [[lip, y0 + yA, 1, 0], ...torus(lip, y0 + yA + ends.neck, y0 + H, 0.038 * D, cut.astragal).slice(1, -1), [rT, y0 + H, 0, 1]],
  ], FLUTES);

  // Between them the fluted surface, level by level: the plain strips between the flutes, and the flutes themselves, each with its own points along the
  // arris they share. Flute k is centred on k periods from +X, so one faces each of ±X and ±Z.
  const strips: number[][][] = [];
  const flutes: number[][][] = [];
  const across = cut.across;
  for (const { y, r, out, up, cut: open, end, fine } of list) {
    const e = Math.sin(open);
    const half = halfAngle * e;
    const width = r * halfAngle;
    const depth = width * DEPTH;
    const strip: number[][] = [];
    const flute: number[][] = [];
    // Flute and strip meet at an arris: both work its place out from the same numbers, so that not a hair opens between them.
    const arris = (k: number, side: -1 | 1): number => (k % FLUTES) * PERIOD + side * half;
    for (let k = 0; k < FLUTES; k++) {
      const c = k * PERIOD;
      const ring = (a: number): number => b.vertex(r * Math.cos(a), y0 + y, -r * Math.sin(a), out * Math.cos(a), up, -out * Math.sin(a), a, y);
      strip.push(fine ? [ring(arris(k, 1)), ring(c + PERIOD / 2), ring(arris(k + 1, -1))] : [ring(arris(k, 1)), ring(arris(k + 1, -1))]);
      const row: number[] = [];
      for (let i = 0; i <= across; i++) {
        const t = (Math.PI * i) / across;
        const edge = i === 0 ? -1 : i === across ? 1 : 0;
        const a = edge === 0 ? c - half * Math.cos(t) : arris(k, edge);
        const d = edge === 0 ? depth * e * Math.sin(t) : 0;
        // The niche is a half ellipsoid about the middle of the flute's round end; along the flute it is a half cylinder.
        const sideways = (Math.cos(t) * e) / width;
        const inward = (Math.sin(t) * e) / depth;
        const lift = (end * Math.cos(open)) / width;
        const [ox, oz] = [Math.cos(c), -Math.sin(c)];
        const [tx, tz] = [-Math.sin(c), -Math.cos(c)];
        row.push(b.vertex((r - d) * Math.cos(a), y0 + y, -(r - d) * Math.sin(a), ox * inward + tx * sideways, lift, oz * inward + tz * sideways, a, y));
      }
      flute.push(row);
    }
    strips.push(strip);
    flutes.push(flute);
  }
  const join = (lower: readonly number[], upper: readonly number[]): void => {
    if (lower.length === upper.length) {
      for (let i = 0; i + 1 < lower.length; i++) b.quad(lower[i] ?? 0, lower[i + 1] ?? 0, upper[i + 1] ?? 0, upper[i] ?? 0);
      return;
    }
    const [p = 0, m = 0, q = 0] = lower;
    const [s = 0, t = 0] = upper;
    b.triangle(p, m, s);
    b.triangle(m, t, s);
    b.triangle(m, q, t);
  };
  for (let j = 0; j + 1 < list.length; j++) {
    for (let k = 0; k < FLUTES; k++) {
      join(strips[j]?.[k] ?? [], strips[j + 1]?.[k] ?? []);
      const lower = flutes[j]?.[k] ?? [];
      const upper = flutes[j + 1]?.[k] ?? [];
      for (let i = 0; i < across; i++) {
        const [p = 0, q = 0, s = 0, t = 0] = [lower[i], lower[i + 1], upper[i + 1], upper[i]];
        // At its tips a flute's points lie together.
        if (j === 0) b.triangle(p, s, t);
        else if (j + 2 === list.length) b.triangle(p, q, s);
        else b.quad(p, q, s, t);
      }
    }
  }
}

/**
 * Base and shaft of a column of lower diameter `spec.diameter`, the shaft `spec.height` high on a base half a diameter high. The surface is open at the top,
 * where its edge is a ring of `FLUTES` steps at the shaft's upper radius: the capital starts there.
 */
export function turnedColumnInto(b: MeshBuilder, spec: ShaftSpec, cut: Cut): void {
  baseInto(b, spec.diameter, (0.5 + FOOT_FLARE) * spec.diameter, cut);
  shaftInto(b, spec, BASE_HEIGHT * spec.diameter, cut);
}
