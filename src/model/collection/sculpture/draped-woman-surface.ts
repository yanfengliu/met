/** Local wear observed on DP107614 and DP107615. The stone has warm
 * traces in the gathers, grey runs on the thigh and several chalkier cuts.
 * This is one material field across all the overlapping returns. */
import { bell, spot } from './carve.js';
import type { Built } from './out.js';
import { clamp, noise, smooth } from './vec.js';

export function stone(b: Built): Built {
  const {position:p,normal:n} = b.mesh;
  const colour = b.colour;
  for (let i = 0; i < p.length; i += 3) {
    const x = (p[i] ?? 0) * 1000, y = (p[i + 1] ?? 0) * 1000, z = (p[i + 2] ?? 0) * 1000;
    const front = smooth(15,148,z);
    const haze = noise(x * .011, y * .008,z * .016);
    const weather = noise(x * .027 + 4,y * .022,z * .041);
    const mineral = noise(x * .071, y * .081,z * .092);
    const flake = noise(x * .144, y * .176,z * .152);
    const speck = noise(x * .391, y * .35,z * .291);
    const cluster = .47 * weather - .69 * flake + .46 * mineral + .51 * speck;
    const exposed = smooth(1520,1704,y);
    const face = smooth(1456,1328,y) * smooth(-221,-321,x);
    const fingers = smooth(231,326,z) * smooth(241,298,x);
    const sandals = smooth(194,66,y);
    const iron = .65 * spot((x + 193) / 36,(y - 1011) / 52)
      + .5 * spot((x + 84) / 72, (y - 1106) / 48)
      + .72 * spot((x + 166) / 64,(y - 618) / 73);
    const base = smooth(86,41,y);
    const grit = .42 + .64 * sandals + .21 * exposed + .67 * fingers + .4 * face + .86 * base + iron;
    const black = smooth(.65,1.23,cluster) * (.51 + .42 * grit);
    const rust = .34 * smooth(.14,1.1, weather - .31 * haze + .6 * mineral)
      + .32 * grit * smooth(0,1.12,haze + .65 * flake - .46 * mineral);
    const groove = smooth(.29,-.83,n[i + 1] ?? 0);
    // Thin splits on the right hip and deposits on the exposed lower lip.
    const line = x + 157 + .17 * (y - 1000) + 1.7 * flake + 3.2 * weather;
    const trace = bell(line / 3.6) * bell((y - 980) / 92) * smooth(152,61,z);
    const dark = spot((x + 195) / 7,(y - 1022) / 12)
      + spot((x + 90) / 5.8,(y - 1113) / 6.6) + .76 * spot((x + 169) / 8,(y - 914) / 8);
    const lip = spot((x - 36) / 11,(y - 1195 + 3 * mineral) / 9) * front;
    const scalar = .974 + .064 * haze + .077 * weather + .076 * mineral + .07 * flake
      + .048 * speck - .048 * groove - .042 * grit - .35 * black - .13 * trace
      - .51 * dark * smooth(20,86,z) - .34 * lip - .041 * iron;
    const k = (channel: number,tint: number): number =>
      clamp((colour[i + channel] ?? 0) * Math.max(.11,scalar - tint * rust),.005,.996);
    colour[i] = k(0,.01);
    colour[i + 1] = k(1,.133);
    colour[i + 2] = k(2,.209);
    const j = i * 2 / 3;
    b.finish[j] = clamp((b.finish[j] ?? .52) + .109 * grit + .053 * flake + .21 * black,.34,.94);
  }
  return b;
}
