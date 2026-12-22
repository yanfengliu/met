/** Modelled planes of the chest, obliques, legs and bony landmarks. */
import { dressSurface } from './barnard-finish.js';
import { bell, spot } from './carve.js';
import type { Out } from './out.js';
import { noise, smooth } from './vec.js';

function trunk(o: Out, i: number, x: number, y: number, z: number): void {
  const axis = -9 + Math.min(0, y - 1313) * .131 + 6 * bell((y - 1204) / 105);
  const q = x - axis, u = Math.abs(q), side = Math.sign(q);
  const h = y + q * (.098 - .17 * smooth(1194, 1511, y));
  const mask = smooth(856, 969, y) * smooth(222, 166, u);
  if (!mask) return;
  let d: number;
  if (z < 38) {
    const spine = spot(q / 17, (h - 1285) / 245);
    const scapula = spot((u - 90) / 39, (h - 1435 + .8 * (u - 80)) / 76);
    const bone = spot((u - 64) / 18, (h - 1445) / 78);
    const flex = spot((u - 44) / 24, (h - 1232) / 122);
    const dimples = spot((u - 58) / 12, (h - 1096) / 15);
    d = smooth(29, -61, z) * (6 * spine - 7 * scapula + 4 * bone - 5 * flex + 6 * dimples);
  } else {
    const n = x + 29 - .12 * (y - 1140);
    const navel = spot(n / 10.89, (y - 1142 - n * .169) / 5.96);
    const lip = spot(n / 15, (y - 1134 - n * .151) / 6.2);
    const lower = spot(q / 11.5, (h - 1199) / 74);
    const arch = 1292 - .153 * u - u * u * .00274;
    const ridge = spot((h - arch) / 21, (u - 50) / 84);
    const dip = spot((h - arch + 23) / 16, (u - 58) / 70);
    const waist = spot((h - 1210 + .18 * u) / 11, (u - 52) / 63);
    const iliac = 101 + (h - 1100) * .23;
    const flank = spot((u - iliac) / 16, (h - 1110) / 75);
    const sternum = spot((q - 4) / 11.4, (h - 1394) / 89);
    const shelf = 1312 + .0054 * (u - 62) ** 2 + 6 * side;
    const roll = spot((h - shelf - 40) / 26, (u - 81) / 74);
    const under = spot((h - shelf) / 12, (u - 78) / 59);
    const axilla = spot((u - 160 - (h - 1394) * .61) / 16, (h - 1418) / 60);
    const ridgeX = side < 0 ? -118 : 80, ridgeY = side < 0 ? 1343 : 1351;
    const seam = 966 + .00359 * q * q;
    const tuck = spot((h - seam) / 8.4, (u - 70) / 54);
    const hip = spot((h - 1059 + .096 * u) / 12, (u - 153) / 42);
    const crease = spot((u - 102 - .23 * (h - 1097)) / 10, (h - 1060) / 62);
    const clavicular = spot((u - (h - 1420) * .52 - 72) / 34, (h - 1497) / 52);
    const boss = spot((x - ridgeX) / 7.5, (y - ridgeY) / 7);
    const collar = spot((h - 1524 - .35 * u + .00125 * u * u) / 8.7, (u - 87) / 70);
    const rib = spot((u - 152) / 28, (h - 1333 + .56 * (u - 156)) / 66);
    const riblets = Math.cos((h - .57 * (u - 152)) * .175) * rib;
    const cords = spot((u - (h - 1512) * .56) / 12, (h - 1565) / 48);
    d = smooth(38, 109, z) * (-13.3 * navel + 4.71 * lip - 9.61 * lower +
      8.11 * ridge - 3.27 * dip - 4.11 * waist - 5.31 * flank - 8.42 * sternum -
      3.38 * under - 7.97 * axilla + 5.79 * boss + 7 * collar + 1.63 * riblets + 7 * cords -
      8 * tuck - 4 * hip - 3.6 * crease + 9 * clavicular - 6.67 * roll);
    o.shade[i] = 1 - smooth(90, 142, z) * (.414 * navel + .113 * lower + .128 * under +
      .087 * waist + .074 * sternum + .08 * flank + .088 * tuck + .063 * hip + .056 * axilla);
  }
  o.pos[3 * i + 2] = z + mask * d;
}

