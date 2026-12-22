/** The seven outlets in Engelhard Court. Metres, seconds, cubic metres.
 * Gravity acts from the lip to the impact. Discrete packets account for
 * the entire discharge, including the part shown as an unbroken thread.
 * See docs/research/pool-figures.md for the observations and estimates. */
import { Vector3 } from 'three';

import { DUCK_SPOUTS } from '../collection/sculpture/duck-mount.js';
import { FROG_SPOUTS } from '../collection/sculpture/frog.js';
import type { V3 } from '../collection/sculpture/vec.js';
import { COURT_WATER, DUCK_BASE, FROG_BASE, FROG_CENTRE } from './plan.js';

export const GRAVITY = 9.80665;
export const FLOW_SEED = 700;
export const POOL_START = 7.25;

export interface Jet {
  readonly id: number;
  readonly seed: number;
  readonly source: Vector3;
  readonly velocity: Vector3;
  readonly speed: number;
  readonly radius: number;
  readonly discharge: number;
  readonly flight: number;
  readonly landing: Vector3;
  readonly breakup: number;
  readonly period: number;
}

/** Repeatable for earlier emissions too. No dependence on display cadence. */
export function sample(seed: number, parcel: number): number {
  let x = Math.imul(seed ^ 0x6c8e9cf5, 0x9e3779b9) ^ Math.imul(parcel, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

function throwTo(source: Vector3, velocity: Vector3, t: number, out: Vector3): Vector3 {
  out.copy(source).addScaledVector(velocity, t);
  out.y -= .5 * GRAVITY * t * t;
  return out;
}

function outlet(base: typeof DUCK_BASE | typeof FROG_BASE, mouth: V3, bearing: number,
  rise: number, radius: number, pressure: number, seed: number): Jet {
  const [dx, dz] = base.id === FROG_BASE.id ? FROG_CENTRE : [0, 0];
  const x = mouth[0] + dx, y = mouth[1], z = mouth[2] + dz;
  const s = Math.sin(base.facing), c = Math.cos(base.facing);
  const source = new Vector3(base.x + c * x + s * z, base.floor + base.plinth + y, base.z - s * x + c * z);
  const a = base.facing + bearing * Math.PI / 180;
  // All seven openings were cut and tested on a two-to-one incline.
  // Treat pressure as a ratio of heads, so speed scales with its square root.
  const vy = Math.sqrt(2 * GRAVITY * rise * pressure);
  const velocity = new Vector3(.5 * vy * Math.sin(a), vy, .5 * vy * Math.cos(a));
  const speed = velocity.length();
  const flight = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * (source.y - COURT_WATER))) / GRAVITY;
  const landing = throwTo(source, velocity, flight, new Vector3());
  const discharge = Math.PI * radius * radius * speed;
  // Drops collect about nine radii of the original column. Capillary
  // breakup starts shortly before the crest for the smaller outlets.
  const period = 9.02 * radius / speed;
  const breakup = Math.min(.62 * flight, (.14 + .023 * sample(seed, 83)) * (radius / .003) ** 1.5);
  return { id: base.id, seed, source, velocity, radius, speed, discharge, flight, landing, breakup, period };
}

/** A steady setting. The three lower birds and the frogs have slightly
 * different heads. The upper duck, outside the court photo, has less rise. */
export function makeJets(pressure = 1, seed = FLOW_SEED): readonly Jet[] {
  if (!Number.isFinite(pressure) || pressure < 0 || pressure > 1.25) throw new RangeError('Expected a head ratio from zero to 1.25');
  if (pressure === 0) return [];
  return [
    ...FROG_SPOUTS.map((p, i) => outlet(FROG_BASE, p, [0, 120, -120][i] ?? 0, [.171, .164, .178][i] ?? .17,
      .00292, pressure, seed + i)),
    ...DUCK_SPOUTS.map((p, i) => outlet(DUCK_BASE, p, [60, -60, 180, 61][i] ?? 0, [.157, .169, .153, .135][i] ?? .16,
      i === 3 ? .00381 : .00278, pressure, seed + 3 + i)),
  ];
}

export function pointAt(jet: Jet, t: number, out = new Vector3()): Vector3 {
  return throwTo(jet.source, jet.velocity, t, out);
}

export function velocityAt(jet: Jet, t: number, out = new Vector3()): Vector3 {
  out.copy(jet.velocity);
  out.y -= GRAVITY * t;
  return out;
}

/** Conservation of volume through a section perpendicular to the flow. */
export function radiusAt(jet: Jet, t: number): number {
  const v = jet.velocity;
  const speed = Math.hypot(v.x, v.y - GRAVITY * t, v.z);
  return jet.radius * Math.sqrt(jet.speed / speed);
}

/** A neck leaves a large bead and a much smaller satellite. Divide the
 * original interval, never add volume for the second drop. Randomise
 * which goes first so the spacing pattern cannot lock to the camera. */
export function released(jet: Jet, i: number): number {
  const k = Math.floor(i / 2);
  const a = k + .87 * (sample(jet.seed, k) - .5);
  if (i % 2 === 0) return a * jet.period;
  const b = k + 1 + .87 * (sample(jet.seed, k + 1) - .5);
  const satellite = .008 + .398 * sample(jet.seed + 16, k) ** 2;
  const fraction = sample(jet.seed + 36, k) < .5 ? satellite : 1 - satellite;
  return (a + (b - a) * fraction) * jet.period;
}

export interface Parcel {
  readonly time: number;
  readonly radius: number;
  readonly dx: number;
  readonly dz: number;
  readonly phase: number;
}

export function packet(jet: Jet, i: number): Parcel {
  const a = released(jet, i), b = released(jet, i + 1);
  const radius = Math.cbrt(.75 * jet.discharge * (b - a) / Math.PI);
  // Lateral spread once the neck breaks. No vertical impulse, so both
  // the primary fall time and the airborne mass remain known.
  const angle = Math.PI * 2 * sample(jet.seed + 47, i);
  const drift = (.046 + .026 * Math.max(0, 1 - radius / (.0018 + jet.radius))) * sample(jet.seed + 91, i);
  return { time: (a + b) * .5, radius, dx: Math.sin(angle) * drift, dz: Math.cos(angle) * drift, phase: angle };
}

export function parcelAt(jet: Jet, parcel: Parcel, age: number, out = new Vector3()): Vector3 {
  const free = Math.max(0, age - jet.breakup);
  pointAt(jet, age, out);
  out.x += free * parcel.dx;
  out.z += free * parcel.dz;
  return out;
}

/** A splash starts at the actual strike. The water lost to spray is
 * small. Use a fraction of the normal speed for the secondary flight. */
export function rebound(jet: Jet, drop: Parcel, t: number, out: Vector3): Vector3 {
  parcelAt(jet, drop, jet.flight, out);
  const up = (GRAVITY * jet.flight - jet.velocity.y) * (.146 + .101 * Math.sin(drop.phase * 4));
  const spread = .25 + .17 * Math.cos(drop.phase * 6);
  out.x += t * (Math.cos(drop.phase * 3) * spread + jet.velocity.x * .19);
  out.y += t * (up - .5 * GRAVITY * t);
  out.z += t * (Math.sin(drop.phase * 3) * spread + jet.velocity.z * .19);
  return out;
}
