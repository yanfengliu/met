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
  for (let i = 0; i < o.vertexCount; i++) {
    const x = 1000 * (p[3 * i] ?? 0), y = 1000 * (p[3 * i + 1] ?? 0), z = 1000 * (p[3 * i + 2] ?? 0);
    const original = o.roleOf[i] === 0, slab = first <= i && i < last;
    const grain = noise(x / 26, y / 34, z / 23);
    const cloud = noise(x / 43, y / 69, z / 87);
    const stipple = o.far ? grain : noise(x / 3.4, y / 4.1, z / 3.7);
    const v = original ? .119 * grain + .076 * cloud + .074 * stipple :
      .033 * grain + .048 * cloud + .019 * stipple;
    let shade = 1 + v, amber = 0;
    if (original) {
      const knee = x > -32 ? 584 + .18 * (x - 68) : 465 - .16 * (x + 138);
      const joint = bell((y - knee + 12 + 7 * grain) / 20) * smooth(-237, -164, x);
      const rust = (spot((x - 79) / 48, (y - 467) / 29) +
        spot((x + 126) / 43, (y - 469) / 31)) * smooth(12, 55, z);
      const palm = smooth(-177, -260, x) * smooth(815, 690, y);
      const dark = smooth(812, 300, y) * .08;
      shade -= .296 * joint + .21 * rust + .108 * palm + dark;
      const broken = smooth(-413, -459, x) * smooth(1365, 1421, y) * smooth(185, 221, z);
      const chip = spot((x - 267) / 22, (y - 1639) / 12) * smooth(166, 181, z);
      const veil = smooth(500, 1570, y);
      const under = smooth(95, 32, y);
      const tool = smooth(.51, .81, stipple - .16 * grain) * (1 - .27 * veil);
      shade += (.124 * chip + .084 * broken) - .19 * tool - under * (.118 + .054 * cloud);
      amber = .049 + .087 * palm + .067 * rust - .13 * joint - .23 * v + .063 * under;
      if (!o.far && !slab) {
        const irregular = .015 + .014 * tool + .047 * palm + .096 * broken + .083 * chip + .039 * under;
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
      shade = .88 + .025 * grain + .049 * cloud;
      amber = .066;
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
