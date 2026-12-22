/** Small tonal differences in the one white marble, measured in the
 * carving frame so the veins continue over adjoining sheets and through
 * the folds. The polished face has much less tooth than the field. */
import { bell } from './melvin-marble.js';
import type { Built } from './out.js';
import { noise, smooth } from './vec.js';

function vein(x: number, y: number, z: number, grain: number): number {
  const waist = 1329 + .24 * (x - 1404) - .0013 * (x - 1404) ** 2;
  const band = bell((x - 1446) / 146) * bell((y - waist - 6 * grain) / 15) * smooth(416, 501, z);
  const nick = bell((x - 662) / 53) * bell((y - 897 - .46 * (x - 664) + 3 * grain) / 4.7);
  const hem = bell((x - 1565) / 83) * bell((y - 2950 + .37 * (x - 1565) + 3.2 * grain) / 5.2);
  const trace = bell((x - 1774) / 94) * bell((y - 2217 + .55 * (x - 1774) - 5.6 * grain) / 6.2);
  return (.125 * band + .23 * nick + .12 * hem + .115 * trace) * (.82 + .56 * grain);
}

export function finishStone(b: Built, near: boolean): Built {
  const { position, normal } = b.mesh;
  const fieldEnd = b.partRanges['block']?.[0]?.[1] ?? 0;
  for (let i = 0; i < position.length / 3; i++) {
    const j = 3 * i;
    const x = 1275 + (position[j] ?? 0) * (1617 / 1.454);
    const y = 3500 - (position[j + 1] ?? 0) * (3343 / 3.061);
    const z = 400 + (position[j + 2] ?? 0) * (800 / .730);
    const field = i < fieldEnd;
    if (field && (normal[j + 2] ?? 0) < .25) continue;
    const face = bell((x - 1463) / 133) * bell((y - 741) / 137);
    const cloud = noise((x + y * .57) / 130, y / 86, z / 128);
    const grit = noise(x / 8.9, y / 7.4, z / 8.6);
    const stroke = noise((x + y * .18) / 36, y / 11, z / 23);
    const flake = smooth(.58, .91, -grit) * smooth(.13, .69, stroke);
    const speckle = (field ? .038 : .024) * grit - .106 * flake;
    const value = .989 + .044 * cloud + .021 * stroke + speckle - vein(x, y, z, grit);
    b.colour[j] = (b.colour[j] ?? 0) * (value + .009 * cloud);
    b.colour[j + 1] = (b.colour[j + 1] ?? 0) * value;
    b.colour[j + 2] = (b.colour[j + 2] ?? 0) * (value - .015 * cloud);
    b.finish[2 * i] = (field ? .62 : .473) - .042 * face + .029 * grit;
    if (!near) continue;
    const relief = field ? .074 : .055 - .035 * face;
    const tooth = field ? .036 * Math.sin(.23 * y + .014 * x + cloud) : .012 * stroke;
    const nx = (normal[j] ?? 0) + relief * (grit + .47 * stroke);
    const ny = (normal[j + 1] ?? 0) + relief * (stroke - .43 * grit) + tooth;
    const nz = (normal[j + 2] ?? 0) + .49 * relief * (cloud - grit);
    const k = 1 / Math.hypot(nx, ny, nz);
    normal[j] = nx * k;
    normal[j + 1] = ny * k;
    normal[j + 2] = nz * k;
  }
  return b;
}
