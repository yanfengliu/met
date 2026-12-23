/**
 * What the court's works are made of, vertex by vertex: linear colour, roughness and metalness. Weathered marble is a warm grey white with clouds of brown where
 * earth lay on it and greyer beds through the block; its tone in each work was read from The Met's photograph of it. Worker-safe.
 */
import { clamp, linearOfHex, mix, noise, smooth } from '../sculpture/vec.js';
import type { Shell } from './nets.js';
import type { Work } from './work.js';

/** The clean stone's colour, its stains', and how much of it is stained (0 to 1). */
export interface Tone {
  readonly clean: string;
  readonly stain: string;
  readonly amount: number;
}

const STEEL = [0.2, 0.2, 0.205, 0.42, 0.85] as const;

export function finishOfWork({ position, normal }: Shell, work: Work, tone: Tone): { colour: Float32Array; finish: Float32Array } {
  const n = position.length / 3;
  const colour = new Float32Array(3 * n), finish = new Float32Array(2 * n);
  const clean = linearOfHex(tone.clean), stain = linearOfHex(tone.stain);
  for (let i = 0; i < n; i += 1) {
    const x = position[3 * i] ?? 0, y = position[3 * i + 1] ?? 0, z = position[3 * i + 2] ?? 0;
    if (work.metal?.(x, y, z) === true) {
      colour.set(STEEL.slice(0, 3), 3 * i);
      finish.set(STEEL.slice(3), 2 * i);
      continue;
    }
    const cloud = 0.6 * noise(x * 4.1 + 7, y * 2.3, z * 4.1) + 0.4 * noise(x * 11, y * 7.3 + 5, z * 11);
    const bed = noise(0.4 * x + 1.7 * y, 5.2 * z + 2.1 * x, 3.3);
    // Dirt settles on what looks up and washes from what looks down.
    const up = normal[3 * i + 1] ?? 0;
    const t = clamp(tone.amount * (0.55 + 1.5 * cloud + 0.28 * up), 0, 1);
    const light = 1 + 0.07 * bed + 0.05 * noise(x * 23, y * 23, z * 23);
    for (let k = 0; k < 3; k += 1) colour[3 * i + k] = clamp(mix(clean[k] ?? 0, stain[k] ?? 0, t) * light, 0.004, 0.86);
    if (work.bronze === true) {
      // Green where rain ran, the metal's own brown on what hands and cloths have rubbed.
      const green = smooth(-0.1, 0.5, cloud + 0.3 * noise(x * 31, y * 9, z * 31));
      colour[3 * i] = (colour[3 * i] ?? 0) * (1 - 0.45 * green);
      finish.set([0.42 + 0.16 * green, 0.78 - 0.3 * green], 2 * i);
    } else finish.set([clamp(0.5 + 0.12 * t + 0.05 * cloud, 0.3, 0.9), 0], 2 * i);
  }
  return { colour, finish };
}
