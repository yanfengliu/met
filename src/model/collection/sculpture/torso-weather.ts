/** Surface losses placed against DP-14287-141, DP107603 and DP107604.
 * The abraded areas on the shoulder and flanks differ from the small
 * chips in the polished face. No image pixels are sampled by the model. */
import { spot } from './carve.js';
import type { Out } from './out.js';
import { clamp, noise, smooth } from './vec.js';

// Horizontal and vertical centre, approximate half size, and lean.
const marks = [
  [-117, 671, 9, 9, -.2], [-99, 648, 12, 17, -.27], [-109, 656, 8, 8, -.33],
  [-66, 621, 5, 13, -.29], [-46, 681, 6, 10, -.58], [94, 634, 3.7, 5, -.4],
  [-70, 562, 4, 8, -.24], [-87, 540, 5, 14, -.77], [-53, 539, 8, 5, .46],
  [-31, 524, 8, 14, .13], [-26, 536, 4.5, 9, .33], [-38, 519, 7, 7, -.32],
  [-92, 492, 7, 9, .55], [-127, 442, 7, 11, .44], [-56, 411, 7.3, 7, .1],
  [-74, 368, 6, 19, -.34], [18, 388, 6.4, 12, .74], [-14, 336, 4.8, 3, -.6],
  [-142, 306, 6, 4.7, .3], [-89, 197, 9.5, 8, -.5], [-84, 121, 9, 5, .2],
  [128, 296, 10, 13, -.25], [147, 282, 8, 12, .3],
] as const;

function loss(x: number, y: number, z: number, edge: number): number {
  if (z < 13 || y > 730) return 0;
  let d = 2;
  for (const [cx, cy, w, h, lean] of marks) {
    const v = (y - cy) / h;
    if (Math.abs(v) > 2) continue;
    const u = (x - cx - lean * (y - cy)) / w;
    d = Math.min(d, u * u + v * v);
  }
  return smooth(1.8, .15, d + .69 * edge) * smooth(13, 51, z);
}

function fractures(x: number, y: number, z: number, ny: number): number {
  const u = Math.abs(x);
  if (y > 785 && u < 107) {
    const neck = y - 893 - .15 * (x + 8) + .76 * (z - 18);
    const low = 791 + .59 * Math.abs(x - 4) - .13 * x;
    const w = (x + 9 + .18 * (y - 840)) / 52;
    return Math.max(smooth(-23, -8, neck),
      smooth(0, 6, y - low) * smooth(1.2, .91, Math.abs(w)) * smooth(28, 61, z));
  }
  if (y > 555 && u > 126) {
    const plane = x > 0 ? 623 + .83 * (x - 162) + .16 * z : 625 + .39 * (u - 165) - .11 * z;
    return smooth(140, 166, u) * smooth(607, 627, y) * smooth(16, 3, y - plane);
  }
  if (y > 335) return 0;
  const centre = spot((x + 13) / 26, (y - 248) / 31);
  const l = smooth(-30, 5, x) * smooth(311, 261, y) * smooth(-.19, -.58, ny);
  return Math.max(l, smooth(.16, .44, centre) * smooth(49, 84, z),
    smooth(89, 72, y) * smooth(.17, -.48, ny));
}

function abrasion(x: number, y: number, z: number): number {
  const left = spot((x - 196) / 46, (y - 778 + .61 * (x - 198)) / 49)
    + spot((x - 181) / 26, (y - 667) / 49)
    + spot((x - 222) / 24, (y - 715) / 25);
  const right = .88 * spot((x + 212) / 29, (y - 707 - .69 * (x + 210)) / 63)
    + spot((x + 180) / 36, (y - 638) / 23);
  return (left + right) * smooth(-61, 35, z) + .47 * smooth(125, 69, y);
}

/** A chip must leave all the triangles of its surrounding patch whole.
 * For a triangle, twice its area divided by the longest edge gives the
 * least altitude. Limit radial wear to a fraction of the least incident
 * altitude at each point. This also protects narrow edges of the cuts. */
