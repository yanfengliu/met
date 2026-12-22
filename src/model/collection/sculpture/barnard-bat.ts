/** The unfinished patch in the crook of the lifted foot shelters a small
 * fanged creature. The two eyes and nostrils are drilled into the muzzle. */
import { bell, curve, loft, place, shell, spot, sweep, turn } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

const skull = [
  [-35, 4, 33, 5], [-31, 16, 27, 14], [-25, 27, 19, 24],
  [-18, 34, 6, 32], [-10, 38, 1, 32], [-4, 39, -1, 32],
  [3, 38, -3, 34], [11, 38, -6, 37], [16, 39, -7, 40],
  [24, 37, -7, 40], [32, 31, -9, 35], [40, 23, -12, 29],
  [46, 13, -12, 17], [49, 5, -11, 8],
] as const;

function muzzle(o: Out): void {
  const count = o.far ? 24 : 48, steps = o.far ? 14 : 30;
  const values = new Float32Array(count * (steps + 1));
  shell(o, count, steps, (angle, t) => {
    const a = angle - .49 * Math.sin(angle), c = Math.cos(a);
    const u = (skull.length - 1) * t;
    const y = curve(skull, u, 0), x = curve(skull, u, 1) * Math.sin(a);
    const z = curve(skull, u, 2) + curve(skull, u, 3) * c;
    const r = Math.abs(x), front = smooth(.04, .52, c);
    const eye = spot((r - 15) / 4.8, (y - 5) / 4.55);
    const socket = spot((r - 15) / 8.5, (y - 5) / 7.6);
    const nose = spot(x / 9.3, (y + 11) / 12.3);
    const pit = spot((r - 4.4) / 1.9, (y + 17 - .31 * r) / 2.3);
    const cheek = spot((r - 11) / 10, (y + 23) / 7.3);
    const brow = spot((r - 14) / 11, (y - 13 - .52 * r) / 4.7);
    const lip = spot((r - 2) / 20, (y + 28 - .17 * r) / 1.9);
    const f = 7 * cheek + 13 * nose + 3 * brow - 6 * socket - 9 * eye - 4.8 * pit - 3 * lip;
    const shade = Math.max(.021, 1 - 1.64 * eye - .35 * socket - 1.29 * pit - .51 * lip);
    values[Math.round(t * steps) * count + Math.round(angle * count / (2 * Math.PI))] = 1 - (1 - shade) * front;
    return [x, y, z + front * f];
  }, (a, t) => values[Math.round(t * steps) * count + Math.round(a * count / (2 * Math.PI))] ?? 1);
}

function ear(o: Out, s: number): void {
  loft(o, [
    [27 * s, -13, 3, 8, 9], [33 * s, 1, 5, 20, 14],
    [40 * s, 12, 6, 23, 13], [46 * s, 23, 6, 22, 11],
    [52 * s, 31, 5, 16, 9], [57 * s, 38, 4, 14, 7],
    [60 * s, 43, 4, 10, 5], [63 * s, 46, 2, 4, 2.3],
  ], [9, 21], ([x, y, z], a, t) => {
    const lobe = Math.cos((y - .67 * Math.abs(x)) * .83);
    const fan = Math.sin(Math.PI * t) ** .76;
    return [x + 1.12 * lobe * fan, y, z + (2.2 * lobe - 3.8) * fan * Math.cos(a) ** 4];
  }, undefined, 2);
  sweep(o, [[20 * s, -17, 12, 11], [32 * s, -9, 11, 13], [42 * s, -6, 9, 10], [51 * s, -4, 9, 3]],
    { depth: .56, sides: [6, 8], steps: 2,
      warp: ([x, y, z], a, t) => [x, y, z + 1.3 * Math.sin(Math.PI * t) * noise(x * .12, 4 * a)],
    });
  loft(o, [[14 * s, -46, 23, 1, 1], [15 * s, -42, 24, 3, 3.4],
    [15 * s, -34, 25, 5.1, 5.2], [13 * s, -25, 25, 6.6, 6.4]], [6, 10], undefined, undefined, 2);
}

export function bat(out: Out): void {
  out.part('bat', () => {
    out.as('rough', () => {
      sweep(out, [
        [385, 754, 420, 61], [414, 770, 451, 68], [447, 776, 477, 59],
        [477, 787, 510, 45], [486, 793, 532, 34],
      ], {
        sides: [13, 34], steps: 3, depth: .91,
        warp: ([x, y, z], a) => {
          const chip = noise(x * .11, y * .09, z * .21) + Math.sin(a * 13 + .014 * z);
          return [x + 2.05 * chip, y - 1.95 * chip, z + 2.35 * chip];
        },
        shade: (a, t) => .81 + .13 * noise(a * 7, t * 15),
      });
    });
    place(out, [489, 789, 537], turn(9, -4, -7), 1, () => {
      muzzle(out);
      ear(out, -1);
      ear(out, 1);
    });
  });
  out.part('toe', () => {
    const first = out.vertexCount;
    sweep(out, [[273, 703, 514, 33], [239, 699, 534, 38], [213, 685, 552, 35],
      [205, 668, 564, 30], [203, 648, 568, 26], [205, 639, 566, 17], [205, 635, 563, 6]], {
      sides: [10, 28], steps: 3, depth: .92,
      warp: ([x, y, z]) => {
        const nail = plate(x, y);
        const flat = smooth(1.3, .76, nail) * (.45 * (593 - z) + 2.6);
        const groove = 3.4 * bell((nail - 1.08) / .41);
        const joint = 3.1 * spot((x - 208) / 21, (y - 679 - .1 * (x - 200)) / 4.7);
        return [x, y, z + (flat - groove - joint) * smooth(572, 586, z)];
      },
    });
    for (let k = first; k < out.vertexCount; k++) {
      const x = out.pos[k * 3] ?? 0, y = out.pos[k * 3 + 1] ?? 0, z = out.pos[k * 3 + 2] ?? 0;
      out.shade[k] = 1 - .41 * bell((plate(x, y) - 1.08) / .51) * smooth(572, 586, z);
    }
  });
}

/** A softly squared nail bed just below the bend at the joint. */
function plate(x: number, y: number): number {
  return ((x - 203) / 15.7) ** 4 + ((y - 650) / 13.4) ** 4;
}
