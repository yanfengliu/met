/** Frederick William MacMonnies, Bacchante and Infant Faun, cast 1894.
 * The Met, 97.19. See docs/research/bacchante.md. */
import { bacchanteBody } from './bacchante-body.js';
import { faces } from './bacchante-faces.js';
import { faun } from './bacchante-faun.js';
import { grapes } from './bacchante-grapes.js';
import { marks } from './bacchante-marks.js';
import { curve, finish, shell } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { noise, smooth } from './vec.js';

/** Radius and height of the turned bronze mouldings. The summit under the foot
 * retains the rough surface of the model. The larger museum stand is separate. */
const sections = [
  [314, 0], [317, 3], [317, 10], [313, 15], [307, 18],
  [305, 25], [301, 34], [294, 39], [286, 41], [274, 42],
  [266, 46], [260, 53], [248, 54], [237, 58], [225, 65],
  [211, 77], [201, 94], [196, 109], [195, 127], [198, 142],
  [204, 152], [216, 159], [227, 164], [230, 169], [229, 174],
  [221, 179], [207, 182], [201, 185], [198, 191], [198, 195],
  [201, 198], [201, 201], [197, 204], [191, 205], [190, 211], [186, 214],
] as const;

function base(o: Out): void {
  const profile = sections.length - 1;
  const top = o.far ? 3 : 24;
  const count = profile + top;
  shell(o, o.far ? 32 : 88, count, (a, t) => {
    const u = Math.round(t * count), rib = Math.min(u, profile);
    const r = curve(sections, rib, 0) - 180 * Math.max(0, u - profile) / top;
    const x = r * Math.sin(a), z = r * Math.cos(a);
    const y = curve(sections, rib, 1);
    const field = 1 - smooth(95, 121, x) * smooth(79, 53, Math.abs(z));
    const clay = smooth(0, 16, 186 - r) * (1.7 + field * (noise(x / 23, z / 19) * 2.3 + noise(x / 9, z / 8) * 1.7));
    return [x, y + clay, z];
  }, (_a, t) => .85 + .15 * smooth(0, 9, 4 + 5 * Math.cos(t * count * 1.7)));
}

/** The studies have separate camera scales. Bring the assembled measurements
 * (within 1.3 percent of the catalogue) to the recorded dimensions. */
function centre(o: Out): void {
  for (const [j, target] of [756, 2134, 800].entries()) {
    let lo = Infinity, hi = -Infinity;
    for (let k = j; k < o.pos.length; k += 3) {
      const v = o.pos[k] ?? 0;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    const scale = target / (hi - lo), origin = j === 1 ? lo : (lo + hi) / 2;
    for (let k = j; k < o.pos.length; k += 3) {
      o.pos[k] = ((o.pos[k] ?? 0) - origin) * scale;
      o.nor[k] = (o.nor[k] ?? 0) / scale;
    }
  }
  for (let i = 0; i < o.nor.length; i += 3) {
    let x = o.nor[i] ?? 0, y = o.nor[i + 1] ?? 0, z = o.nor[i + 2] ?? 0;
    // A trace of the hand modelled clay survives under the finer cast grain.
    // Keep the machine turned rim smooth.
    if (!o.far && (o.pos[i + 1] ?? 0) > 222) {
      const a = (o.pos[i] ?? 0) / 14, b = (o.pos[i + 1] ?? 0) / 18, c = (o.pos[i + 2] ?? 0) / 16;
      x += .061 * noise(a, b, c);
      y += .061 * noise(b, c, a);
      z += .061 * noise(c, a, b);
    }
    const k = 1 / Math.sqrt(x * x + y * y + z * z);
    o.nor[i] = x * k;
    o.nor[i + 1] = y * k;
    o.nor[i + 2] = z * k;
  }
}

/** The black-green bronze varies where rubbed. Broad patches dull the
 * highlights, with the finer grain supplied by the exhibit material. */
function patina({ mesh, finish, colour }: Built): void {
  const p = mesh.position;
  for (let i = 0, j = 0; i < p.length; i += 3, j += 2) {
    const x = (p[i] ?? 0) * 24, y = (p[i + 1] ?? 0) * 24, z = (p[i + 2] ?? 0) * 24;
    const wax = noise(x, y, z);
    const stain = noise(x * .45, y * .38, z * .48);
    const value = 1 + .18 * wax + .13 * stain;
    colour[i] = (colour[i] ?? 0) * (value - .13 * stain);
    colour[i + 1] = (colour[i + 1] ?? 0) * (value + .045 * stain);
    colour[i + 2] = (colour[i + 2] ?? 0) * (value + .083 * stain);
    finish[j] = (finish[j] ?? 0) - .062 * wax + .023 * stain;
  }
}

export function bacchante(near: boolean): Built {
  const out = new Out('bronze', !near);
  out.part('disc', () => { base(out); });
  marks(out);
  bacchanteBody(out);
  faun(out);
  faces(out);
  grapes(out);
  centre(out);
  const bronze = finish(out, {
    bronze: { colour: '#595d58', roughness: .37, metalness: .59, shading: .84 },
    wear: { colour: '#7b7664', roughness: .24, metalness: .69, shading: .87 },
  });
  patina(bronze);
  return bronze;
}
