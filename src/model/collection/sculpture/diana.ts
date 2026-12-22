/** Augustus Saint-Gaudens, Diana, 1892–93, cast 1928. The Met 28.101.
 * Measured against the two plates and the installation photographs in
 * docs/research/diana.md. The marble adapter below the globe is separate. */
import { bell, curve, finish, shell, TAU } from './carve.js';
import { body } from './diana-body.js';
import { bow } from './diana-bow.js';
import { head } from './diana-head.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { clamp, mix, noise, smooth } from './vec.js';

/** Cut hemisphere. A narrow dressed lip rolls into the dark bearing line. */
function hemisphere(o: Out): void {
  const n = o.far ? 32 : 64, m = o.far ? 10 : 21;
  shell(o, n, m, (a, t) => {
    const j = Math.round(m * t), v = Math.max(0, j - 1) * (Math.PI * .5 - .029) / (m - 1);
    const r = 123 * Math.cos(v) - (j === 0 ? 1.7 : 0);
    return [r * Math.sin(a), j === 0 ? 0 : 1.43 + 121.57 * Math.sin(v), r * Math.cos(a)];
  }, (_a, t) => .97 - .51 * bell(t * m / .83));
}

// Ring cut along the jaw from the viewer’s side round to the nape. At
// fifteen-degree steps, height, radial distance and the Y and tangential
// components of the normal halfway round the turn.
const seam = [
  [1820, 54, -.2, .30], [1810, 57, -.32, .38], [1799, 58, -.48, .36],
  [1789, 58, -.62, .31], [1784, 59, -.72, .18], [1783, 57, -.78, -.11],
  [1785, 54, -.76, -.25], [1790, 53, -.68, -.32], [1798, 54, -.57, -.36],
  [1808, 54, -.41, -.33], [1818, 53, -.28, -.28], [1826, 51, -.21, -.24],
  [1830, 48, -.17, -.28], [1831, 45, -.17, -.19], [1828, 46, -.16, -.08],
  [1828, 49, -.12, -.04], [1830, 50, -.13, .01], [1831, 49, -.24, .04],
  [1830, 49, -.33, .02], [1830, 49, -.34, .03], [1833, 48, -.25, .06],
  [1835, 47, -.19, .13], [1833, 49, -.13, .19], [1828, 52, -.16, .25],
  [1820, 54, -.2, .30],
];

/** Carry the neck's highlight into the underside of the jaw and narrow it
 * towards the chin. Keep the sharp profile of the jaw against the throat. */
function neck(o: Out, first: number): void {
  for (let k = first * 3; k < o.pos.length; k += 3) {
    const h = o.pos[k + 1] ?? 0;
    if (h < 1750 || h > 1862) continue;
    const x = (o.pos[k] ?? 0) - 56, z = (o.pos[k + 2] ?? 0) - 58;
    const r = Math.sqrt(x * x + z * z);
    if (r > 82 || r < 24) continue;
    const a = (Math.atan2(x, z) / TAU + 1) % 1 * 24;
    const b = curve(seam, a, 0), w = curve(seam, a, 1);
    const d = Math.hypot(h - b, 1.14 * (r - w));
    if (d > 23) continue;
    const y = curve(seam, a, 2), t = curve(seam, a, 3), radial = Math.sqrt(1 - y * y - t * t);
    const nx = (x * radial - z * t) / r, nz = (z * radial + x * t) / r;
    const u = o.nor[k] ?? 0, v = o.nor[k + 1] ?? 0, f = o.nor[k + 2] ?? 0;
    const s = smooth(-.15, .43, u * nx + v * y + f * nz) * smooth(23 + 9 * y, 5, d);
    if (!s) continue;
    const p = mix(u, nx, s), q = mix(v, y, s), j = mix(f, nz, s);
    const l = Math.sqrt(p * p + q * q + j * j);
    o.nor[k] = Math.fround(p / l);
    o.nor[k + 1] = Math.fround(q / l);
    o.nor[k + 2] = Math.fround(j / l);
  }
}

/** The gold is thin over the darker casting. The broad patches are quieter
 * than the occlusion in the locks, and continue across the shoulder seams.
 * Small flecks in the metal are supplied by the exhibit material. */
function gilding({ mesh, colour, finish }: Built): void {
  const p = mesh.position;
  for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
    const x = p[i] ?? 0, y = p[i + 1] ?? 0, z = p[i + 2] ?? 0;
    const temper = noise(x * 11.8, y * 13.4, z * 12.3);
    const mottled = noise(x * 32.4, y * 37, z * 31.6);
    const fleck = noise(x * 87.4, y * 69.3, z * 85.1);
    // The reverse of the knot and much of the crown have lost their
    // brilliant surface in DP170796. Keep the temple and lip edges bright.
    const crown = smooth(1.887, 1.963, y) * smooth(.21, .132, Math.abs(x));
    const bun = crown * smooth(.097, .043, z) * smooth(.153, .052, x);
    const edge = smooth(.087, .008, y);
    const grip = smooth(.09, .03, Math.abs(x - .827)) * smooth(.136, .061, Math.abs(y - 1.756));
    const points = smooth(2.486, 2.54, y) + smooth(.995, .922, y) * smooth(.52, .59, x);
    const pits = noise(195 * x, 227 * y, 218 * z);
    const flaw = smooth(.46, .8, fleck + .43 * mottled - .25 * pits);
    const oxide = bun * smooth(-.63, .29, .64 * fleck + .7 * mottled + .91 * pits);
    const wear = .15 * crown + .49 * oxide + .21 * edge + .066 * grip + .13 * points;
    const value = clamp(1 + .151 * temper + .109 * mottled + .072 * fleck + .087 * pits
      - wear - .26 * flaw, .093, 1.18);
    colour[i] = (colour[i] ?? 0) * value;
    colour[i + 1] = (colour[i + 1] ?? 0) * Math.max(.078, value + .04 * temper - .061 * flaw + .046 * oxide);
    colour[i + 2] = (colour[i + 2] ?? 0) * (value + .089 * temper + .18 * flaw + .7 * oxide);
    finish[j] = (finish[j] ?? 0) - .047 * temper + .039 * mottled + .109 * wear + .037 * flaw;
    finish[j + 1] = (finish[j + 1] ?? 0) - .119 * wear;
  }
}

export function diana(near: boolean): Built {
  const o = new Out('gilt', !near);
  o.part('hemisphere', () => { hemisphere(o); });
  const neckStart = o.vertexCount;
  body(o);
  head(o);
  neck(o, neckStart);
  bow(o);
  const sculpture = finish(o, {
    gilt: { colour: '#efb343', roughness: .357, metalness: .836, shading: .91 },
  });
  gilding(sculpture);
  return sculpture;
}