function margins(o: Out): Float32Array {
  const f = o.idx, p = o.pos;
  const limit = new Float32Array(o.vertexCount).fill(5);
  for (let i = 0; i < f.length; i += 3) {
    const a = 3 * (f[i] ?? 0), b = 3 * (f[i + 1] ?? 0), c = 3 * (f[i + 2] ?? 0);
    const u = (p[b] ?? 0) - (p[a] ?? 0), v = (p[b + 1] ?? 0) - (p[a + 1] ?? 0);
    const w = (p[b + 2] ?? 0) - (p[a + 2] ?? 0);
    const x = (p[c] ?? 0) - (p[a] ?? 0), y = (p[c + 1] ?? 0) - (p[a + 1] ?? 0);
    const z = (p[c + 2] ?? 0) - (p[a + 2] ?? 0);
    const area = (v * z - w * y) ** 2 + (w * x - u * z) ** 2 + (u * y - v * x) ** 2;
    const span = Math.max(u * u + v * v + w * w, x * x + y * y + z * z,
      (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2);
    const d = .39 * Math.sqrt(area / span);
    for (const k of [a / 3, b / 3, c / 3]) if ((limit[k] ?? 0) > d) limit[k] = d;
  }
  return limit;
}

/** Give the exposed fracture faces a slightly irregular grain without
 * changing the shared boundary. Accumulate the new normals on the stone. */
function recalculate(o: Out): void {
  const p = o.pos, n = o.nor, ix = o.idx;
  const sum = new Float64Array(p.length);
  for (let j = 0; j < ix.length; j += 3) {
    const a = 3 * (ix[j] ?? 0), b = 3 * (ix[j + 1] ?? 0), c = 3 * (ix[j + 2] ?? 0);
    const dx = (p[b] ?? 0) - (p[a] ?? 0), dy = (p[b + 1] ?? 0) - (p[a + 1] ?? 0);
    const dz = (p[b + 2] ?? 0) - (p[a + 2] ?? 0);
    const ex = (p[c] ?? 0) - (p[a] ?? 0), ey = (p[c + 1] ?? 0) - (p[a + 1] ?? 0);
    const ez = (p[c + 2] ?? 0) - (p[a + 2] ?? 0);
    for (const i of [a, b, c]) {
      sum[i] = (sum[i] ?? 0) + dy * ez - dz * ey;
      sum[i + 1] = (sum[i + 1] ?? 0) + dz * ex - dx * ez;
      sum[i + 2] = (sum[i + 2] ?? 0) + dx * ey - dy * ex;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = sum[i] ?? 0, y = sum[i + 1] ?? 0, z = sum[i + 2] ?? 0;
    const l = Math.hypot(x, y, z);
    n[i] = Math.fround(x / l);
    n[i + 1] = Math.fround(y / l);
    n[i + 2] = Math.fround(z / l);
  }
}

export function weather(o: Out): { rough: number[]; ochre: number[] } {
  const rough: number[] = [], ochre: number[] = [];
  const allowed = o.far ? undefined : margins(o);
  for (let i = 0; i < o.vertexCount; i++) {
    const k = 3 * i, x = o.pos[k] ?? 0, y = o.pos[k + 1] ?? 0, z = o.pos[k + 2] ?? 0;
    const ny = o.nor[k + 1] ?? 0;
    const broad = noise(x / 57, y / 71, z / 56), cloud = noise(x / 22, y / 24, z / 17);
    const worn = noise(x / 9, y / 11, z / 10);
    const grain = noise(x / 3.4, y / 3.2, z / 3.6), fleck = noise(x / 1.7, y / 1.4, z / 1.7);
    const crack = fractures(x, y, z, ny);
    const pits = loss(x, y, z, grain + .63 * fleck);
    const stain = abrasion(x, y, z);
    const patches = smooth(.34, .94, stain + .45 * worn + .46 * grain) * smooth(.07, .38, stain);
    const plane = spot((x - 204) / 27, (y - 683 - .36 * (x - 204)) / 15) * smooth(-6, 15, z);
    const band = Math.max(crack, pits, patches * (1 - .96 * plane));
    const neck = smooth(773, 839, y);
    const rimShade = smooth(141, 196, Math.abs(x)) * smooth(583, 641, y) * smooth(852, 786, y)
      + .66 * smooth(215, 75, y) + .41 * smooth(351, 264, y) * smooth(20, 113, x);
    const chest = smooth(47, 85, z) * spot((x - 72) / 83, (y - 730) / 75);
    const pigment = .49 * cloud + .35 * broad + .23 * worn + .7 * rimShade + .32 * stain;
    // Gold cast at the edges turning grey inside the chips.
    ochre.push(clamp(pigment - .86 * pits - .8 * neck * crack - .49 * patches, -1, 1));
    const back = smooth(22, -99, z);
    const shade = .067 * broad + .081 * cloud + .074 * worn + .065 * grain + .051 * fleck;
    const cavity = spot((x + 1) / 6.5, (y - 435) / 4.1) * smooth(60, 98, z);
    const tip = spot((x - 106) / 5.1, (y - 681) / 5.3) * smooth(66, 91, z);
    o.shade[i] = clamp(.94 + shade * (o.far ? .59 : 1) - .46 * cavity - .34 * tip
      - .131 * back - .079 * stain - (.26 + .34 * neck) * crack - .14 * patches - .26 * pits
      - .17 * rimShade + .11 * chest + .14 * plane + band * (.29 * grain + .38 * fleck), .21, 1.14);
    rough.push(.409 + .042 * cloud + .065 * worn + .32 * band + .104 * back + .038 * rimShade);
    if (o.far) continue;
    const stretch = 1 - .62 * neck - .16 * rimShade;
    const scar = 1.37 * worn + .86 * grain + .76 * fleck;
    const rasp = back * .19 * noise(.104 * x + .081 * y + broad, y / 46, z / 31);
    const limit = allowed?.[i] ?? 0;
    const d = clamp(.142 * cloud + .073 * worn + .041 * grain + rasp
      + stretch * (scar * band - 2.9 * pits - 1.3 * patches), -limit, limit);
    // The top of the diagonal thigh fracture has a sharp arris. Cut
    // across it in a common direction so neither lip is folded back.
    const rim = smooth(75, 114, x) * smooth(334, 298, y) * smooth(-28, 21, z);
    const l = d * (1 - rim);
    o.pos[k] = Math.fround(x + l * (o.nor[k] ?? 0) + d * rim * .39);
    o.pos[k + 1] = Math.fround(y + l * ny - d * rim * .27);
    o.pos[k + 2] = Math.fround(z + l * (o.nor[k + 2] ?? 0) + d * rim * .225);
  }
  if (!o.far) recalculate(o);
  return { rough, ochre };
}
