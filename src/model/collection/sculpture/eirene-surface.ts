import { bell, spot } from './carve.js';
import type { Built } from './out.js';
import { clamp, noise, smooth } from './vec.js';

/** Clouded warm stone, calcareous patches and a few ochre runs on the knee and
 * around the missing arms. Use the same stone volume across all the interlocking
 * returns, including where one overhang is seen through a break in another. */
export function deposits(built: Built): Built {
  const { position: p } = built.mesh;
  const colour = built.colour;
  for (let i = 0; i < p.length; i += 3) {
    const x = (p[i] ?? 0) / .00355 + 231.5, y = 579.5 - (p[i + 1] ?? 0) / .00355, z = (p[i + 2] ?? 0) / .00355;
    const cloud = noise(x * .045, y * .032, z * .063);
    const patch = noise(x * .113, y * .079, z * .141);
    const flake = noise(x * .43, y * .34, z * .41);
    const chip = noise(x * .91, y * .72, z * .93);
    const warm = smooth(.04, 1.14, .91 * patch - .44 * cloud + .48 * flake);
    const knee = spot((x - 190) / 22, (y - 378) / 64) * smooth(15, 45, z);
    const exposure = spot((x - 261) / 11, (y - 128) / 15)
      + .62 * spot((x - 298) / 18, (y - 164) / 39)
      + .87 * spot((x - 151) / 18, (y - 116) / 31) + .9 * smooth(111, 72, y);
    const speck = smooth(.32, 1.04, -flake * .59 - .85 * chip + .33 * patch);
    const patella = spot((x - 194) / 9, (y - 401 + .45 * (x - 194)) / 3.6);
    const crack = bell((x - 180 - .283 * (y - 72) + .41 * flake) / .96) * bell((y - 82) / 9);
    const skin = smooth(198, 304, y);
    const crust = (.43 * exposure + .76 * knee + .17 * skin) * (.5 + .25 * patch + .23 * flake);
    const wear = .34 + .51 * smooth(516, 575, y) + .24 * skin + .71 * exposure;
    const powder = .982 + .093 * cloud + .084 * patch + .06 * chip + .059 * flake
      - .18 * speck - .108 * patella - .28 * crack - .103 * crust - .048 * skin
      - .17 * smooth(.53, 1.15, -chip) * wear;
    const rust = .57 * warm + .93 * crust;
    const factor = (tone: number, k: number): number =>
      clamp((colour[i + k] ?? 0) * Math.max(.11, powder - tone * rust), 0, .97);
    colour[i] = factor(.012, 0);
    colour[i + 1] = factor(.133, 1);
    colour[i + 2] = factor(.21, 2);
    const f = i * 2 / 3;
    built.finish[f] = Math.min(.91, (built.finish[f] ?? .62) + .13 * speck + .09 * crust);
  }
  return built;
}
