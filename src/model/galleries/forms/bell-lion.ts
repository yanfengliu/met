/** The Met 2016.3, probably John Bell. Millimetres along the profile in DP-1666-003, face to +Z before the turn. */
import { mix, noise, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint } from './cast.js';

const glaze = (hex: string, under: string): Paint => ({ hex, under, rough: 0.29, metal: 0, age: 'glaze' });
const honey = glaze('#df9150', '#93482b'), ochre = glaze('#edac62', '#a5592a'), clay: Paint = { ...honey, hex: '#dec095', age: 'clay', rough: 0.83 };
const brown = glaze('#66341d', '#371b13'), dark = glaze('#321b15', '#241211'), amber = glaze('#914c28', '#532512'), cut = glaze('#281512', '#170c0b');
const mottled = (_i: number, _j: number, [x, y, z]: V3): number => 0.94 + 0.27 * noise(x / 13, y / 11, z / 15) + 0.12 * noise(x / 4, y / 6, z / 4);
const circle = Math.PI * 2;
type Courses = readonly (readonly [height: number, half: number, back: number, front: number])[];

/** Sections through the clay. A leg can lean out from the shoulder and broaden again at the toes. */
function section(rows: Courses, i: number, a: number, rise = 0): V3 {
  const k = Math.floor(i), p = rows[k] ?? [0, 0, 0, 0], q = rows[k + 1] ?? p, t = i - k;
  const back = mix(p[2], q[2], t), front = mix(p[3], q[3], t);
  return [(mix(p[1], q[1], t) + rise) * Math.sin(a), mix(p[0], q[0], t), (front + back) / 2 + ((front - back) / 2 + rise) * Math.cos(a)];
}

function body(cast: Cast): void {
  // Cross sections from the haunch to the breast.
  const bodyRows: Courses = [
    [-105, 0, 91, 91], [-103, 14, 74, 108], [-98, 25, 64, 117], [-88, 34, 57, 122],
    [-76, 36, 58, 122], [-61, 33, 60, 115], [-48, 30, 61, 113], [-32, 29, 60, 112],
    [-15, 31, 57, 113], [2, 36, 51, 117], [16, 42, 47, 127], [35, 45, 46, 135],
    [50, 40, 52, 122], [61, 31, 65, 103], [65, 0, 85, 85],
  ];
  cast.use(honey).lattice(bodyRows.length, 16, (i, j) => {
    const [x, z, y] = section(bodyRows, i, j * circle / 16);
    return [x, y, z];
  }, { wrap: true, flip: true, shade: mottled });

  const fore: Courses = [
    [0, 0, 64, 64], [0, 14.5, 49, 81], [2, 15, 48, 81], [7, 15, 46, 77], [13, 14, 44, 71],
    [26, 13, 39, 66], [40, 15, 30, 64], [55, 19, 18, 64], [68, 21, 10, 62], [86, 17, 16, 56],
  ];
  const hind: Courses = [
    [0, 0, -81, -81], [0, 13, -95, -65], [2, 14, -96, -64], [7, 14, -96, -66], [13, 13, -96, -69],
    [26, 12, -96, -70], [40, 14, -97, -67], [55, 16, -99, -63], [71, 18, -99, -57], [89, 15, -93, -60],
  ];
  for (const side of [-1, 1]) for (const rows of [fore, hind]) {
    const paw = (i: number, a: number, rise = 0): V3 => {
      const [x, y, z] = section(rows, i, a, rise);
      return [x + side * (rows === fore ? 33 - 0.0021 * y * y : 29 - 0.0022 * y * y), y, z + side * (rows === fore ? 3 : -2)];
    };
    cast.use(honey).grid(rows.length, 12, (i, j) => paw(i, j * circle / 12), {
      wrap: true, shade: mottled, paint: (i, j) => i <= 2 && (j < 2 || j > 10) && side < 0 ? clay : honey,
    });
    // Three short impressions separate the toes at the blunt end of each foot.
    for (const a of [-0.51, 0, 0.51]) cast.use(brown).grid(3, 2, (i, j) => paw(2 + i, a + (j - 0.5) * (0.145 - 0.056 * i), 0.03));
  }
}

