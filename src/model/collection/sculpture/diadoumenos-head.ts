/** The antique head is inclined towards the athlete's right shoulder.
 * The ribbon passes above the temples, with waves escaping below the hem. */
import { dressSurface } from './barnard-finish.js';
import { bell, place, shell, spot, sweep, TAU, turn } from './carve.js';
import type { Node } from './carve.js';
import type { Out } from './out.js';
import { mix, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { visage } from './portrait.js';

function planes([x, y, z]: V3): V3 {
  const u = Math.abs(x);
  const f = smooth(14, 60, z);
  const eye = spot((u - 32) / 21, (y + 2) / 11);
  const brow = spot((u - 27) / 25, (y - 14 - .043 * u) / 6);
  const cheek = spot((u - 41) / 22, (y + 23) / 18);
  const oval = spot(u / 32, (y + 56) / 20);
  const nose = spot(u / 10, (y + 19) / 29);
  const tip = spot((u - 14.5) / 4.82, (y + 35) / 5.63);
  const point = spot(u / 6.9, (y + 31) / 6.3);
  const tipPlane = spot(u / 8.3, (y + 35) / 5.7);
  const jaw = spot((u - 49) / 17, (y + 54) / 22);
  const lid = spot((u - 32) / 12, (y - 6.19) / 2.42);
  const orbit = spot((u - 31.4) / 14, (y + 7.7) / 3.41);
  const philtrum = spot(u / 4, (y + 45) / 4.3);
  const chin = spot(u / 21, (y + 90) / 14);
  const bevel = spot((u - 9.5) / 5, (y + 60) / 4);
  const notch = spot((x - 24) / 6, (y - 15) / 1.4);
  const shift = f * (-3.42 * eye + 1.71 * brow - 2.46 * cheek + 1.21 * oval - .81 * lid + 1.12 * orbit +
    1.95 * nose + 3.38 * tip - 2.35 * point + 1.6 * tipPlane - .72 * philtrum + 1.6 * chin - 1.14 * bevel - 1.6 * notch);
  return [x * (1 + .049 * f * oval + .052 * jaw), y * (1 + .039 * oval) - 2.28 * f * nose - 2.5 * f * tipPlane, z + shift];
}

const droop = (a: number): number => 16.1 + 19.4 * Math.cos(a) + 1.36 * Math.sin(2 * a);

function band(o: Out): void {
  const sections = [[-5.2, 0], [1.65, .014], [2.22, .066], [2.51, .26], [2.98, .82], [3.1, 1]];
  const n = o.far ? 36 : 116;
  shell(o, n, sections.length - 1, (a, t) => {
    const [r = 0, q = 0] = sections[Math.round(t * (sections.length - 1))] ?? [];
    const s = Math.sin(a), c = Math.cos(a), erosion = noise(s * 12, c * 14, q * 3);
    const y = droop(a) + q * (22.9 + s * 1.6) + .39 * erosion;
    const w = 73.27 + r + .94 * q + .41 * erosion;
    const d = 90.73 + r - 1.5 * q + .47 * erosion;
    const f = mix(c, Math.max(0, c) ** .72, smooth(0, .43, c));
    const z = -11.73 + f * d;
    return [w * s, y, z];
  }, (a, t) => .995 - .19 * bell(t / .14) - .08 * bell((1 - t) / .14) + .013 * Math.cos(a));
}

// Local centres, approximate radii and turns of the locks across the brow.
// Rotate the cutting direction through each curl, leaving the contour of
// the stone continuous at the boundary between one lock and its neighbour.
const curls = [
  [.34, .161, 14, 2.11], [.623, .221, 14, -2.56], [.924, .158, 12, 2.32],
  [1.17, .281, 13, 2.16], [1.45, .16, 13.8, -1.9], [1.64, .347, 17, 1.63],
  [.48, .45, 16, 2.28], [.801, .437, 14, -1.97], [1.19, .548, 16, -2.3],
  [-.24, .27, 18, -1.48], [-.63, .239, 16, 1.67], [-1.03, .138, 14, -1.92],
  [-1.45, .268, 16, -1.91], [-1.73, .173, 13.6, 1.88], [-.76, .5, 17, 1.99],
  [2, .204, 18, 1.63], [2.45, .347, 15, 2.1], [-2.09, .266, 13, -1.91],
  [2.84, .191, 16, -1.99], [-2.66, .334, 16, 1.86],
] as const;

function stroke(a: number, t: number): number {
  let u = a, v = t;
  for (const [x, y, r, angle] of curls) {
    if (Math.abs(u - x) > .384 || Math.abs(v - y) > .308) continue;
    const du = (u - x) * 85, dv = (v - y) * 121;
    const d = (du * du + dv * dv) / (r * r);
    if (d >= 3.9) continue;
    const theta = angle * Math.exp(-1.12 * d) * smooth(3.9, 2.1, d);
    const s = Math.sin(theta), c = Math.cos(theta);
    u = x + (c * du - s * dv) / 85;
    v = y + (c * dv + s * du) / 121;
  }
  return 16 * u + 3.97 * v + 1.29 * Math.sin(10.7 * v + 2 * u) +
    .52 * Math.sin(13.1 * v + 3 * u - 1.1) + .84 * Math.sin(6 * u + 1.21 * v);
}

/** Continuous etched hair cap. The hairline swells out over the narrow
 * ribbon, then turns at the crown into shallower, finer strokes. */
function crown(o: Out): void {
  const n = o.far ? 60 : 272, steps = o.far ? 10 : 54;
  const shades = new Float32Array(n * (steps + 1));
  shell(o, n, steps, (a, t) => {
    const start = droop(a) + 17;
    const p = t * (Math.PI / 2 - .018), k = Math.cos(p), h = Math.sin(p);
    const y = mix(start, 119.3, h ** 1.17);
    const s = Math.sin(a), c = Math.cos(a);
    // The furrows loop right, back and right again as they reach the band.
    // A second, shallower set of strokes cuts across each lock.
    const flow = stroke(a > Math.PI ? a - TAU : a, t);
    const main = Math.cos(flow);
    const fine = Math.cos(3 * flow + .86 * Math.cos(a * 11 + 5 * t));
    const channel = (1 - smooth(-1, -.41, fine)) * (1 - .17 * main);
    const line = smooth(.01, .13, t) * smooth(.021, .32, k);
    const ridge = (2.21 * main + .77 * fine - .91 * channel - .84 * bell((main + 1) / .32))
      * line * (.43 + .57 * k);
    const breadth = 74.1 + 12.42 * smooth(0, .219, t) + 2.11 * bell((t - .273) / .17);
    const scale = k * (breadth + ridge + .52 * noise(s * 9, t * 9, c * 8));
    const index = Math.round(t * steps) * n + Math.round(a * n / TAU);
    shades[index] = .913 + (.141 * main - .239 * channel) * line - .102 * (1 - line);
    return [scale * s, y + .29 * ridge * h, scale * (1.236 - .073 * c) * c - 10.5];
  }, (a, t) => shades[Math.round(t * steps) * n + Math.round(a * n / TAU)] ?? 1);
}

function lock(o: Out, path: Node[], front: V3): void {
  const n = path.length - 1;
  const taper: Node[] = path.map(([x, y, z, r], j) => {
    const end = j === 0 || j === n;
    const push = end ? 7.69 : 2.26;
    return [x - front[0] * push, y - front[1] * push, z - front[2] * push, end ? 1.31 : r * 1.12];
  });
  const first = o.vertexCount, from = o.idx.length;
  const count = 19, rows = 3 * n;
  sweep(o, taper, {
    front, sides: [6, count], steps: 3, depth: .82,
    shade: (a, t) => .893 + .069 * Math.cos(a) + .128 * Math.cos(6 * a - 1.54 * t),
  });
  if (o.far) return;
  // Work towards each ridge's own centreline. The radial cuts become shallower
  // as the ends disappear into the stone.
  for (let j = 1; j < rows; j++) {
    const t = j / rows;
    for (let k = 0; k < 3; k++) {
      const p = 3 * (first + j * count) + k;
      let mid = 0;
      for (let i = 0; i < count; i++) mid += o.pos[p + 3 * i] ?? 0;
      mid /= count;
      for (let i = 0; i < count; i++) {
        const a = TAU * i / count, furrow = Math.cos(6 * a - 1.54 * t);
        const relief = (.145 * furrow + .052 * Math.cos(3 * a) - .119) * Math.sin(Math.PI * t);
        const d = (o.pos[p + 3 * i] ?? 0) - mid;
        o.pos[p + 3 * i] = mid + d * (1 + relief);
      }
    }
  }
  dressSurface(o, first, from);
}

function sideburns(o: Out, side: number): void {
  const temple: Node[][] = [
    [[43, 28, 65, 3], [54, 23, 57, 5], [64, 20, 46, 6], [66, 21, 38, 5], [65, 25, 34, 2]],
    [[59, 19, 44, 4], [65, 10, 43, 6], [64, 4, 46, 5], [64, 2, 49, 2]],
    [[58, 24, 50, 3], [66, 17, 44, 5], [70, 13, 34, 6], [71, 14, 24, 5], [70, 18, 20, 2]],
    [[70, 23, 36, 5], [73, 14, 30, 6], [72, 6, 23, 6], [70, 1, 26, 5], [68, -3, 32, 3]],
    [[72, 4, 27, 5], [71, -4, 35, 5], [71, -12, 34, 5], [69, -15, 29, 4], [67, -13, 24, 1.4]],
    [[70, 9, 22, 4], [74, 4, 16, 6], [75, -5, 20, 5], [74, -11, 25, 3], [69, -14, 31, 2]],
    [[67, 21, 36, 5], [73, 18, 29, 6], [78, 7, 17, 6], [76, 5, 9, 5], [72, 9, 2, 2]],
    [[70, 14, 22, 2], [76, 10, 8, 7], [75, 11, -8, 7], [75, 6, -16, 5], [73, 1, -21, 2]],
    [[75, 3, 7, 3], [74, 7, -6, 5], [76, 4, -19, 7], [77, -2, -25, 6], [73, -8, -29, 2]],
  ];
  for (const [j, p] of temple.entries()) {
    if (o.far && j % 2) continue;
    lock(o, p.map(([x, y, z, r]) => [x * side, y + 3.4 + (side < 0 ? 1.1 * Math.sin(j) : 0), z, r]), [side, .07, .24]);
  }
}

function nape(o: Out): void {
  for (let i = 0; i <= 10; i++) {
    if (o.far && i % 2) continue;
    const a = Math.PI + (i - 5) * .26, s = Math.sin(a), c = Math.cos(a);
    const t = i % 2 ? -1 : 1;
    const path: Node[] = [[0, 16, 0, 5], [4 * t, 4, 3, 10], [9 * t, -7, 4, 10],
      [3 * t, -19, 5, 9], [-6 * t, -24, 2, 6], [-8 * t, -32, 5, 2]];
    lock(o, path.map(([x, y, z, r]) => [s * (74 + z) + c * x, y - 3.5 * Math.cos(i),
      c * (89 + z) - s * x - 12, r]), [s, .14, c]);
  }
}

export function head(o: Out): void {
  place(o, [-35.5, 1708, 102], turn(-37.5, 17.9, 3.8), 1.166, () => {
    o.part('head', () => {
      const first = o.vertexCount;
      visage(o, {
        sampling: .98, distant: 1.34, polished: true, trace: true,
        width: .998, jaw: -.013, brow: 1.07, bridge: .963,
        parted: .94, bow: .86, smile: -.126, worn: .18, planes,
      });
      if (o.far) for (let i = first; i < o.vertexCount; i++) {
        const x = Math.abs(o.pos[i * 3] ?? 0), y = o.pos[i * 3 + 1] ?? 0, z = o.pos[i * 3 + 2] ?? 0;
        if (z < 38) continue;
        const eye = spot((x - 30) / 17, (y - 1.5) / 5.2);
        const lip = spot(x / 17, (y + 58) / 3.1);
        o.shade[i] = (o.shade[i] ?? 1) * (1 - .33 * eye - .17 * lip);
      }
    });
    o.part('fillet', () => { band(o); });
    o.part('hair', () => {
      crown(o);
      sideburns(o, -1);
      sideburns(o, 1);
      nape(o);
    });
  });
}
