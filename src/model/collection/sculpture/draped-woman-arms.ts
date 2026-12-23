/** Sleeves and the surviving arm. Richter counts six sleeve holes on the
 * figure's right and three on her left, and describes the broken thumb with
 * its later dowel. Only the last two fingers survive complete. */
import { bell, cap, curve, oval, shell, spot, sweep, TAU } from './carve.js';
import type { Out } from './out.js';
import { add, basisFrom, lerp, mad, noise, smooth } from './vec.js';
import type { V3 } from './vec.js';
import { rough, skin } from './draped-woman-cloth.js';

// A cut made obliquely across the upper arm. The sleeve passes below the
// exposed fracture. Its small drilled recess opens through the chipped rim.
const arm = [
  [-308,1369,91,71,66,.784,.52,-.58], [-282,1406,77,79,85,.497,.78,-.48],
  [-252,1456,45,82,90,.35,.83,-.32], [-221,1517,16,84,93,.29,.92,-.21],
  [-200,1578,-2,82,91,.31,.98,-.046], [-166,1631,-7,76,86,.31,1,-.02],
  [-142,1677,-11,71,75,.31,1,-.01], [-123,1703,-18,52,51,.19,1,0],
  [-111,1720,-23,32,31,.079,1,0], [-103,1727,-29,8,12,.1,1,0],
];

function right(o: Out): void {
  const n = o.far ? 20 : 104, m = o.far ? 13 : 64;
  const rows = Array.from({ length: m + 1 }, (_, j) => {
    const q = j / m;
    const at = (i: number): number => curve(arm, q * (arm.length - 1), i);
    const [u,v,w] = basisFrom([at(5),at(6),at(7)], [0,0,1]);
    return { u,v,w,q, centre: [at(0),at(1),at(2)] as V3, r: at(3), d: at(4) };
  });
  o.part('fracture', () => {
    const shades = new Float32Array(n * (m + 1));
    const start = o.grid(n,m + 1,(i,j) => {
      const row = rows[j];
      if (!row) throw Error('Empty sleeve');
      const { u,v,w,q,centre,r,d } = row;
      const a = TAU * i / n, s = Math.sin(a), c = Math.cos(a);
      const height = q * 396;
      const seam = a - TAU + .617 - .149 * Math.cos(9 * q);
      const button = height - 45;
      let pits = 0;
      for (const k of [0,59,116,171,224,276]) {
        pits += spot(seam / .063, (button - k) / 4.1);
      }
      const dist = height - 42 * Math.sin(a + 1.15) - 9 * Math.sin(6 * q + 3 * a);
      const pinch = smooth(.002,.092,q) * smooth(.84,.59,q);
      let tuck = 0;
      for (const stop of [8,32,58,88,116,148,171,193,221,250,282]) {
        const k = dist - stop + 12 * Math.sin(a * 1.62 + stop / 74);
        const broad = (6 + 3 * Math.cos(stop)) * bell((a - 4.74 - .36 * Math.sin(stop)) / .97);
        tuck += pinch * broad * (.83 * bell(k / 9) - .76 * bell((k + 9) / 8.6));
      }
      const cut = smooth(.061,0,q);
      const nick = bell((a - 4.19 - .86 * q) / .141) * smooth(.203,.113,q);
      const bridge = 8 * bell((a - .94) / .72) * smooth(.47,0,q);
      const teeth = 2.7 * noise(11 * s,9 * c) + 3.1 * noise(8 * s,5 * c) + 3.94 * Math.sin(5 * a);
      const k = tuck + bridge + cut * teeth - nick * 14.5 - pits * 6.8 + 3.45 * bell(seam / .123);
      const p = mad(mad(centre,u,(r + k) * s),w,(d + k) * c);
      const flake = rough(...p);
      const dirt = smooth(.14,0,q) * (5 * noise(p[0] / 23,p[1] / 20,p[2] / 20) + 2.36 * flake);
      const end = mad(p,v,dirt);
      const push = (1.25 + 1.53 * cut) * flake * smooth(1,.85,q);
      shades[j * n + i] = 1 - .84 * pits - .6 * nick + .027 * flake + .008 * tuck;
      return mad(mad(end,u,s * push),w,c * push);
    }, { wrap: true, shade: (i,j) => shades[j * n + i] ?? 1 });
    cap(o,start + n * m,n,true);
    o.as('break', () => { dish(o,start,n); });
  });
}

/** Cut across the fracture on a square grid. The radial direction is undefined
 * at the middle of the break, so a fan would pull the wear into a star. */