function tail(cast: Cast): void {
  // The tail makes a full handle. Its brush doubles back over the loin.
  cast.use(honey).stem([
    [0, 95, -84], [0, 114, -89], [0, 132, -90], [1, 155, -83], [3, 169, -66], [3, 172, -46],
    [2, 166, -30], [0, 153, -23], [-1, 136, -26], [-2, 122, -37], [-2, 119, -53],
  ], [17, 15, 13, 12, 11, 10, 9, 9, 8.5, 8, 7], 11, { front: [1, 0, 0] }, 2);
  cast.use(brown).grid(7, 16, (i, j) => {
    const t = i / 6, a = circle * j / 16 + 0.35 * Math.sin(i), r = (9 + Math.cos(8 * a - 2.8 * Math.sin(i))) * Math.sin(Math.PI * t) ** 0.7;
    return [r * Math.sin(a) - 2, 120 + 5 * Math.sin(Math.PI * t) + r * Math.cos(a), -39 - 36 * t];
  }, { wrap: true, paint: (_i, j) => j % 2 === 0 ? amber : dark });
}

// The mane hangs low over the breast but opens above the muzzle. Pinched locks are laid over one another in two courses.
const mane: Courses = [
  [42, 0, 34, 34], [48, 22, 16, 59], [57, 34, 2, 70], [70, 41, -6, 79], [85, 46, -10, 87],
  [101, 51, -12, 92], [116, 52, -10, 91], [132, 50, -7, 82], [146, 47, -3, 77], [160, 43, 3, 73],
  [171, 37, 9, 71], [180, 29, 16, 67], [186, 19, 25, 59], [190, 9, 33, 48], [191, 0, 41, 41],
];
function locks(cast: Cast): void {
  cast.use(dark).grid(mane.length, 20, (i, j) => section(mane, i, j * circle / 20), { wrap: true });
  for (const top of [false, true]) {
    const count = top ? 15 : 16;
    for (let k = 0; k < count; k += 1) {
      const phi = (k + (top ? 0.33 : 0)) * circle / count, wave = k * 2.31 + (top ? 0.8 : 0);
      const low = (top ? 5 : 1.25) + 0.77 * Math.sin(wave), high = (top ? 13.25 : 7.6) + 0.31 * Math.cos(wave);
      cast.lattice(8, 9, (i, j) => {
        const t = i / 7, u = (j - 4) / 4, curl = Math.sin(7.4 * t + wave), bend = (0.147 * curl + 0.055 * Math.cos(4 * t - wave)) * (top ? 1 : 0.76);
        const row = mix(low, high, t) + u * 0.24 * curl * Math.sin(Math.PI * t), a = phi + bend + u * (0.26 - 0.1 * Math.cos(t * circle));
        const ridge = Math.sin(Math.PI * t) ** 0.45 * (1 - u * u) * (6.2 - 1.75 * Math.cos(Math.PI * j) + 1.1 * Math.sin(wave));
        const [x, y, z] = section(mane, row, a, ridge - 1.5);
        const earWell = ((y - 159) / 16) ** 2 + ((z - 33) / 13) ** 2;
        return [x * (1 - 0.14 * Math.max(0, 1 - earWell)), y, z];
      }, { shade: mottled, paint: (_i, j) => j % 2 === 0 ? dark : (k + j) % 3 === 0 ? amber : brown });
    }
  }
  // A single rolled lock over the bridge of the nose in the frontal detail DP-1666-005.
  const curl = Array.from({ length: 12 }, (_, i): V3 => {
    const a = 2.3 + i * 0.69, r = 9.4 - 0.72 * i, y = r * Math.sin(a);
    return [r * Math.cos(a) - 1, 177 + y, 72.8 - 0.67 * y - 0.034 * y * y];
  });
  cast.use(brown).bar(curl, [1, 2, 2.5, 2.4, 2.4, 2.4, 2.3, 2.1, 2, 1.8, 1.45, 1], 6);
}

