/**
 * The shade people throw on themselves: the head's on the neck, an arm's on the chest, a hat's on the face. A shadow map of a whole plaza is too coarse for any of it,
 * so the shader is told each person as rods with round ends and a hat's brim, and a place that the sun reaches looks past them toward it.
 * Sizes are half the thickness of the two figures (../body/form.ts), measured, and clothes over them by eye.
 */
import { SCREEN_Z } from '../../model/hunt/dims.js';
import { F } from '../sim/person.js';
import type { Person } from '../sim/person.js';
import { headFrame } from '../body/head.js';
import { FACES } from '../cast/faces.js';
import type { Guise } from '../cast/guise.js';
import { B, RIGHT_ARM, RIGHT_LEG, bound } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import type { Rig } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';
import { glsl } from './glsl.js';

const RODS = 14;
/** Texels: two for each rod, one end and its thickness in each, and two for the brim: its middle and reach, and the way it faces. */
export const SHADE = RODS * 2 + 2;

/** How thick one person is, clothes and all, in metres. */
export interface Girths {
  readonly trunk: number;
  readonly upper: number;
  readonly fore: number;
  readonly wrist: number;
  readonly thigh: number;
  readonly knee: number;
  readonly shin: number;
  readonly ankle: number;
  /** A hat's brim: its middle from the joint of the head, its reach, and how far it rises toward the front. */
  readonly brim?: { readonly at: V3; readonly reach: number; readonly rise: number };
}

/** Millimetres from between the pupils: how high and how far ahead the middle of a brim is, its reach and its rise (../wear/hats.ts). A cap's visor is a disc whose hind half is in the cap. */
const BRIMS: Readonly<Record<string, readonly [up: number, ahead: number, reach: number, rise: number]>> = { cap: [42, 81, 80, -0.05], bucket: [8, -20, 155, 0.11], sun: [15, -20, 203, 0.12] };

export function girthsOf(g: Guise): Girths {
  const { body } = figureOf(FACES[g.face].figure), man = body.figure.name === 'man', k = man ? 1 : 0.9, { size, limb } = g.build;
  const wears = (what: RegExp): boolean => g.parts.some((p) => what.test(p));
  const thick = wears(/^top\.(sweat|hoodie|knit|jacket|trench)/), shirt = wears(/^top\.shirt/), sleeve = thick ? 0.018 : shirt ? 0.011 : 0.002;
  const skirt = wears(/^bottom\.(skirt|pleated)|^top\.(dress|trench)/), wide = wears(/^bottom\.wide/), trousers = wears(/^bottom\.(jeans|chinos)/);
  const r = (bare: number, cloth: number): number => (bare * k * limb + cloth) * size;
  const hat = g.parts.find((p) => p.startsWith('hat.'))?.split('.')[1] ?? '', brim = BRIMS[hat];
  const { eyes, scale } = headFrame(body), joint = bound(body.figure).p[B.head] ?? [0, 0, 0], mm = scale / 1000, h = size * g.build.head;
  // A visor reaches forward. The broad circular brims take a radius midway between the two axes.
  const [across, ahead] = g.build.skull ?? [1, 1], reach = hat === 'cap' ? ahead : (across + ahead) * 0.5;
  return {
    trunk: (thick ? 0.028 : shirt ? 0.018 : 0.01) * size,
    upper: r(0.05, sleeve), fore: r(0.042, sleeve), wrist: r(0.028, thick ? 0.012 : 0),
    thigh: r(0.092, skirt ? 0.03 : wide ? 0.014 : 0.006), knee: r(0.06, wide ? 0.03 : 0.007),
    shin: r(0.052, wide ? 0.035 : trousers ? 0.012 : 0), ankle: r(0.037, wide ? 0.05 : trousers ? 0.024 : 0.004),
    ...(brim === undefined ? {} : { brim: { at: [0, (eyes[1] + brim[0] * mm - joint[1]) * h, (eyes[2] + brim[1] * mm - joint[2]) * h * ahead] as const, reach: brim[2] * mm * h * reach, rise: brim[3] / ahead } }),
  };
}

type Neighbour = Pick<Person, 'was' | 'now' | 'radius' | 'height'>;

// Same eye level as Person.eye, at each end of the last step.
function eye(q: Neighbour, v: Float64Array): number {
  const y = v[F.y] ?? 0, sit = v[F.sit] ?? 0;
  const up = q.height * (0.935 - 0.29 * (v[F.low] ?? 0));
  return (y + up) * (1 - sit) + ((v[F.seat] ?? 0) + 0.43 * q.height) * sit;
}

