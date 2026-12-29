/**
 * The falling stream, the spray and the pool must agree on the pump's phase. Sample all 48 nozzles across the 64 s beat,
 * the foam history and the time wraps. The film is 4 mm deep. One millimetre is a quarter of that depth.
 * These checks use the page's maths and the uniforms bound by the materials. The shader itself runs in Chrome.
 */
import { DataUtils, ShaderLib } from 'three';
import type { Material, WebGLProgramParametersWithUniforms } from 'three';
import { expect, it } from 'vitest';
import { noRenderer } from '../build/testing.js';
import { FOUNTAIN_JETS } from '../model/frame.js';
import { JET_LIP, POOL_Y } from '../model/site/fountain.js';
import { JET_HIGH, NOZZLE_RADIUS, jetAngle, jetAt, jetHeight, jetLanded } from '../model/site/jets.js';
import { dropMaterial } from './drop-shader.js';
import { AGE, AGES, LANDINGS, SPUME } from './landings.js';
import { poolWater } from './pool.js';
import { BEAT, FOUNTAINS_AT } from './presence.js';
import { ropeMaterial } from './stream-shader.js';

const FALL = JET_LIP - POOL_Y;

it('brings water to the surface even at the steep sides of the moving swell', () => {
  let miss = 0;
  for (let k = 0; k < FOUNTAIN_JETS; k += 1) {
    const a = jetAngle(k);
    for (let frame = -Math.ceil(60 * AGE * (AGES - 1)); frame <= 60 * BEAT + 1; frame += 1) {
      const seconds = frame / 60;
      const flight = jetLanded(a, seconds, FALL);
      const launch = jetHeight(a, seconds - flight);
      const [, y] = jetAt(launch, flight);
      miss = Math.max(miss, Math.abs(y + FALL));
    }
  }
  expect(miss).toBeLessThan(0.001);
});

it('clears the 24 cm channel and at least 4 cm for the jet and the breaking spray', () => {
  let reach = Infinity;
  for (let k = 0; k < FOUNTAIN_JETS; k += 1) {
    const a = jetAngle(k);
    for (let tick = 0; tick < 6000; tick += 1) {
      const seconds = tick / 60;
      const flight = jetLanded(a, seconds, FALL);
      const [r] = jetAt(jetHeight(a, seconds - flight), flight);
      reach = Math.min(reach, NOZZLE_RADIUS - r);
    }
  }
  expect(reach).toBeGreaterThan(0.28);
});

it('spreads a fixed amount of spray per unit of impact energy as neighbouring jets separate', () => {
  const initial = FOUNTAINS_AT.value;
  try {
    let least = Infinity, most = 0, near = Infinity, far = 0, drift = 0;
    for (const seconds of [0, 1.25, 7, 14, 31.5, BEAT, 604800.25, 0]) {
      FOUNTAINS_AT.value = seconds;
      const patches = SPUME.value;
      expect(patches.length).toBe(FOUNTAIN_JETS);
      for (let i = 0; i < patches.length; i += 4) {
        // One patch covers four jets. Weight its centre by the heights at launch.
        let energy = 0, x = 0, z = 0;
        for (let k = i; k < i + 4; k++) {
          const a = jetAngle(k), age = jetLanded(a, seconds, FALL);
          const height = jetHeight(a, seconds - age), weight = height / JET_HIGH;
          const r = jetAt(height, age)[0];
          energy += weight;
          x += weight * r * Math.cos(a);
          z -= weight * r * Math.sin(a);
        }
        drift = Math.max(drift, Math.hypot((patches[i] ?? NaN) - x / energy, (patches[i + 1] ?? NaN) - z / energy));
        // The integral of a Gaussian over the plane is pi times its peak times its squared radius.
        const width = patches[i + 3] ?? NaN, amount = (patches[i + 2] ?? NaN) * width / energy;
        least = Math.min(least, amount);
        most = Math.max(most, amount);
        near = Math.min(near, width);
        far = Math.max(far, width);
      }
    }
    expect(drift).toBeLessThan(0.001);
    expect(far).toBeGreaterThan(2 * near);
    expect(least).toBeGreaterThan(0);
    expect(most / least).toBeLessThan(1.001);
  } finally {
    FOUNTAINS_AT.value = initial;
  }
});

