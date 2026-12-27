/**
 * How the city stands in its own light and out of the museum's way, for every shader that draws it.
 *   The sun: its shadow maps reach the museum alone. For the city one map holds, over each 2 m of ground, the height up to which houses and trees keep the
 *     sun off (`castShade`); a point above it is lit.
 *   The sky: the map's second number is the mean height of the houses about each place. A point far under it lies in a street or a yard and sees little sky.
 *   The ceiling: an eye over the city, east of the avenue, would have the houses between it and the museum. Those sink, roof and all, to the line of sight
 *     to the avenue's west curb, so the plaza and the front stay in view; from the park side and from the street every house stands at its full height.
 */
import { DataTexture, LinearFilter, RGFormat, UnsignedByteType } from 'three';
import type { Vector3 } from 'three';

import { STYLE } from './city-kit.js';
import type { House } from './city-kit.js';
import type { FarTree } from './crowns-far.js';
import { MAP, RIVER } from './land.js';

const SIDE = 1024;
const STEP = MAP.side / SIDE;
/** A byte of the map is this many metres of height, from `FLOOR` up. */
const RISE = 0.75;
const FLOOR = -30;
/** What open ground counts as in the mean of the heights about it, and how far that mean reaches out, in cells. */
const GROUND = -5;
const ABOUT = 6;

/** The highest roof over each cell of ground, metres in the world, `FLOOR` where none stands. */
function tops(houses: readonly House[]): Float32Array {
  const out = new Float32Array(SIDE * SIDE).fill(FLOOR);
  for (const { x0, x1, z0, z1, y, h, look } of houses) {
    // Cornices, canopies, chimneys and hedges are too thin for the map's cells.
    if (h < 2 || Math.min(x1 - x0, z1 - z0) < 2.4 || look.style === STYLE.hedge) continue;
    const i0 = Math.max(0, Math.ceil((x0 - MAP.x0) / STEP - 0.5));
    const i1 = Math.min(SIDE - 1, Math.floor((x1 - MAP.x0) / STEP - 0.5));
    const j0 = Math.max(0, Math.ceil((z0 - MAP.z0) / STEP - 0.5));
    const j1 = Math.min(SIDE - 1, Math.floor((z1 - MAP.z0) / STEP - 0.5));
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) out[j * SIDE + i] = Math.max(out[j * SIDE + i] ?? FLOOR, y + h);
  }
  return out;
}

/** The same with the trees among the houses, each a disc as high as the dense part of its crown. */
function withTrees(roofs: Float32Array, trees: readonly FarTree[]): Float32Array {
  const out = roofs.slice();
  for (const { x, y, z, height, radius } of trees) {
    const [ci, cj, r] = [(x - MAP.x0) / STEP - 0.5, (z - MAP.z0) / STEP - 0.5, radius / STEP];
    for (let j = Math.max(0, Math.ceil(cj - r)); j <= Math.min(SIDE - 1, cj + r); j += 1) {
      for (let i = Math.max(0, Math.ceil(ci - r)); i <= Math.min(SIDE - 1, ci + r); i += 1) {
        if ((i - ci) ** 2 + (j - cj) ** 2 <= r * r) out[j * SIDE + i] = Math.max(out[j * SIDE + i] ?? FLOOR, y + 0.88 * height);
      }
    }
  }
  return out;
}

/** The mean over a square of 2 × `ABOUT` + 1 cells. Average across rows, then down columns, rounding to the map's precision between them. */
function spread(from: Float32Array, to: Float32Array): void {
  const wide = 2 * ABOUT + 1;
  const at = (j: number, i: number): number => from[j * SIDE + Math.min(SIDE - 1, Math.max(0, i))] ?? GROUND;
  for (let j = 0; j < SIDE; j += 1) {
    let sum = 0;
    for (let i = -ABOUT - 1; i < ABOUT; i += 1) sum += at(j, i);
    for (let i = 0; i < SIDE; i += 1) {
      sum += at(j, i + ABOUT) - at(j, i - ABOUT - 1);
      to[j * SIDE + i] = sum / wide;
    }
  }
  // Walk rows in memory order on both passes. Each column now has a running sum.
  const sums = new Float64Array(SIDE);
  for (let j = -ABOUT - 1; j < ABOUT; j += 1) {
    const row = Math.max(0, j) * SIDE;
    for (let i = 0; i < SIDE; i += 1) sums[i] = (sums[i] ?? 0) + (to[row + i] ?? GROUND);
  }
  for (let j = 0; j < SIDE; j += 1) {
    const high = Math.min(SIDE - 1, j + ABOUT) * SIDE, low = Math.max(0, j - ABOUT - 1) * SIDE;
    for (let i = 0; i < SIDE; i += 1) {
      const sum = (sums[i] ?? 0) + ((to[high + i] ?? GROUND) - (to[low + i] ?? GROUND));
      sums[i] = sum;
      from[j * SIDE + i] = sum / wide;
    }
  }
}

/** The city's shade: the map as texels, and the share of the sun that the houses leave to a tree's crown. */
export interface Shade {
  readonly texels: Uint8Array<ArrayBuffer>;
  readonly sunOn: (tree: Pick<FarTree, 'x' | 'y' | 'z' | 'height'>) => number;
}

/** No house of the map is taller, metres. */
const TALLEST = 240;

/**
 * Two bytes to a cell: the height the shadows reach over it, and the mean height of the houses about it. Every ray of the sun runs over the ground along
 * one slanting line of cells; along each line the shadow is carried away from the sun, row by row, falling as the ray does, so that a corner's shadow stays
 * a corner. The sun must stand more to the east than to the south, as it does here (+Z more than −X).
 */
