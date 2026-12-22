/** A small, close-cropped head. Pencil-in the brows and the mouth on the
 * continuous skin. Both eyes have drilled dark centres. */
import { bell, curve, oval, place, spot, TAU, turn } from './carve.js';
import { blend } from './diskos-neck.js';
import type { Out } from './out.js';
import { add, lerp, noise, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Height from the eyes, width, front and back extents. The lower rings
// follow the small projecting chin and sweep back into the neck.
const contour = [
  [-14.98, 8.97, 10.56, -9.28], [-14.51, 9.06, 11.52, -9.37],
  [-13.52, 9.03, 12.84, -9.54], [-11.48, 9.16, 13.13, -9.87],
  [-9.83, 9.24, 12.77, -10.16], [-8.44, 9.38, 12.94, -10.34],
  [-7.63, 9.61, 13.09, -10.51], [-6.85, 9.82, 13.13, -10.71],
  [-5.97, 10.1, 13.17, -10.87], [-5.31, 10.28, 13.11, -11.11],
  [-4.63, 10.48, 13.02, -11.38], [-3.56, 10.66, 13.16, -11.62],
  [-2.32, 10.87, 13.28, -11.92], [-1.06, 11, 13.51, -12.44],
  [.06, 11.09, 13.65, -12.91], [1.04, 11.15, 13.97, -13.14],
  [2.55, 11, 14.37, -13.4], [4.13, 11.18, 14.7, -13.64],
  [5.77, 11.43, 14.66, -13.79], [7.51, 11.91, 14.38, -13.48],
  [9.84, 11.54, 13.72, -12.76], [12.01, 10.15, 12.58, -11.53],
  [13.84, 8.15, 10.18, -9.34], [15.23, 5.92, 7.01, -6.56],
  [15.97, 3.2, 3.77, -3.37], [16.24, .83, .95, -.72],
];

function expression(x: number, y: number): readonly [number, number] {
  const u = Math.abs(x);
  const nose = 1.19 + .008 * (y - .35) ** 2;
  const bridge = smooth(-5.35, -3.62, y) * smooth(3.49, -1.29, y);
  const nostril = spot((u - 1.23) / .52, (y + 4.61) / .37);
  const wing = spot((u - 1.59) / .66, (y + 4.16) / .79);
  const tip = spot(x / 1.21, (y + 4.31) / .89);
  const line = y + 7.65 + .056 * x * x - .19 * bell(x / .94);
  const mouth = bell((x / 3.52) ** 2);
  const brow = 1.54 + .25 * u - .029 * u * u;
  const v = y - .052 * u + .32;
  const e = (u - 4.36) / 2.92;
  const top = 1.02 - .97 * e * e, bottom = -.89 + .84 * e * e;
  const edge = bell(e * e * .92);
  const eye = bell(e * e * 1.36) * bell(v / .88);
  const pupil = spot((u - 4.19) / .59, (v + .03) / .55);
  const lid = (bell((v - top - .21) / .44) + .83 * bell((v - bottom + .24) / .46)) * edge;
  const cut = (bell((v - top + .21) / .25) + .79 * bell((v - bottom - .19) / .26)) * edge;
  const crease = bell((v - top - .83) / .37) * edge;
  const corner = spot((e + .94) / .21, (v + .23) / .59);
  const hollow = spot((u - 4.55) / 3.51, v / 1.63);
  const cheek = spot((u - 5.61) / 2.28, (y + 2.39 - .18 * u) / 1.71);
  const philtrum = spot(x / .58, (y + 5.88) / .91);
  const seam = smooth(4.39, 2.97, u) * bell(line / .25);
  const pout = (1.05 * bell((line - .59) / .53) + .94 * bell((line + .74) / .66)) * mouth;
  const z = 2.97 * bridge * bell(x / nose) + .93 * tip + .69 * wing - .74 * nostril
    + .79 * bell((y - brow) / .92) * bell((u - 3.92) / 4.06)
    - 1.37 * hollow + .91 * lid - .45 * crease + 1.11 * eye - 1.06 * pupil - .31 * corner - .24 * cut
    - .28 * philtrum + .77 * cheek + pout - .82 * seam - .56 * spot(x / 2.73, (y + 9.54) / .69)
    - .52 * spot((u - 4.78) / .95, (y + 7.6) / 2.4)
    - 1.39 * spot((u - 5.47) / 2.36, (y + 12.13) / 2.88);
  const shade = (1 - .95 * Math.min(1, 1.77 * pupil)) * (1 - .58 * seam)
    * (1 - .33 * nostril) * (1 - .26 * crease - .38 * corner - .42 * cut);
  return [z, shade];
}

const origin: V3 = [-9.12, 216.35, -5.02];
const basis = turn(-31.4, .8, 4.2);
const stations = [0, 1, 2, 2.53, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 9, 9.5, 10, 10.5, 11, 11.5, 12,
  12.5, 13, 13.35, 13.69, 14, 14.33, 14.67, 15, 15.5, 16, 16.5, 17, 17.5, 18, 18.5, 19, 20, 21, 22, 23, 24, 25];

function face(o: Out, rim: readonly number[]): void {
  const n = rim.length;
  const rows = (o.far ? contour.map((_, i) => i) : stations).map(row => {
    const [y, w, f, b] = [0, 1, 2, 3].map(k => curve(contour, row, k));
    return [y ?? 0, w ?? 0, f ?? 0, b ?? 0] as const;
  });
  const colours: number[] = [];
  const first = o.grid(n, rows.length, (i, j) => {
    const [y, w, f, b] = rows[j] ?? [0, 0, 0, 0];
    const level = smooth(-15.59, -6.27, y);
    const theta = TAU * i / n;
    // Pack more angular samples around the eyes, then spread out over the dome.
    const a = theta - level * smooth(14, 4, y) * ((o.far ? .42 : .73) * Math.sin(theta) - .09 * Math.sin(2 * theta));
    const s = Math.sin(a), c = Math.cos(a);
    const x = (w - .78 * smooth(.13, .79, c) * bell((y + 8.5) / 4.23)) * s;
    const z = ((f + b) + (f - b) * c) * .5;
    const [sculpt, shade] = c > 0 ? expression(x, y) : [0, 1];
    const fringe = 5.96 - 6.17 * smooth(.11, 1.38, 1 - c) + .32 * s;
    const ridge = bell((y - fringe - 1) / 1.6);
    const seam = bell((y - fringe) / .57);
    const crown = smooth(2, 8, y - fringe);
    const cap = (.44 * ridge - .24 * seam) * smooth(-.67, .92, c) + .33 * crown * smooth(16.11, 10.4, y);
    const wear = .057 * noise(x * .64, y * .87, z * .71);
    const neck = 1 - level;
    const t = .75 * spot((Math.abs(x) - 5.23 - .41 * (y + 15)) / 1.85, (y + 12.92) / 6.51);
    colours.push(shade * (1 - .21 * seam) * (1 + .32 * spot((Math.abs(x) - 4.24) / 3.14, y / 1.68) * smooth(.21, .61, c)));
    const u = x + (cap + wear) * s + .96 * neck;
    const v = y - .057 * x * neck;
    const d = z + (cap + wear) * c + (sculpt + t) * smooth(.13, .72, c)
      + .98 * neck + .79 * spot(x / 3.71, (y + 12.29) / 1.83) * smooth(.36, .85, c);
    const point = add(origin, rot(basis, [u, v, d]));
    if (level === 1) return point;
    // Turn the slope of the nape into the taper under the jaw. Only
    // the foremost few millimetres project over the throat.
    const k = 3 * (rim[i] ?? 0);
    const [cx, cy, cz] = [o.pos[k] ?? 0, o.pos[k + 1] ?? 0, o.pos[k + 2] ?? 0];
    const h = point[1] - cy;
    const chin = smooth(.49, .91, c) * smooth(-15.62, -12.84, y) * bell((x / 4.81) ** 2);
    const reach = 1 - (1 - chin) * (1 - level);
    const throat = smooth(.14, .97, c) * bell((y + 12.67) / 3.01);
    const [px, py, pz] = lerp([cx - .19 * h + .38 * throat, point[1], cz - .082 * h - 1.07 * throat], point, reach);
    // Follow the tangent of the shoulder mesh before broadening into
    // the skull. This removes a band of highlights around the neck.
    const nx = o.nor[k] ?? 0, ny = o.nor[k + 1] ?? 0, nz = o.nor[k + 2] ?? 0;
    const offset = ((px - cx) * nx + h * ny + (pz - cz) * nz) * bell(h / 1.39);
    return [px - nx * offset, py, pz - nz * offset];
  }, { wrap: true, shade: (i, j) => colours[j * n + i] ?? 1 });
  const top = first + (rows.length - 1) * n;
  const peak = o.vertex(...add(origin, rot(basis, [0, 16.28, 0])), ...basis[1]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    o.quad(rim[i] ?? 0, rim[j] ?? 0, first + j, first + i);
    o.tri(peak, top + i, top + j);
  }
  blend(o, rim, first);
}

function ear(o: Out, s: number): void {
  oval(o, [s * 11.16, 1.62, -.15], [2.58, 3.86, 1.51], turn(75 * s, 5, -9 * s), [7, 20], ([x, y, z]) => {
    const k = smooth(-.19, .91, z);
    const u = x * s;
    const curl = Math.hypot((u + .19) / 1.68, (y - .56) / 2.26);
    const canal = spot((u + .72) / .68, (y + .08) / 1.31);
    const lobe = spot((u + .48) / 1.55, (y + 2.16) / 1.02);
    const lip = bell((curl - 1) / .22);
    return [x * (1 + .051 * y), y, z + (.41 * lip - .88 * bell(curl / .83) - .73 * canal + .49 * lobe) * k];
  });
}

export function head(o: Out, rim: readonly number[]): void {
  o.part('head', () => { face(o, rim); });
  place(o, origin, basis, 1, () => {
    o.part('ears', () => { ear(o, -1); ear(o, 1); });
  });
}
