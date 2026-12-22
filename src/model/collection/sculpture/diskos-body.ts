/** 07.286.87. Measurements in the camera frame of CT16055_001. The left
 * shoulder is forward. The turned-out supporting foot is the right one. */
import { figure } from './bacchante-body.js';
import { Collar } from './diskos-neck.js';
import { bell, loft, spot, TAU, turn } from './carve.js';
import { grasp, loss, missing, pivot } from './diskos-limbs.js';
import type { Out } from './out.js';
import { add, noise, rot, smooth } from './vec.js';
import type { V3 } from './vec.js';

// Centre, half-width and half-depth, yaw, rise of the left flank.
const torso = [
  [-1.34, 114.7, .63, 24.72, 15.37, -19.3, -.88],
  [-1.65, 119.84, .52, 24.21, 16.74, -19.65, -.97],
  [-1.84, 125.46, .26, 23.06, 16.45, -20.4, -.93],
  [-2.17, 132.89, 1.67, 19.86, 15.49, -21.1, -.65],
  [-2.98, 146.65, 2.91, 18.02, 14.46, -22.65, .12],
  [-3.26, 151.83, 2.58, 19.42, 14.83, -23.4, .42],
  [-3.23, 159.48, 1.17, 21.32, 15.78, -24.44, .88],
  [-3.66, 166.52, -.19, 22.97, 16.61, -25.26, 1.62],
  [-4.02, 173.85, -.59, 24.04, 18.33, -27.31, 2.64],
  [-4.24, 180.43, -1.1, 24.56, 18.42, -28.37, 3.25],
  [-4.43, 185.51, -1.48, 24.82, 16.18, -29.54, 3.56],
  [-4.52, 190.29, -1.79, 24.19, 13.39, -29.85, 3.61],
  [-4.65, 194.39, -2.32, 22.39, 10.31, -30.17, 3.61],
  [-5.05, 195.76, -3.12, 13.49, 9.38, -30.66, 2.23],
  [-5.61, 197.78, -3.74, 9.6, 9.22, -30.8, .75],
  [-6.32, 199.14, -4.11, 9.14, 9.41, -31.1, .36],
  [-6.8, 200.16, -4.27, 9.08, 9.34, -31.4, .1],
  [-7.23, 201.22, -4.38, 9.03, 9.57, -31.4, 0],
] as const;

function body(cage: Collar): number[][] {
  return torso.map(([cx, h, cz, w, d, yaw, rise], j) => {
    const basis = turn(yaw);
    return cage.row(Array.from({ length: 24 }, (_, i): V3 => {
      const a = i * TAU / 24, s = Math.sin(a), c = Math.cos(a);
      const underarm = 6.75 * Math.max(0, -s) ** 8 * bell((h - 172.86) / 8.27);
      const x = w * s - 3.81 * s ** 7 * bell((h - 185) / 9) + underarm;
      const u = Math.abs(x);
      let y = h + rise * s;
      let z = c * d;
      if (j < 3) {
        const t = j === 0 ? 1 : j === 1 ? .52 : .19;
        y += t * (3.97 * Math.max(0, c) - 5.06 * Math.max(0, -c));
        z += 2.1 * t * Math.max(0, s);
      }
      if (c > 0) {
        const lower = 168.7 + .017 * u * u;
        const pectoral = spot((u - 11.3) / 9.82, (h - lower - 6.93) / 8.5);
        const plane = smooth(.01, .51, c);
        const clavicle = 190.47 + .43 * u - .017 * u * u;
        z += plane * (3.41 * pectoral - 1.45 * bell((h - lower) / 1.98)
          + 1.78 * spot((u - 5.73) / 6.5, (h - 144.32) / 13.6)
          + 1.03 * bell((h - clavicle) / 1.58)
          + 1.34 * spot((u - 3.14 - .38 * (h - 195.3)) / 1.47, (h - 199.92) / 8.86)
          - 1.06 * spot(x / 3.85, (h - 193.25) / 4));
      } else {
        const gluteus = spot((u - 9.94) / 8.91, (h - 117.87) / 10.62);
        const scapula = spot((u - 12.46) / 6.87, (h - 179.32) / 12.08);
        const spine = 1.71 + 1.47 * bell((h - 117.57) / 14);
        z += spine * bell(x / 2.27) - 6.07 * gluteus - 2.74 * scapula;
      }
      return add([cx, y, cz], rot(basis, [x, 0, z]));
    }));
  });
}