function legs(o: Out, i: number, x: number, y: number, z: number): void {
  const left = x > -45, s = left ? 1 : -1;
  const centre = left ? 59 - 20 * smooth(741, 174, y) : -144 + 39 * smooth(365, 105, y);
  const u = (x - centre) * s, h = y + (left ? 35 : 0);
  const front = smooth(-.08, .79, o.nor[i * 3 + 2] ?? 0);
  const shin = spot((u - 7 + .059 * (h - 386)) / 13, (h - 329) / 146);
  const knee = spot((u - 12) / 30, (h - 517) / 32);
  const patella = spot((u - 13) / 34, (h - 491 + .32 * u) / 11);
  const fold = spot((u + .63 * (h - 675) - 25) / 18, (h - 644) / 78);
  const quad = spot((u - 27) / 47, (h - 778) / 175);
  const thigh = spot((u - 38) / 22, (h - 854 + .91 * u) / 141);
  const channels = spot((u + 7) / 15, (h - 368) / 91);
  const d = (7 * shin + 9 * knee - 8 * patella - 6 * fold + 8 * quad - 5 * thigh) * front;
  o.pos[3 * i + 2] = z + d + 4 * channels * (1 - front);
}

/** Resolve the small three-cornered gouge and the navel on the same skin
 * as their surroundings. Split both incident faces at each selected edge. */
function refine(o: Out, first: number, from: number): void {
  const count = o.vertexCount, cuts = new Map<number, number>();
  const mark = new Uint8Array(count);
  for (let i = first; i < count; i++) {
    const x = o.pos[3 * i] ?? 0, y = o.pos[3 * i + 1] ?? 0, z = o.pos[3 * i + 2] ?? 0;
    if ((Math.abs(x + 429) < 16 && Math.abs(y - 1311) < 19 && z > 165) ||
        (Math.abs(x + 29) < 16 && Math.abs(y - 1141) < 18 && z > 142)) mark[i] = 1;
  }
  function edge(a: number, b: number): number {
    const key = count * Math.max(a, b) + Math.min(a, b);
    const cached = cuts.get(key);
    if (cached !== undefined) return cached;
    const mid = (v: number[], k: number): number => ((v[3 * a + k] ?? 0) + (v[3 * b + k] ?? 0)) / 2;
    const id = o.vertex(mid(o.pos, 0), mid(o.pos, 1), mid(o.pos, 2), mid(o.nor, 0), mid(o.nor, 1), mid(o.nor, 2));
    o.roleOf[id] = o.roleOf[a] ?? 0;
    cuts.set(key, id);
    return id;
  }
  const end = o.idx.length;
  for (let j = from; j < end; j += 3) {
    const a = o.idx[j] ?? 0, b = o.idx[j + 1] ?? 0, c = o.idx[j + 2] ?? 0;
    if (!mark[a] && !mark[b] && !mark[c]) continue;
    const [p, q, r] = mark[a] ? [a, b, c] as const : mark[b] ? [b, c, a] as const : [c, a, b] as const;
    const l = edge(p, q), n = edge(p, r);
    o.idx[j] = p;
    o.idx[j + 1] = l;
    o.idx[j + 2] = n;
    if (mark[q] || mark[r]) {
      const m = edge(q, r);
      o.tri(l, q, m);
      o.tri(m, r, n);
      o.tri(l, m, n);
    } else {
      o.tri(l, q, r);
      o.tri(r, n, l);
    }
  }
}

function fracture(o: Out, i: number, x: number, y: number, z: number): void {
  const f = noise(x * .278, y * .443, z * .3);
  const h = y - 1311, u = x + 429 + .37 * h;
  const gouge = Math.max(.83 * Math.abs(u) - .29 * h, h + .4 * u, -h * .762);
  const chip = smooth(10.6, 6.9, gouge + 1.15 * f) * smooth(164, 176, z);
  const centre = smooth(1406, 1428, y) * spot((x + 475) / 13, (z - 181) / 12);
  const plane = 222.4 - .535 * (y - 1372) + .37 * Math.abs(x + 448 + .24 * (y - 1381));
  const cut = Math.max(0, z - plane);
  const broken = smooth(1365, 1382, y) * smooth(-2, 5, z - plane);
  const erosion = f * (broken * smooth(1434, 1414, y) + .73 * chip);
  o.pos[i * 3 + 1] = y - 7.64 * centre + .791 * erosion;
  o.pos[i * 3 + 2] = z - chip * (9.48 - .33 * u + .169 * h) - .732 * cut + 1.21 * erosion;
  o.shade[i] = 1 - (.138 + .031 * h) * chip - .71 * centre + .27 * erosion + .029 * broken;
}

