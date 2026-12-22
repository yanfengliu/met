/** Diadoumenos, 25.78.56. See docs/research/diadoumenos.md. */
import { bell, finish, spot } from './carve.js';
import { Out } from './out.js';
import type { Built } from './out.js';
import { noise, smooth } from './vec.js';
import { fist } from './diadoumenos-arms.js';
import { torso } from './diadoumenos-body.js';
import { head } from './diadoumenos-head.js';
import { palm } from './diadoumenos-palm.js';
import { stone } from './diadoumenos-stone.js';

/** Honey and grey weathering is strongest on the marble below the old joins.
 * Upper legs and torso have a more even, slightly chalky plaster surface. */
function finishStone(o: Out): Built {
  const b = finish(o, {
    marble: { colour: '#e6d7bf', roughness: .475, metalness: 0 },
    plaster: { colour: '#e9ddc9', roughness: .604, metalness: 0 },
  });
  const p = b.mesh.position, normal = b.mesh.normal;
  const [first, last] = b.partRanges['base']?.[0] ?? [0, 0];
  const [body, end] = b.partRanges['body']?.[0] ?? [0, 0];
  for (let i = 0; i < o.vertexCount; i++) {
    const x = 1000 * (p[3 * i] ?? 0), y = 1000 * (p[3 * i + 1] ?? 0), z = 1000 * (p[3 * i + 2] ?? 0);
    const original = o.roleOf[i] === 0, slab = first <= i && i < last;
    const grain = noise(x / 26, y / 34, z / 23);
    const cloud = noise(x / 43, y / 69, z / 87);
    const stipple = o.far ? grain : noise(x / 3.4, y / 4.1, z / 3.7);
    const v = original ? .148 * grain + .093 * cloud + .107 * stipple :
      .054 * grain + .059 * cloud + .034 * stipple;
    let shade = 1 + v, amber = 0;
    // Colour follows the observed join on both sides of the repair, across
    // the material boundary. The darker band lies above the turned knee and
    // down across the shin of the weight-bearing leg.
    if (i >= body && i < end && y < 704) {
      const knee = x > -45 ? 584 + .18 * (x - 68) : 465 - .16 * (x + 138);
      const edge = y - knee + 9 + 6.25 * grain + 4.93 * stipple;
      const joint = bell(edge / (x > -45 ? 19.44 : 23.67));
      const weather = smooth(51, -38, edge) * smooth(-29, 45, edge);
      const stain = spot((x - 92) / 39, (y - 548) / 74) + spot((x + 142) / 28, (y - 453) / 61);
      shade -= (.192 + .072 * grain) * joint + .116 * stain + .089 * weather;
      amber += .048 * stain - .153 * joint;
    }
    if (i >= body && i < end && y > 1190) {
      const shoulder = x < 0 ? -x - 249 + .29 * (y - 1457) : x - 264 + .26 * (y - 1500);
      const seam = shoulder + 7 * grain + 4.4 * stipple;
      const inner = bell(seam / 5.7) * smooth(1575, 1511, y);
      const neck = y - 1618 + .17 * z + 3.8 * grain + 2.81 * stipple;
      const line = bell(neck / 6.4) * smooth(135, 89, Math.abs(x));
      const patch = smooth(46, 32, Math.abs(y - 1464 - .318 * (x - 119) + grain * 17)) *
        smooth(36, 107, x) * smooth(222, 173, x) * smooth(31, 118, z);
      const cuff = smooth(-3, 31, shoulder) * smooth(1642, 1561, y) * smooth(1225, 1307, y);
      shade -= .146 * inner + .116 * line + .123 * cuff + .107 * patch;
      amber -= .064 * patch - .051 * cuff;
    }
    if (original) {
      const rust = (spot((x - 79) / 48, (y - 467) / 29) +
        spot((x + 126) / 43, (y - 469) / 31)) * smooth(12, 55, z);
      const palm = smooth(-177, -260, x) * smooth(815, 690, y);
      const dark = smooth(812, 300, y) * .08;
      shade -= .193 * rust + .135 * palm + dark;
      const broken = smooth(-399, -437, x) * smooth(1370, 1402, y) * smooth(164, 200, z) +
        spot((x + 429) / 13, (y - 1311) / 11) * smooth(145, 181, z);
      const chip = spot((x - 261) / 22, (y - 1643) / 19) * smooth(163, 180, z) +
        spot((x - 248) / 13, (y - 1621) / 24) * smooth(144, 165, z);
      const veil = smooth(500, 1570, y);
      const under = smooth(95, 32, y);
      const tool = smooth(.51, .81, stipple - .16 * grain) * (1 - .27 * veil);
      const lichen = spot((x - 53) / 43, (y - 181) / 31) * smooth(-81, -148, z);
      shade += (.112 + .32 * stipple) * (chip + broken) - .239 * tool - under * (.138 + .111 * cloud)
        - .211 * lichen;
      amber += .043 + .102 * palm + .085 * rust - .256 * v + .069 * under + .087 * lichen;
      if (!o.far && !slab) {
        const irregular = .013 + .032 * tool + .089 * palm + .19 * broken + .223 * chip + .056 * under;
        const u = (normal[3 * i] ?? 0) + irregular * stipple;
        const v = (normal[3 * i + 1] ?? 0) + irregular * noise(x / 4.7, y / 3.64, z / 5.1);
        const w = (normal[3 * i + 2] ?? 0) + irregular * noise(z / 4.3, x / 6.8, y / 2.9);
        const inv = 1 / Math.sqrt(u * u + v * v + w * w);
        normal[3 * i] = u * inv;
        normal[3 * i + 1] = v * inv;
        normal[3 * i + 2] = w * inv;
      }
    }
    if (slab) {
      const edge = smooth(.86, .194, normal[3 * i + 1] ?? 0);
      const ochre = smooth(.053, .58, grain - .41 * cloud + .44 * stipple);
      shade = .839 + .16 * grain + .091 * cloud - .147 * ochre + .11 * stipple - .154 * edge;
      amber = .098 + .182 * ochre + .13 * grain;
    }
    b.colour[3 * i] = (b.colour[3 * i] ?? 0) * shade;
    b.colour[3 * i + 1] = (b.colour[3 * i + 1] ?? 0) * shade * (1 - .55 * amber);
    b.colour[3 * i + 2] = (b.colour[3 * i + 2] ?? 0) * shade * (1 - amber);
    b.finish[2 * i] = slab ? .594 : (b.finish[2 * i] ?? 0) - .081 * grain + .043 * stipple;
  }
  return b;
}

export function diadoumenos(near: boolean): Built {
  const o = new Out('marble', !near);
  torso(o);
  fist(o);
  head(o);
  palm(o);
  stone(o);
  return finishStone(o);
}