function uniforms(material: Material): WebGLProgramParametersWithUniforms['uniforms'] {
  const shader = { ...ShaderLib.standard, uniforms: {} } as WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, noRenderer);
  return shader.uniforms;
}

it('keeps the streams, spray, waves and rings in phase over long runs and on reset', () => {
  const one = { value: 1 };
  const stream = uniforms(ropeMaterial()), drops = uniforms(dropMaterial(one, one)), pool = uniforms(poolWater(1, one));
  const initial = FOUNTAINS_AT.value;
  try {
    for (const seconds of [0, BEAT, 50 * Math.PI - 1 / 60, 50 * Math.PI, 50 * Math.PI + 1 / 60, 256 * 17 / 22, 1000 - 1 / 60, 1000, 3600, 43200.25, 604800 + 1 / 60, 0]) {
      FOUNTAINS_AT.value = seconds;
      const spray: unknown = stream['fountainTime']?.value;
      if (typeof spray !== 'number') throw new Error('Missing spray time.');
      expect(Math.abs(spray)).toBeLessThanOrEqual(50 * Math.PI);
      expect(drops['fountainTime']?.value).toBe(spray);
      const waves: unknown = pool['fountainTime']?.value, packs: unknown = pool['packPhase']?.value;
      if (typeof waves !== 'number' || typeof packs !== 'number') throw new Error('Missing wave or pack time.');
      // The two fastest texture layers travel 0.53 and 0.61 tiles per second. A whole number of tiles has no effect.
      const slip = (travel: number) => Math.abs(travel - Math.round(travel));
      for (const speed of [0.013, 0.53, 0.61]) expect(slip((seconds - Math.fround(waves)) * speed)).toBeLessThan(0.00003);
      expect(slip(((seconds * 0.22) / 0.17 - Math.fround(packs)) / 256)).toBeLessThan(1e-7);
      for (const material of [stream, drops, pool]) expect(material['fountainBeat']?.value).toBe(seconds % BEAT);
      let worst = 0;
      for (let k = 0; k < FOUNTAIN_JETS; k += 1) {
        const a = jetAngle(k);
        const flight = jetLanded(a, seconds, FALL);
        const short = Math.fround(spray);
        worst = Math.max(worst, Math.abs(jetLanded(a, short, FALL) - flight),
          Math.abs(jetHeight(a, Math.fround(short - flight)) - jetHeight(a, seconds - flight)));
      }
      expect(worst).toBeLessThan(0.0001);
    }
  } finally {
    FOUNTAINS_AT.value = initial;
  }
});

it('keeps launch height separate from current pressure throughout the reflection and foam table', () => {
  const initial = FOUNTAINS_AT.value;
  try {
    let change = 0, worst = 0;
    for (const seconds of [0, 17.25, BEAT, 604800.25, 0]) {
      FOUNTAINS_AT.value = seconds;
      const rows = LANDINGS.value.image.data;
      if (!(rows instanceof Uint16Array)) throw new Error('Expected half-float landings.');
      for (let j = 0; j < AGES; j++) for (let k = 0; k < FOUNTAIN_JETS; k++) {
        const i = 4 * (j * FOUNTAIN_JETS + k), a = jetAngle(k), t = seconds - j * AGE;
        const now = jetHeight(a, t), then = jetHeight(a, t - jetLanded(a, t, FALL));
        const lip = DataUtils.fromHalfFloat(rows[i + 2] ?? 0), pool = DataUtils.fromHalfFloat(rows[i + 3] ?? 0);
        worst = Math.max(worst, Math.abs(lip / now - 1), Math.abs(pool / then - 1));
        change = Math.max(change, Math.abs(then - now));
      }
    }
    expect(change).toBeGreaterThan(0.1);
    // The table has ten fraction bits per value.
    expect(worst).toBeLessThan(0.001);
  } finally {
    FOUNTAINS_AT.value = initial;
  }
});
