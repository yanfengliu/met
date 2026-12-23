/**
 * How the city stands in its own light and out of the museum's way, for every shader that draws it.
 *   The sun: its shadow maps reach the museum alone. For the city one map holds, over each 2 m of ground, the height up to which other houses keep the sun
 *     off (`shadeTexels`); a point above it is lit.
 *   The ceiling: an eye over the city, east of the avenue, would have the houses between it and the museum. Those sink, roof and all, to the line of sight
 *     to the avenue's west curb, so the plaza and the front stay in view; from the park side and from the street every house stands at its full height.
 */
import { DataTexture, LinearFilter, RedFormat, UnsignedByteType } from 'three';
import type { Vector3 } from 'three';

import type { House } from './city-plan.js';
import { MAP } from './land.js';

const SIDE = 1024;
const STEP = MAP.side / SIDE;
/** A byte of the map is this many metres of height, from `FLOOR` up. */
const RISE = 0.75;
const FLOOR = -30;

/** The highest roof over each cell of ground, metres in the world, `FLOOR` where none stands. */
function tops(houses: readonly House[]): Float32Array {
  const out = new Float32Array(SIDE * SIDE).fill(FLOOR);
  for (const { x0, x1, z0, z1, y, h, open } of houses) {
    if (open === 0) continue;
    const i0 = Math.max(0, Math.ceil((x0 - MAP.x0) / STEP - 0.5));
    const i1 = Math.min(SIDE - 1, Math.floor((x1 - MAP.x0) / STEP - 0.5));
    const j0 = Math.max(0, Math.ceil((z0 - MAP.z0) / STEP - 0.5));
    const j1 = Math.min(SIDE - 1, Math.floor((z1 - MAP.z0) / STEP - 0.5));
    for (let j = j0; j <= j1; j += 1) for (let i = i0; i <= i1; i += 1) out[j * SIDE + i] = Math.max(out[j * SIDE + i] ?? FLOOR, y + h);
  }
  return out;
}

/**
 * The height the shadows reach over each cell, a byte each. Every ray of the sun runs over the ground along one slanting line of cells; along each line the
 * shadow is carried away from the sun, row by row, falling as the ray does, so that a corner's shadow stays a corner. The sun must stand more to the east
 * than to the south, as it does here (+Z more than −X).
 */
export function shadeTexels(houses: readonly House[], toSun: Vector3): Uint8Array<ArrayBuffer> {
  const top = tops(houses);
  const out = new Uint8Array(SIDE * SIDE);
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
      out[j * SIDE + i] = Math.min(255, Math.max(0, Math.round((y - FLOOR) / RISE)));
    }
    for (let n = 0; n < lines; n += 1) {
      const i = Math.round(n + slide);
      const here = i >= 0 && i < SIDE ? (top[j * SIDE + i] ?? FLOOR) : FLOOR;
      carried[n] = Math.max(FLOOR, Math.max(carried[n] ?? FLOOR, here) - fall);
    }
  }
  return out;
}

export function shadeTexture(texels: Uint8Array<ArrayBuffer>): DataTexture {
  const texture = new DataTexture(texels, SIDE, SIDE, RedFormat, UnsignedByteType);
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
/** The share of the sun that reaches p, whose surface faces n. A house keeps the light it has at its full height, sunk metres over where it stands. */
float citySun(vec3 p, vec3 n, float sunk) {
  vec2 at = p.xz + n.xz * 2.7;
  vec2 uv = (at - vec2(${MAP.x0.toFixed(1)}, ${MAP.z0.toFixed(1)})) / ${MAP.side.toFixed(1)};
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 1.;
  float dark = textureLod(cityShade, uv, 0.).r * ${(255 * RISE).toFixed(2)} + ${FLOOR.toFixed(1)};
  if (sunk <= 0.) dark = min(dark, cityCeiling(at) * .8 - 1.);
  return smoothstep(-.7, .9, p.y + sunk - dark);
}
`;