/** Side light in the hall. Estimate each neighbour's apparent half width
 * from the shoulder radius, favouring people tall enough to shade the eyes.
 * Keep the sum and the horizontal direction it comes from. The distance
 * taper avoids a jump as people pass, including at the edge of the picture.
 */
export function writeNeighbours(people: readonly Neighbour[], p: Neighbour, share: number, out: Float32Array, at: number): void {
  const last = 1 - share;
  const x = last * (p.was[F.x] ?? 0) + share * (p.now[F.x] ?? 0);
  const z = last * (p.was[F.z] ?? 0) + share * (p.now[F.z] ?? 0);
  let sum = 0, dx = 0, dz = 0;
  if (z < 0) {
    const height = last * eye(p, p.was) + share * eye(p, p.now);
    for (let i = 0; i < people.length; i++) {
      const q = people[i];
      if (!q || q === p) continue;
      const a = last * (q.was[F.x] ?? 0) + share * (q.now[F.x] ?? 0) - x;
      if (Math.abs(a) >= 3) continue;
      const b = last * (q.was[F.z] ?? 0) + share * (q.now[F.z] ?? 0) - z;
      const d2 = a * a + b * b;
      if (d2 >= 9) continue;
      const d = Math.sqrt(Math.max(0.16, d2));
      const shade = q.radius / d * (1 - d2 / 9) ** 2 * Math.max(0.25, Math.min(1.4, 1 + (last * eye(q, q.was) + share * eye(q, q.now) - height) / d));
      sum += shade;
      dx += shade * a / d;
      dz += shade * b / d;
    }
  }
  out[at] = sum;
  out[at + 1] = dx;
  out[at + 2] = dz;
  // Cross the entrance over two metres, even if one arm is already inside.
  const t = Math.min(1, Math.max(0, (SCREEN_Z - z + 1) * 0.5));
  out[at + 3] = t * t * (3 - 2 * t);
}

const end: [number, number, number] = [0, 0, 0];

/** Writes `SHADE` texels for someone who has just been posed (../rig/skin.ts). */
export function writeShade(rig: Rig, { build }: Guise, g: Girths, out: Float32Array, at: number): void {
  const { p, q } = rig, { size, wide, deep } = build, man = rig.figure.name === 'man', h = (man ? 1 : 0.94) * size * build.head;
  let o = at;
  /** The end of a rod: a place seen from a joint. */
  const put = (joint: number, x: number, y: number, z: number, thick: number): void => {
    from(p, q, joint, x, y, z);
    out[o] = end[0];
    out[o + 1] = end[1];
    out[o + 2] = end[2];
    out[o + 3] = thick;
    o += 4;
  };
  const depth = h * (build.skull?.[1] ?? 1), radius = 0.5 * (h * (build.skull?.[0] ?? 1) + depth);
  put(B.head, 0, 0.098 * h, 0.004 * depth, 0.088 * radius);
  // The lower end is the chin: a place under its middle is the head's dark side.
  put(B.head, 0, -0.018 * h, 0.055 * depth, 0.044 * radius);
  put(B.head, 0, -0.02 * h, 0.004 * depth, 0.05 * radius);
  put(B.neck, 0, 0, 0.01 * h, 0.054 * h);
  const across = man ? [0.066, 0.062] as const : [0.07, 0.05] as const, stout = (0.5 * (wide + deep)) * size;
  for (const s of [1, -1]) {
    put(B.hips, s * across[0] * wide * size, -0.05 * size, -0.02 * size, (man ? 0.11 : 0.105) * stout + g.trunk);
    put(B.spine2, s * across[1] * wide * size, (man ? 0.07 : 0.04) * size, 0.018 * size, (man ? 0.113 : 0.1) * stout + g.trunk);
  }
  for (const k of [0, RIGHT_ARM]) {
    put(B.arm + k, 0, 0, 0, g.upper);
    put(B.forearm + k, 0, 0, 0, g.fore);
    put(B.forearm + k, 0, 0, 0, g.fore);
    put(B.hand + k, 0, 0, 0, g.wrist);
    put(B.hand + k, 0, 0, 0, 0.03 * size);
    put(B.hand + k, (k === 0 ? 0.115 : -0.115) * size, -0.01 * size, 0.01 * size, 0.026 * size);
  }
  for (const k of [0, RIGHT_LEG]) {
    put(B.thigh + k, 0, 0, 0, g.thigh);
    put(B.shin + k, 0, 0, 0, g.knee);
    put(B.shin + k, 0, 0, 0, g.shin);
    put(B.foot + k, 0, 0, 0, g.ankle);
  }
  const { brim } = g;
  put(B.head, 0, brim?.at[1] ?? 0, brim?.at[2] ?? 0, brim?.reach ?? 0);
  put(B.head, 0, 1, -(brim?.rise ?? 0), 0);
  // The last is a direction and not a place.
  for (const c of [0, 1, 2]) out[o - 4 + c] = (out[o - 4 + c] ?? 0) - (p[B.head * 3 + c] ?? 0);
}