/** An upright, hollow ear on each side of the mane, with the same honey glaze as the feet inside the rim. */
function ear(cast: Cast, side: number): void {
  const bowl: Courses = [[0, 16, -7, -7], [0, 14, 1, 1], [0, 12, 3.7, 3.7], [0, 9, 4.1, 4.1], [0, 6, 2.3, 2.3], [0, 0, 1, 1]];
  cast.lattice(bowl.length, 14, (i, j) => {
    const a = circle * j / 14, [z, , ledge] = section(bowl, i, a), [y] = section(bowl, i, a + Math.PI / 2);
    return [side * (48 + ledge - y * 0.33), 159 + y, 33 + z * (0.69 - y * 0.01) - y * 0.03];
  }, { wrap: true, flip: side < 0, shade: mottled, paint: (i, j) => i <= 1 ? dark : i === 2 || (i === 3 && (j < 2 || j > 11)) ? amber : i === 3 ? honey : cut });
}

// The square lower jaw, the teeth and the recess between them share one section all the way around the face.
const muzzle: Courses = [
  [110, 0, 79, 79], [113, 22, 69, 94], [117, 28, 63, 99], [120, 31, 60, 100], [121, 30, 59, 98],
  [124.4, 30, 59, 98], [124.7, 30, 59, 95], [127.3, 30, 59, 95], [127.6, 30, 59, 99], [131, 31, 59, 99],
  [134, 33, 58, 101], [142, 35, 54, 101], [150, 37, 51, 99], [157, 37, 48, 94],
  [162, 36, 45, 85], [168, 32, 42, 75], [173, 27, 43, 66], [176, 0, 50, 50],
];
const lip = (i: number, a: number, raise = 0): V3 => {
  const [x, y, z] = section(muzzle, i, a, raise);
  return [x, y + 2.4 * Math.sin(a) ** 2 * Math.min(1, i, muzzle.length - 1 - i), z];
};

function face(cast: Cast): void {
  cast.grid(muzzle.length, 24, (i, j) => lip(i, j * circle / 24), { wrap: true, shade: mottled, paint: (i) => i === 6 || i === 7 ? cut : ochre });
  // The teeth are incised into the lip. The two rows do not quite register.
  for (let n = -8; n <= 8; n += 1) for (const i of [4, 8]) {
    const a = n * 0.138 + (i === 8 ? 0.035 : 0) + Math.sin(n * 5) * 0.01;
    cast.use(brown).grid(2, 2, (s, j) => lip(i + s, a + (j - 0.5) * (i + s === 5 || i + s === 8 ? 0.042 : 0.015), 0.06));
  }
  // Ridge between two squinting eyes, ending in paired nostrils.
  cast.use(ochre).stem([[0, 164, 77], [0, 159, 91], [0, 151, 99], [0, 147, 100]], [4, 5.6, 7.5, 7.2], 10, { flat: 0.8 }, 2);
  for (const side of [-1, 1]) {
    cast.use(cut).ball([side * 2.4, 147.5, 105], [2, 2.35, 1.15], 8, 4);
    cast.use(honey).bar([lip(13.96, side * 0.12), lip(14.16, side * 0.39), lip(13.85, side * 0.78)], [0.6, 2.3, 0.44], 6);
    cast.use(brown).bar([lip(13.7, side * 0.22), lip(13.83, side * 0.38, 0.7), lip(13.87, side * 0.49, 0.8), lip(13.71, side * 0.65)], [0.35, 1.65, 1.55, 0.26], 7);
    // A separate pinched and combed pad over each corner of the grin.
    cast.grid(9, 14, (i, j) => {
      const t = i / 8, a = circle * (j / 14 + 0.024 * Math.sin(6 * t)), r = (8 - 1.13 * Math.cos(Math.PI * j)) * Math.sin(Math.PI * t) ** 0.55;
      const [x, y, z] = lip(10.02 + 1.07 * Math.sin(2.74 * t), side * (0.15 + 1.21 * t));
      return [x + side * 0.6 * r * Math.cos(a), y + r * Math.sin(a), z + r * Math.cos(a)];
    }, { wrap: true, flip: side > 0, paint: (_i, j) => j % 2 === 0 ? amber : dark });
  }
}

export function bellLion(cast: Cast): void {
  cast.put([0, 0, 0], rotY(76), 0.001, () => {
    body(cast);
    tail(cast);
    locks(cast);
    ear(cast, -1);
    ear(cast, 1);
    face(cast);
  });
}
