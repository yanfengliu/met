/** Grain and chisel strokes in marble. Phases are in object space so they
 * do not move with the viewer or depend on the order of the triangles. */
import { bell, spot } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

/** Top and bottom of the crosswise bands in the two shins. */
function cloud(x: number, y: number, z: number): number {
  if (y < 531 || y > 933) return 0;
  const low = spot((x + 229) / 107, (z + 116) / 113);
  const high = spot((x - 354) / 81, (z - 402) / 115);
  return .27 * low * bell((y - 657 + x * .05) / 38) + .24 * high * bell((y - 811 - x * .12) / 31);
}

export function pointStone(out: Out, stoneEnd: number, figuresEnd: number, batStart: number): void {
  for (let k = 0; k < out.vertexCount; k++) {
    const j = k * 3;
    const x = out.pos[j] ?? 0, y = out.pos[j + 1] ?? 0, z = out.pos[j + 2] ?? 0;
    const stone = k < stoneEnd, head = k >= figuresEnd && k < batStart;
    const edge = x - .31 * y + .14 * z;
    const broad = noise(edge / 73, y / 81, z / 62);
    const fine = noise(edge / 14, y / 29, z / 14);
    const vein = noise(x * .04 - y * .021 + z * .031, y * .009, z * .013);
    const speckle = smooth(.66, .92, Math.abs(fine));
    const incision = bell((vein + .21) * 12) * smooth(.1, .76, -broad);
    const stratum = k >= stoneEnd && k < figuresEnd ? cloud(x, y, z) : 0;
    const fleck = stone ? .12 : .04;
    const shade = .966 + .048 * broad + fleck * fine - .14 * speckle - .12 * incision - stratum * (1 + fine);
    out.shade[k] = (out.shade[k] ?? 1) * shade;
    let nx = out.nor[j] ?? 0, ny = out.nor[j + 1] ?? 0, nz = out.nor[j + 2] ?? 0;
    if (!out.far || stone) {
      const rib = noise(x / 15 - y / 18, z / 16 + y / 23, y / 36);
      const rough = stone ? .31 * (1 - .88 * smooth(161, 206, y)) : k >= batStart ? .14 : head ? .027 : .041;
      nx += rough * (rib - .45 * fine);
      ny += rough * (fine + .28 * rib);
      nz += rough * (.41 * fine + .34 * broad);
    }
    const scale = 1 / Math.hypot(nx, ny, nz);
    out.nor[j] = nx * scale;
    out.nor[j + 1] = ny * scale;
    out.nor[j + 2] = nz * scale;
  }
}