function muscle([x, y, z]: V3): V3 {
  if (y < 103) {
    if (y < 12) return [x, Math.max(0, y - .89 * smooth(6, 15, z)), z];
    const right = x < 0;
    const q = right ? x + 21.55 : x - 10.1;
    const front = smooth(right ? .17 : -2.1, right ? 9.4 : 8.6, z);
    const patella = spot((q + (right ? 4.11 : .92)) / 3.64, (y - 70.87) / 4.27);
    const vastus = spot((q + (right ? -.43 : 2.21)) / 3.69, (y - 80.6) / 6.56);
    const tibia = spot((q + (right ? 2.78 : -.53)) / 2.31, (y - 47.86) / 19.78);
    const heel = bell((q + (right ? -.73 : -3.68)) / 1.82);
    const soleus = bell((y - 47.62) / 13.32);
    const ridge = bell((y - 28.63) / 12.96);
    const edge = spot((q + (right ? 2.76 : .41)) / 5.2, (y - 66.15 - .14 * q) / 1.52);
    const back = spot((q + (right ? -.46 : .31)) / 5.23, (y - 67.47 + .17 * q) / 2.46);
    const hamstring = spot((q + (right ? .23 : 1.25)) / 1.58, (y - 77.31) / 10.83);
    const shin = spot((q + (right ? -.31 : 1.54) - .08 * (y - 54)) / 1.84, (y - 57.33) / 9.87);
    const tendon = spot((q + (right ? 3.61 : 1.64) - .23 * (y - 81)) / 1.71, (y - 85.6) / 10.27);
    const cut = smooth(102.51, 96.61, y);
    return [x - (right ? 1.29 : .27) * patella * front, y,
      z + cut * (front * (1.65 * patella + 1.61 * vastus + 1.03 * tibia - .89 * edge - .71 * shin - .62 * tendon)
        + (1 - front) * (heel * (1.28 * soleus - .71 * ridge) + 1.13 * back + .73 * hamstring))];
  }
  if (y > 207 || x > 23) return [x, y, z];
  const t = smooth(122, 192, y);
  const a = -.34 - .18 * t;
  const s = Math.sin(a), c = Math.cos(a);
  const px = x + 1.66 + 2.89 * t, pz = z - 2.33 * bell((y - 143) / 18) + 1.25 * t;
  const q = px * c - pz * s, d = pz * c + px * s;
  const u = Math.abs(q);
  const v = y - (.095 * t + .038) * q;
  let delta: number;
  if (d > 0) {
    const arch = 167.71 + .027 * u * u;
    const rib = 159.49 - .51 * u;
    const abdomen = bell((v - 143.02) / 11.68);
    const line = 126.32 + .033 * u * u;
    const collarbone = 190.84 + .412 * u - .0128 * u * u;
    const collar = smooth(22, 16, u) * smooth(.64, 5, u);
    const belly = spot((u - 4.41) / 4.77, (v - 144.94) / 11.53);
    const flanks = spot((u - 12.58) / 3.83, (v - 141.43 - .19 * q) / 6.44);
    delta = smooth(.45, 8, d) * (
      -1.27 * spot(q / 1.68, (v - 177.84) / 12.54)
      + .89 * collar * bell((v - collarbone) / 1.39)
      - .61 * collar * bell((v - collarbone - 1.73) / 1.23)
      - 1.05 * spot(q / 2.03, (v - 191.51) / 1.97)
      - 1.29 * bell((v - arch) / 1.3) * smooth(22, 14, u)
      + .31 * spot((u - 13.96) / 1.72, (v - 175.12) / 1.15)
      + .71 * bell((v - rib) / 1.79) + 1.24 * flanks + .93 * belly
      - 1.04 * spot((u - 11.1) / 5.44, (v - 148.72 + .22 * u) / 1.52)
      - .78 * spot((u - 10.52) / 2.46, (v - rib + 2.32) / 2.06)
      - .96 * bell((u - 7.76 - .07 * (v - 140)) / 1.4) * abdomen
      - .52 * bell(q / 1.76) * abdomen
      - 1.84 * spot(q / 1.67, (v - 144.64) / 1.37)
      + .98 * bell((v - line - 1.38) / 1.54)
      - 1.43 * bell((v - line) / 1.19)
      - .98 * spot(q / 5.55, (v - 123.48) / 1.53)
      + .47 * spot((u - 4.37 - .34 * (v - 196.74)) / 1.35, (v - 198.76) / 7.71));
  } else {
    delta = smooth(-2, -9, d) * (
      1.12 * spot(q / 1.41, (v - 157.71) / 39.86)
      - 1.53 * spot((u - 7.2) / 4.95, (v - 160.73) / 13.47)
      + .83 * spot((u - 8.87) / 4.5, (v - 179.43) / 3.76)
      + .82 * bell((v + .41 * u - 136.16) / 1.72)
      - .86 * spot((u - 8.36) / 5.34, (v - 120.42) / 8.25)
      + .84 * spot((u - 5.28) / 2.21, (v - 132.09) / 2.48)
      + 1.56 * spot(q / 1.43, (v - 117.64) / 12.72));
  }
  const weight = smooth(107.2, 113.21, y);
  const trunk = weight * smooth(23, 18, x) * smooth(207, 202, y);
  return [x + trunk * delta * s, y, z + trunk * delta * c];
}