// Local coordinates across the planted instep. Rubbed oval nail plates and
// the shallow grooves between the tendons are cut into the same surface.
function instep(o: Out, i: number, x: number, y: number, z: number): number {
  const u = .986 * (x + 106) + .166 * (z - 39);
  const v = -.166 * (x + 106) + .986 * (z - 39);
  const upper = smooth(.23, .86, o.nor[3 * i + 1] ?? 0);
  if (!upper || v < 48) return 0;
  const channels = bell((v - 123) / 47) * (bell((u - 26) / 5) + bell((u - 6) / 5) + bell((u + 13) / 5));
  let depth = -2.37 * channels, shade = .061 * channels;
  if (v > 146) {
    const toe = u > 32 ? [47, 207, 12] : u > 4 ? [16.6, 199, 8.4] :
      u > -17 ? [-7.4, 192, 7.46] : u > -39 ? [-29.4, 181, 6.22] : [-48.8, 169, 5.21];
    const [cx = 0, cz = 0, radius = 1] = toe;
    const a = (u - cx) / radius, b = (v - cz) / (.84 * radius);
    const s = a ** 4 + b ** 4;
    const rim = bell((s - .92) / .73);
    depth += .83 * smooth(1.2, .39, s) - 1.37 * rim;
    shade += .173 * rim;
  }
  o.shade[i] = (o.shade[i] ?? 1) * (1 - shade * upper);
  return depth * upper;
}

export function modelPlanes(o: Out, first: number, from: number): void {
  if (!o.far) refine(o, first, from);
  for (let i = first; i < o.vertexCount; i++) {
    const x = o.pos[3 * i] ?? 0, y = o.pos[3 * i + 1] ?? 0, z = o.pos[3 * i + 2] ?? 0;
    const joint = x < -45 ? 465 - .16 * (x + 138) : 584 + .18 * (x - 68);
    const arm = x < -249 + .29 * (y - 1457) || x > 264 - .26 * (y - 1500);
    if (y < joint || y > 1618 - .17 * z || (arm && y > 1183)) o.roleOf[i] = 0;
    if (y > 851 && Math.abs(x) < 269) trunk(o, i, x, y, z);
    else if (y < 924 && y > 101) legs(o, i, x, y, z);
    else if (x < -377 && y > 1231) fracture(o, i, x, y, z);
    if (y < 111) {
      // The toes remain one piece with the heel. Settle their lower planes
      // into the bed while preserving the lifted heel and the arch.
      const pressure = smooth(56, 26, y);
      const contact = x < -23
        ? -smooth(125, 187, z) * (11.3 + 3.41 * smooth(-127, -164, x))
        : smooth(95, 169, x) * (5.1 - 11.6 * smooth(-109, -156, z));
      const bed = x < -23 ? 2.5 : 22;
      const detail = x < -23 && !o.far ? instep(o, i, x, y, z) : 0;
      // Lower the ball of the turned foot, leaving the lifted heel intact.
      // The five carved ends turn up slightly where they run onto the slab.
      const v = .906 * (x - 19) + .423 * (z + 194);
      const settle = x > -23 ? 16.7 * smooth(65, 136, v) * smooth(188, 149, v) * smooth(111, 38, y) : 0;
      if (x < -23) {
        const u = .986 * (x + 106) + .166 * (z - 39);
        const tip = smooth(183, 242, z) * smooth(68, 22, y);
        o.pos[3 * i] = x - tip * (u * .104 - 4.24 * smooth(-28, -53, u));
        o.pos[3 * i + 2] = z - tip * (12.2 * smooth(26, 43, u) - 2.8);
      }
      o.pos[3 * i + 1] = Math.max(bed + y * .13, y + pressure * contact + detail - settle);
    }
  }
  dressSurface(o, first, from);
}