function dish(o: Out, start: number, size: number): void {
  const n = size / 4;
  const at = (i: number): V3 => {
    const k = 3 * (start + (i + size - Math.floor(n / 2)) % size);
    return [o.pos[k] ?? 0,o.pos[k + 1] ?? 0,o.pos[k + 2] ?? 0];
  };
  const [width,axis,depth] = basisFrom([.784,.52,-.58],[0,0,1]);
  o.grid(n + 1,n + 1,(i,j) => {
    const edge = j === 0 ? i : i === n ? n + j : j === n ? 3 * n - i : i === 0 ? -j : null;
    if (edge !== null) return at(edge);
    const u = 2 * i / n - 1, v = 2 * j / n - 1;
    const r = Math.max(Math.abs(u),Math.abs(v));
    const k = n / 2 / Math.max(r,1e-4);
    const b = Math.abs(v) === r ? (v < 0 ? n / 2 + k * u : n * 2.5 - k * u)
      : (u < 0 ? -n / 2 - k * v : n * 1.5 + k * v);
    const a = TAU * (b - Math.floor(n / 2)) / size;
    const s = 71 * r * Math.sin(a), t = 66 * r * Math.cos(a);
    const p = mad(mad([-308,1369,91],width,s),depth,t);
    const rim = lerp(at(Math.floor(b)),at(Math.floor(b) + 1),b - Math.floor(b));
    const radial = lerp([-308,1369,91],rim,r);
    const mask = smooth(.55,1,r);
    const bite = 18 * spot((s + 25) / 45,(t + 17) / 41)
      + 6 * spot((s - 20) / 28,(t - 19) / 38) - 3.7 * spot((s + 16) / 23,(t - 21) / 18);
    const grit = 6.2 * rough(...p) + 2.3 * noise(s / 9,t / 5);
    return mad(lerp(p,radial,mask),axis,(bite + grit) * smooth(1,.86,r));
  }, { flip: true, shade: (i,j) => .835 + .205 * noise(i * 1.7,j * 1.4) });
}

function left(o: Out): void {
  const profile = [
    [252,1256,11,25,35],[279,1289,9,72,82],[286,1354,8,85,100],
    [287,1431,-6,83,93],[275,1502,-3,86,95],[253,1570,5,87,89],
    [228,1629,11,84,84],[204,1667,16,74,75],[179,1691,17,54,48],[141,1692,13,15,15],
  ];
  const n = o.far ? 16 : 83, m = o.far ? 13 : 57;
  const rows = Array.from({ length:m + 1 }, (_, i) => {
    const at = (j: number): number => curve(profile, (profile.length - 1) * i / m, j);
    return [at(0),at(1),at(2),at(3),at(4)] as const;
  });
  o.part('sleeve', () => {
    skin(o,n,m,(i,j) => {
      const a = TAU * i / n, s = Math.sin(a), c = Math.cos(a);
      const [x,y,z,w,d] = rows[j] ?? [0,0,0,0,0];
      const top = smooth(1692,1616,y);
      const u = y - 42 * s + 13 * c + 7 * Math.sin(a + y * .028);
      let ridge = 0;
      for (const h of [1416,1466,1514,1553]) {
        const t = u - h;
        ridge += 11.2 * bell(t / 18) - 12.3 * bell((t + 13) / 9.4);
      }
      const holes = spot((a - .66) / .07,(y - 1580) / 6)
        + spot((a - .68) / .075,(y - 1628) / 6) + spot((a - .71) / .12,(y - 1668) / 7);
      const bore = spot((a - .925) / .133,(y - 1607) / 13.1);
      const turn = y - 51 * Math.cos(2 * a) + 24 * c;
      const flare = 12 * spot((u - 1322) / 52,(a - 1.7) / .89)
        + 13 * bell((turn - 1402) / 34) - 9 * bell((turn - 1370) / 14) + 15 * bell((turn - 1343) / 27);
      const f = rough(x + w * s, y, z + d * c);
      const r = (flare + ridge + 1.86 * f + 2.5 * Math.cos(11 * a)) * top - 6 * holes - 24 * bore;
      return [x + (w + r) * s, y + f * .83, z + (d + r) * c, 1 - .6 * holes - .91 * bore];
    });
  });
}

function hand(o: Out): void {
  // Face of the stump, knuckles and the remnant of the thumb by the dowel.
  const arm = [
    [271,1317,-14,39,37], [284,1319,38,76,73], [288,1317,116,68,68],
    [292,1304,211,59,53], [297,1291,261,42,45], [307,1299,295,52,51],
    [316,1298,322,44,46], [325,1304,336,33,33], [327,1308,346,20,17],
  ];
  o.part('palm', () => {
    shell(o, o.far ? 14 : 47, o.far ? 9 : 40, (a,t) => {
      const at = (k: number): number => curve(arm, t * (arm.length - 1), k);
      const s = Math.sin(a), c = Math.cos(a);
      const x = at(0) + s * at(3), y = at(1) - c * at(4), z = at(2);
      const f = rough(x,y,z);
      const r = f * (1.63 + 2 * smooth(.68,1,t)) + 3.8 * Math.sin(5 * a + 3 * t)
        + 2.51 * Math.sin(4 * a - .06 * z) - 5 * bell((z - 269) / 16);
      return [x + s * r, y - c * r, z + f * t];
    });
    for (const short of [true,false]) {
      const path = short ? [
        [280,1295,282,13], [273,1278,302,14], [276,1269,323,15],
        [281,1255,330,14], [294,1240,328,11], [303,1245,321,7],
      ] as const : [
        [285,1314,291,15], [283,1303,314,17], [289,1293,339,15],
        [294,1277,346,15], [301,1259,345,14], [310,1251,336,11], [314,1252,328,8],
      ] as const;
      sweep(o,path,{sides:[6,14],steps:4,warp: ([x,y,z]) => add([x,y,z],[rough(y,x,z),1.5 * rough(x,y,z),1.4 * rough(z,x,y)])});
    }
    oval(o,[320,1324,310],[29,26,24],undefined,[6,18]);
    o.as('hole', () => {
      oval(o,[331,1307,345],[12,5,4],undefined,[6,16],([x,y,z]) => [x, y + .45 * x, z - .1 * x]);
    });
  });
}

export function arms(o: Out): void {
  right(o);
  left(o);
  hand(o);
}