export function athlete(o: Out): number[] {
  const cage = new Collar(o.far);
  let rim: number[] = [];
  figure(cage, body(cage), [[-3.67, 109.12, 6.56], [-1.53, 108.11, .17], [.77, 108.31, -6.82]],
    8, grasp, loss, missing, pivot);
  o.part('athlete', () => {
    rim = cage.open(o, p => {
      const [x, y, z] = muscle(p);
      // The cast retains a hard triangular elbow. The upper arm runs
      // much closer to horizontal than the bent forearm would suggest.
      const lift = smooth(9, 28, z) * smooth(14, 25, x) * smooth(202, 184, y);
      const bevel = smooth(32, 43, x) * bell((y - 198) / 11.54);
      const raise = smooth(11.46, 20, Math.abs(x + 5)) * smooth(37, 24, Math.abs(x + 4)) * bell((y - 196.1) / 7.04);
      const flank = smooth(-21, -35, x) * smooth(191, 183, y) * smooth(154, 168, y);
      const knee = smooth(-11, -26, x) * bell((y - 77.3) / 12.84);
      const thigh = smooth(3, 19, x) * (1.92 * bell((y - 122.56) / 13.54) - 1.36 * bell((y - 99.47) / 14.62));
      const exposed = Math.max(smooth(171, 167.64, y + .34 * (x + 29)) * smooth(-18, -22, x) * smooth(-4, -10, z) * smooth(159, 164, y),
        smooth(17.1, 15.22, y) * smooth(6, 10, x));
      const worn = (.058 - .038 * smooth(204, 211, y)) * noise(x * .46, y * .57, z * .52);
      return [x + worn - 2.74 * bevel + 2.34 * flank + .88 * knee + thigh,
        y + 3.92 * lift + 1.98 * raise + exposed * (.46 * noise(x * .73, y * .6, z * .56) + worn),
        z + worn];
    });
  });
  // Small projecting detail under the incised line at the hips.
  o.part('pelvic fold', () => {
    loft(o, [[-6.23, 116.38, 14.15, 1.16, .97], [-6.37, 117.56, 14.27, 2.88, 2.19],
      [-6.42, 119.29, 14.86, 3.14, 2.67], [-6.39, 121.34, 15.39, 2.12, 2.42],
      [-6.35, 123.57, 14.67, 2.98, 2.53], [-6.31, 125.16, 13.16, 3.41, 3.08]],
    [8, 16], ([x, y, z], a) => {
      const d = x + 6.46;
      return [x, y, z + Math.max(0, Math.cos(a)) * (.71 * bell((d + .3) / 1.26)
        - 1.17 * spot(d / .73, (y - 117.67) / 1.69) - .63 * bell((y - 121.52) / .39))];
    }, undefined, 2);
  });
  return rim;
}