export function castShade(houses: readonly House[], trees: readonly FarTree[], toSun: Vector3): Shade {
  const roofs = tops(houses);
  const top = withTrees(roofs, trees);
  const texels = new Uint8Array(2 * SIDE * SIDE);
  const byte = (y: number): number => Math.min(255, Math.max(0, Math.round((y - FLOOR) / RISE)));
  const drift = toSun.x / toSun.z;
  const fall = (STEP * toSun.y) / toSun.z;
  // Line n crosses row j at the cell n + first + drift × j.
  const first = Math.min(0, Math.floor(-drift * SIDE));
  const lines = SIDE + Math.ceil(Math.abs(drift) * SIDE) + 2;
  const carried = new Float32Array(lines).fill(FLOOR);
  for (let j = SIDE - 1; j >= 0; j -= 1) {
    const slide = first + drift * j;
    const whole = Math.floor(-slide);
    const part = -slide - whole;
    for (let i = 0; i < SIDE; i += 1) {
      const y = (carried[i + whole] ?? FLOOR) * (1 - part) + (carried[i + whole + 1] ?? FLOOR) * part;
      texels[2 * (j * SIDE + i)] = byte(y);
    }
    for (let n = 0; n < lines; n += 1) {
      const i = Math.round(n + slide);
      const here = i >= 0 && i < SIDE ? (top[j * SIDE + i] ?? FLOOR) : FLOOR;
      carried[n] = Math.max(FLOOR, Math.max(carried[n] ?? FLOOR, here) - fall);
    }
  }
  // Twice over, for a soft edge.
  const mean = new Float32Array(SIDE * SIDE), next = new Float32Array(SIDE * SIDE);
  for (let k = 0; k < mean.length; k += 1) mean[k] = Math.max(GROUND, roofs[k] ?? GROUND);
  for (let run = 0; run < 2; run += 1) spread(mean, next);
  for (let k = 0; k < SIDE * SIDE; k += 1) texels[2 * k + 1] = byte(mean[k] ?? GROUND);

  /** Whether the ray from a place toward the sun meets no roof. */
  const open = (x: number, y: number, z: number): boolean => {
    let [i, high] = [(x - MAP.x0) / STEP - 0.5, y];
    for (let j = Math.round((z - MAP.z0) / STEP - 0.5); j < SIDE && high < TALLEST; j += 1) {
      const at = Math.round(i);
      if (j >= 0 && at >= 0 && at < SIDE && (roofs[j * SIDE + at] ?? FLOOR) > high) return false;
      i += drift;
      high += fall;
    }
    return true;
  };
  const sunOn: Shade['sunOn'] = ({ x, y, z, height }) => {
    let share = 0;
    for (const part of [0.45, 0.65, 0.85]) if (open(x, y + part * height, z)) share += 1 / 3;
    return share;
  };
  return { texels, sunOn };
}

export function shadeTexture(texels: Uint8Array<ArrayBuffer>): DataTexture {
  const texture = new DataTexture(texels, SIDE, SIDE, RGFormat, UnsignedByteType);
  texture.name = 'city-shade';
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const CEILING = /* glsl */ `
/** The highest a roof at (x, z) may stand for this eye, metres in the world. */
float cityCeiling(vec2 at) {
  if (at.y < 29.) return 1e4;
  float back = cameraPosition.z - 29.;
  float bars = smoothstep(17., 32., back) * (1. - smoothstep(230., 470., abs(at.x)));
  return max(3.6, (at.y - 29.) * cameraPosition.y / max(back, 1.)) / max(bars, 1e-3);
}
`;

export const CITY_SUN = /* glsl */ `
${CEILING}
uniform sampler2D cityShade;
vec2 cityMap(vec2 at) { return (at - vec2(${MAP.x0.toFixed(1)}, ${MAP.z0.toFixed(1)})) / ${MAP.side.toFixed(1)}; }
/** How far inside the map a place lies: 1, but for its last 80 m, where it falls to 0. */
float cityWithin(vec2 uv) { vec2 rim = min(uv, 1. - uv); return clamp(min(rim.x, rim.y) * ${(MAP.side / 80).toFixed(1)}, 0., 1.); }
/** Past the map no shadow is known: there roofs stand in the light and streets have \`least\` of it, as far as the river. */
float cityPast(vec3 p, float least) { return p.z > ${RIVER.shore.toFixed(1)} ? 1. : mix(least, 1., smoothstep(-12., 24., p.y)); }
/** The share of the sun that reaches p, whose surface faces n. A house keeps the light it has at its full height, sunk metres over where it stands. */
float citySun(vec3 p, vec3 n, float sunk) {
  vec2 at = p.xz + n.xz * 2.7;
  vec2 uv = cityMap(at);
  float within = cityWithin(uv);
  if (within <= 0.) return cityPast(p, .3);
  float dark = textureLod(cityShade, uv, 0.).r * ${(255 * RISE).toFixed(2)} + ${FLOOR.toFixed(1)};
  if (sunk <= 0.) dark = min(dark, cityCeiling(at) * .8 - 1.);
  return mix(cityPast(p, .3), smoothstep(-.7, .9, p.y + sunk - dark), within);
}
/** How much of the sky a face at p with normal n has before it, over the houses across the street or the yard. */
float citySky(vec3 p, vec3 n, float sunk) {
  vec2 uv = cityMap(p.xz + n.xz * 24.);
  float within = cityWithin(uv);
  if (within <= 0.) return cityPast(p, .5);
  float about = textureLod(cityShade, uv, 0.).g * ${(255 * RISE).toFixed(2)} + ${FLOOR.toFixed(1)};
  return mix(cityPast(p, .5), 1. - .74 * smoothstep(-8., 24., about - p.y - sunk), within);
}
`;