/** Where a place in a joint's own axes is in the world. */
function from(p: Float32Array, q: Float32Array, j: number, x: number, y: number, z: number): void {
  // Most of the rods start or end at a joint, where a turn changes nothing.
  if (x === 0 && y === 0 && z === 0) {
    end[0] = p[j * 3] ?? 0;
    end[1] = p[j * 3 + 1] ?? 0;
    end[2] = p[j * 3 + 2] ?? 0;
    return;
  }
  const i = j * 4, qx = q[i] ?? 0, qy = q[i + 1] ?? 0, qz = q[i + 2] ?? 0, w = q[i + 3] ?? 1;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  end[0] = (p[j * 3] ?? 0) + x + w * tx + qy * tz - qz * ty;
  end[1] = (p[j * 3 + 1] ?? 0) + y + w * ty + qz * tx - qx * tz;
  end[2] = (p[j * 3 + 2] ?? 0) + z + w * tz + qx * ty - qy * tx;
}

/**
 * For the fragment shader: how much of the sun a person's own rods leave at a place, and how much of the light from all round they do.
 * `first`: the texel of the first rod in a person's row of `uBones`.
 */
export const shadeShader = (first: number): string => glsl`
uniform highp sampler2D uBones;
// p: the place; l: the way to the sun; skull: this is skin or hair; worn: it is the hat itself.
float sunLeft(vec3 p, vec3 l, int person, bool skull, bool worn) {
  float left = 1.;
  for (int i = 0; i < ${RODS}; i++) {
    vec4 a = texelFetch(uBones, ivec2(${first} + i * 2, person), 0), b = texelFetch(uBones, ivec2(${first + 1} + i * 2, person), 0);
    vec3 along = b.xyz - a.xyz, from = p - a.xyz;
    float long2 = max(dot(along, along), 1e-6), lean = dot(along, l), up = dot(along, from), before = dot(l, from);
    float near = clamp(up / long2, 0., 1.);
    vec3 off = from - near * along;
    // How far outside the rod the place is: what lies on a rod or in it is not shaded by it.
    float outside = length(off) - mix(a.w, b.w, near);
    // A head turns from the sun as a whole, whatever its lips and lids do: only so do they stay dark on the side away from it.
    if (i == 0 && skull) left *= mix(smoothstep(-.08, .2, dot(normalize(off), l)), 1., smoothstep(.02, .05, outside));
    float s = clamp((up - before * lean) / max(long2 - lean * lean, 1e-6), 0., 1.), t = s * lean - before;
    if (t <= 0.) continue;
    float r = mix(a.w, b.w, s), soft = .006 + .02 * t;
    left *= 1. - (1. - smoothstep(r - soft, r + soft, length(from + t * l - s * along))) * smoothstep(0., .02, outside);
  }
  vec4 brim = texelFetch(uBones, ivec2(${first + RODS * 2}, person), 0);
  if (brim.w > 0. && !worn) {
    vec3 n = normalize(texelFetch(uBones, ivec2(${first + RODS * 2 + 1}, person), 0).xyz), to = brim.xyz - p;
    float over = dot(to, n), t = over / dot(l, n);
    if (over > 0. && t > 0.) left *= 1. - (1. - smoothstep(brim.w - .006, brim.w + .006, length(t * l - to))) * smoothstep(.002, .012, over);
  }
  return left;
}
// Limbs move, so what they, the head and the trunk keep from each other cannot be drawn on a sheet. A long round body r thick hides r / d of the light that falls on what faces it from d away, and less past its ends.
float airLeft(vec3 p, vec3 n, int person) {
  float left = 1.;
  for (int i = 0; i < ${RODS}; i++) {
    vec4 a = texelFetch(uBones, ivec2(${first} + i * 2, person), 0), b = texelFetch(uBones, ivec2(${first + 1} + i * 2, person), 0);
    vec3 along = b.xyz - a.xyz, from = p - a.xyz;
    float len = max(length(along), 1e-3), up = dot(from, along) / len, rest = len - up;
    vec3 off = from - along * (up / len);
    float d = max(length(off), 1e-3), ends = .5 * (up / sqrt(up * up + d * d) + rest / sqrt(rest * rest + d * d));
    left *= 1. - min(1., mix(a.w, b.w, clamp(up / len, 0., 1.)) / d) * max(0., -dot(n, off) / d) * ends;
  }
  return left;
}
`;
