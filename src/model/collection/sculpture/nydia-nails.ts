/** The close views by Postdlf and Proimos show a curved ridge around the
 * nail plate, strongest at the base, fading into the tip. Relief in the
 * finger itself avoids attaching a second shell to each polished surface. */
import { bell } from './carve.js';
import { basisFrom, dot, mad, smooth, sub } from './vec.js';
import type { V3 } from './vec.js';

type Carve = (p: V3) => V3;

export function nail(at: V3, axis: V3, back: V3, width: number, span: number): Carve {
  const [across, along, up] = basisFrom(axis, back);
  return p => {
    const d = sub(p, at);
    const u = dot(across, d) / width;
    const t = dot(along, d) / span;
    if (Math.abs(u) > 1.55 || Math.abs(t) > 1.63) return p;
    const h = dot(up, d) / width;
    const dorsal = smooth(.42, 1.09, h) * smooth(2.61, 1.9, h);
    const rim = (u ** 4 + t ** 4 + .29 * u * u * t * t) ** .25;
    const plate = smooth(1.04, .69, rim) * (1.43 - .16 * u * u - .047 * t - h);
    const cut = .165 * bell((rim - 1) / .212) * smooth(1.25, .66, t);
    return mad(p, up, width * dorsal * (.72 * plate - cut));
  };
}

const tips = [
  nail([-165, 1230, 493], [-3, 9, 7], [.29, .2, 1], 4.84, 6.36),
  nail([-181, 1232, 499.8], [-4, 7, 1], [-.13, .21, 1], 5.22, 6.72),
  nail([-190, 1218, 504], [-4, 7, 0], [-.21, .24, 1], 4.85, 6.21),
  nail([-193, 1195, 513], [-4, 7, -2], [-.4, .21, 1], 4.16, 5.73),
];

export function handDetail(p: V3): V3 {
  if (p[0] > -150 || p[1] < 1180 || p[2] < 482) return p;
  for (const tip of tips) p = tip(p);
  return p;
}
